import {
  CompressionLevel,
  DocumentPlan,
  GeneratedPdfResult,
  LoadedImage,
  PdfSettings,
} from '../types/imagePdf';

interface EncodedJpeg {
  bytes: Uint8Array;
  width: number;
  height: number;
}

const COMPRESSION_PRESETS: Record<
  CompressionLevel,
  { quality: number; maxEdgeLowDensity: number; maxEdgeHighDensity: number }
> = {
  high: { quality: 0.9, maxEdgeLowDensity: 1800, maxEdgeHighDensity: 1200 },
  balanced: { quality: 0.82, maxEdgeLowDensity: 1400, maxEdgeHighDensity: 900 },
  light: { quality: 0.68, maxEdgeLowDensity: 1050, maxEdgeHighDensity: 680 },
};

/**
 * Converts a string into WinAnsi single-byte PDF characters and escapes PDF string delimiters.
 */
function encodePdfText(input: string): string {
  const normalized = input
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2014|\u2013/g, '-');

  let out = '';
  for (let i = 0; i < normalized.length; i++) {
    const code = normalized.charCodeAt(i);
    if (code === 0x28 || code === 0x29 || code === 0x5c) {
      out += '\\' + normalized[i];
    } else if (code >= 0x20 && code <= 0x7e) {
      out += normalized[i];
    } else if (code >= 0xa0 && code <= 0xff) {
      out += '\\' + code.toString(8).padStart(3, '0');
    } else {
      out += '?';
    }
  }
  return out;
}

/**
 * Converts an ASCII string to Uint8Array for exact byte-offset tracking.
 */
function asciiToBytes(str: string): Uint8Array {
  const bytes = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) {
    bytes[i] = str.charCodeAt(i) & 0xff;
  }
  return bytes;
}

/**
 * Decodes, resizes, flattens transparency onto white, and exports a clean baseline JPEG.
 */
async function rasterizeImageToJpeg(
  image: LoadedImage,
  itemsOnPage: number,
  compression: CompressionLevel
): Promise<EncodedJpeg> {
  const preset = COMPRESSION_PRESETS[compression];
  const maxEdge = itemsOnPage <= 4 ? preset.maxEdgeLowDensity : preset.maxEdgeHighDensity;

  const imgEl = new Image();
  imgEl.decoding = 'async';

  await new Promise<void>((resolve, reject) => {
    imgEl.onload = () => resolve();
    imgEl.onerror = () => reject(new Error(`No se pudo procesar la imagen "${image.name}".`));
    imgEl.src = image.previewUrl;
  });

  const srcW = imgEl.naturalWidth || image.width;
  const srcH = imgEl.naturalHeight || image.height;
  const longestSide = Math.max(srcW, srcH);
  const scale = longestSide > maxEdge ? maxEdge / longestSide : 1;

  const targetW = Math.max(1, Math.round(srcW * scale));
  const targetH = Math.max(1, Math.round(srcH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('El navegador no pudo inicializar el lienzo de procesamiento.');
  }

  // Fill pure white first so PNG/WEBP transparent regions never render black in JPEG
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(imgEl, 0, 0, targetW, targetH);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) resolve(result);
        else reject(new Error(`Error al comprimir "${image.name}".`));
      },
      'image/jpeg',
      preset.quality
    );
  });

  const buffer = await blob.arrayBuffer();
  return {
    bytes: new Uint8Array(buffer),
    width: targetW,
    height: targetH,
  };
}

function truncateCaption(name: string, maxChars: number): string {
  if (name.length <= maxChars) return name;
  const dotIdx = name.lastIndexOf('.');
  const ext = dotIdx > 0 ? name.slice(dotIdx) : '';
  const stem = dotIdx > 0 ? name.slice(0, dotIdx) : name;
  const keep = Math.max(4, maxChars - ext.length - 3);
  return `${stem.slice(0, keep)}...${ext}`;
}

/**
 * Generates a compliant PDF 1.4 Blob directly in the browser with zero external dependencies.
 */
export async function generatePdfDocument(
  plan: DocumentPlan,
  settings: PdfSettings,
  onProgress?: (processed: number, total: number, currentName: string) => void
): Promise<GeneratedPdfResult> {
  if (plan.pages.length === 0 || plan.totalImages === 0) {
    throw new Error('Selecciona al menos una imagen para generar el PDF.');
  }

  // Step 1: Rasterize and optimize every image sequentially so UI updates smoothly
  const totalImages = plan.totalImages;
  let processedCount = 0;

  const pageImages: Map<string, EncodedJpeg> = new Map();
  for (const page of plan.pages) {
    for (const item of page.items) {
      onProgress?.(processedCount, totalImages, item.image.name);
      const jpeg = await rasterizeImageToJpeg(
        item.image,
        page.items.length,
        settings.compression
      );
      pageImages.set(item.image.id, jpeg);
      processedCount++;
      onProgress?.(processedCount, totalImages, item.image.name);
    }
  }

  // Step 2: Assemble PDF objects with exact byte-offset tracking
  const chunks: Uint8Array[] = [];
  let byteOffset = 0;
  const objectOffsets: number[] = [0]; // index 0 unused (object 0 is free head)

  const pushBytes = (bytes: Uint8Array) => {
    chunks.push(bytes);
    byteOffset += bytes.length;
  };

  const pushAscii = (text: string) => {
    pushBytes(asciiToBytes(text));
  };

  // PDF Header with binary marker comment
  pushBytes(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  // Reserve object IDs:
  // 1 = Catalog, 2 = Pages, 3 = Helvetica Font
  let nextObjId = 4;
  const pageObjIds: number[] = [];

  interface BuiltPageData {
    pageObjId: number;
    contentObjId: number;
    imageEntries: Array<{ resourceName: string; objId: number; jpeg: EncodedJpeg }>;
    contentStream: string;
    pageWidth: number;
    pageHeight: number;
  }

  const builtPages: BuiltPageData[] = [];

  for (const page of plan.pages) {
    const pageObjId = nextObjId++;
    const contentObjId = nextObjId++;
    pageObjIds.push(pageObjId);

    const imageEntries: Array<{ resourceName: string; objId: number; jpeg: EncodedJpeg }> = [];
    const ops: string[] = [];

    // Crisp white page background
    ops.push(`1 1 1 rg 0 0 ${page.pageWidth.toFixed(2)} ${page.pageHeight.toFixed(2)} re f`);

    // Optional document title header on each page
    const trimmedTitle = settings.documentTitle.trim();
    if (trimmedTitle) {
      ops.push('0.28 0.33 0.41 rg');
      ops.push(
        `BT /F1 9 Tf 28 ${(page.pageHeight - 24).toFixed(2)} Td (${encodePdfText(trimmedTitle)}) Tj ET`
      );
    }

    // Draw each image inside its calculated proportional cell
    page.items.forEach((item, idx) => {
      const jpeg = pageImages.get(item.image.id)!;
      const imgObjId = nextObjId++;
      const resourceName = `Im${idx + 1}`;
      imageEntries.push({ resourceName, objId: imgObjId, jpeg });

      // Convert top-left layout coordinates to PDF bottom-left coordinates
      const pdfY = page.pageHeight - item.yTop - item.height;

      // Subtle hairline border around image frame for clean visual separation
      ops.push('0.88 0.90 0.93 RG 0.5 w');
      ops.push(
        `${item.x.toFixed(2)} ${pdfY.toFixed(2)} ${item.width.toFixed(2)} ${item.height.toFixed(2)} re S`
      );

      // Draw JPEG XObject
      ops.push('q');
      ops.push(
        `${item.width.toFixed(2)} 0 0 ${item.height.toFixed(2)} ${item.x.toFixed(2)} ${pdfY.toFixed(2)} cm`
      );
      ops.push(`/${resourceName} Do`);
      ops.push('Q');

      // Optional clean filename caption underneath
      if (settings.showFilenames) {
        const maxChars = Math.max(12, Math.floor(item.cellWidth / 4.3));
        const label = `${item.orderIndex}. ${truncateCaption(item.image.name, maxChars)}`;
        const captionY = page.pageHeight - (item.cellYTop + item.cellHeight - 3);
        ops.push('0.39 0.45 0.55 rg');
        ops.push(
          `BT /F1 7.2 Tf ${item.cellX.toFixed(2)} ${captionY.toFixed(2)} Td (${encodePdfText(label)}) Tj ET`
        );
      }
    });

    // Optional page number footer
    if (settings.showPageNumbers) {
      const footerText = `Página ${page.pageNumber} de ${plan.totalPages}`;
      const approxTextWidth = footerText.length * 4.4;
      const footerX = Math.max(28, (page.pageWidth - approxTextWidth) / 2);
      ops.push('0.42 0.48 0.56 rg');
      ops.push(`BT /F1 8.5 Tf ${footerX.toFixed(2)} 16 Td (${encodePdfText(footerText)}) Tj ET`);
    }

    builtPages.push({
      pageObjId,
      contentObjId,
      imageEntries,
      contentStream: ops.join('\n'),
      pageWidth: page.pageWidth,
      pageHeight: page.pageHeight,
    });
  }

  // Write object 1: Catalog
  objectOffsets[1] = byteOffset;
  pushAscii('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // Write object 2: Pages
  objectOffsets[2] = byteOffset;
  pushAscii(
    `2 0 obj\n<< /Type /Pages /Count ${pageObjIds.length} /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(' ')}] >>\nendobj\n`
  );

  // Write object 3: Standard Type1 Helvetica with WinAnsiEncoding
  objectOffsets[3] = byteOffset;
  pushAscii(
    '3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n'
  );

  // Write each page, its content stream, and its image XObjects
  for (const bp of builtPages) {
    const xObjectDict = bp.imageEntries
      .map((entry) => `/${entry.resourceName} ${entry.objId} 0 R`)
      .join(' ');

    objectOffsets[bp.pageObjId] = byteOffset;
    pushAscii(
      `${bp.pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${bp.pageWidth.toFixed(2)} ${bp.pageHeight.toFixed(2)}] /Resources << /Font << /F1 3 0 R >> /XObject << ${xObjectDict} >> >> /Contents ${bp.contentObjId} 0 R >>\nendobj\n`
    );

    const streamBytes = asciiToBytes(bp.contentStream);
    objectOffsets[bp.contentObjId] = byteOffset;
    pushAscii(
      `${bp.contentObjId} 0 obj\n<< /Length ${streamBytes.length} >>\nstream\n`
    );
    pushBytes(streamBytes);
    pushAscii('\nendstream\nendobj\n');

    for (const imgEntry of bp.imageEntries) {
      objectOffsets[imgEntry.objId] = byteOffset;
      pushAscii(
        `${imgEntry.objId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgEntry.jpeg.width} /Height ${imgEntry.jpeg.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imgEntry.jpeg.bytes.length} >>\nstream\n`
      );
      pushBytes(imgEntry.jpeg.bytes);
      pushAscii('\nendstream\nendobj\n');
    }
  }

  // Write cross-reference (xref) table
  const xrefOffset = byteOffset;
  const totalObjects = nextObjId;
  pushAscii(`xref\n0 ${totalObjects}\n`);
  pushAscii('0000000000 65535 f \n');
  for (let id = 1; id < totalObjects; id++) {
    const off = String(objectOffsets[id]).padStart(10, '0');
    pushAscii(`${off} 00000 n \n`);
  }

  pushAscii(`trailer\n<< /Size ${totalObjects} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);

  const blob = new Blob(chunks as BlobPart[], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);

  const dateStamp = new Date().toISOString().slice(0, 10);
  const safeBase = (settings.documentTitle.trim() || `imagenes-a-pdf-${dateStamp}`)
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/gi, '-')
    .replace(/^-+|-+$/g, '');

  return {
    blob,
    url,
    filename: `${safeBase || 'imagenes-a-pdf'}.pdf`,
    pageCount: plan.totalPages,
    imageCount: plan.totalImages,
    sizeBytes: blob.size,
    createdAt: new Date(),
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
