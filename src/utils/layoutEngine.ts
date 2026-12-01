import {
  DocumentPlan,
  LoadedImage,
  MAX_PAGES,
  PageOrientation,
  PagePlan,
  PaperSize,
  PdfSettings,
  PlacedImage,
} from '../types/imagePdf';

/**
 * Paper dimensions in PDF points (72 pt = 1 inch)
 */
const PAPER_POINTS: Record<PaperSize, { width: number; height: number }> = {
  letter: { width: 612, height: 792 },
  a4: { width: 595.28, height: 841.89 },
};

/**
 * Determines how many pages (between 1 and 4) to use for a given image count.
 */
export function resolvePageCount(imageCount: number, mode: PdfSettings['pageCountMode']): number {
  if (imageCount <= 0) return 0;

  if (mode !== 'auto') {
    const requested = Number(mode);
    return Math.max(1, Math.min(MAX_PAGES, Math.min(requested, imageCount)));
  }

  // Automatic balanced thresholds keeping density legible across max 4 pages
  if (imageCount <= 4) return 1;
  if (imageCount <= 12) return 2;
  if (imageCount <= 24) return 3;
  return 4;
}

/**
 * Splits N images proportionally across P pages (e.g., 50 / 4 -> [13, 13, 12, 12]).
 */
export function splitProportionalGroups(images: LoadedImage[], pageCount: number): LoadedImage[][] {
  if (pageCount <= 0 || images.length === 0) return [];

  const groups: LoadedImage[][] = [];
  const baseCount = Math.floor(images.length / pageCount);
  const remainder = images.length % pageCount;

  let cursor = 0;
  for (let p = 0; p < pageCount; p++) {
    const count = baseCount + (p < remainder ? 1 : 0);
    groups.push(images.slice(cursor, cursor + count));
    cursor += count;
  }

  return groups;
}

/**
 * Resolves page orientation for a specific set of images when orientation is 'auto'.
 */
function resolveOrientation(
  group: LoadedImage[],
  preference: PageOrientation
): 'portrait' | 'landscape' {
  if (preference === 'portrait' || preference === 'landscape') {
    return preference;
  }

  if (group.length === 0) return 'portrait';

  // If majority of images on the page are wide landscape, use landscape when helpful
  let landscapeCount = 0;
  for (const img of group) {
    if (img.width > img.height * 1.15) {
      landscapeCount++;
    }
  }

  // For single panoramic image or clear landscape majority with few items per page
  if (group.length <= 2 && landscapeCount === group.length) {
    return 'landscape';
  }
  if (landscapeCount >= Math.ceil(group.length * 0.7)) {
    return 'landscape';
  }

  return 'portrait';
}

/**
 * Finds the grid (cols x rows) that maximizes rendered image area without cropping or distortion.
 */
function solveBestGrid(
  group: LoadedImage[],
  usableWidth: number,
  usableHeight: number,
  gap: number,
  captionHeight: number
): { cols: number; rows: number } {
  const k = group.length;
  if (k <= 1) return { cols: 1, rows: 1 };

  let bestCols = 1;
  let bestRows = k;
  let bestScore = -Infinity;

  for (let cols = 1; cols <= Math.min(k, 6); cols++) {
    const rows = Math.ceil(k / cols);
    const cellW = (usableWidth - (cols - 1) * gap) / cols;
    const cellH = (usableHeight - (rows - 1) * gap) / rows;
    const imgMaxH = Math.max(20, cellH - captionHeight);

    if (cellW <= 20 || imgMaxH <= 20) continue;

    let totalRenderedArea = 0;
    for (const img of group) {
      const scale = Math.min(cellW / img.width, imgMaxH / img.height);
      const rw = img.width * scale;
      const rh = img.height * scale;
      totalRenderedArea += rw * rh;
    }

    // Light penalty for empty trailing slots to prefer harmonious full grids
    const emptySlots = cols * rows - k;
    const slotArea = cellW * imgMaxH;
    const score = totalRenderedArea - emptySlots * slotArea * 0.08;

    if (score > bestScore) {
      bestScore = score;
      bestCols = cols;
      bestRows = rows;
    }
  }

  return { cols: bestCols, rows: bestRows };
}

/**
 * Computes the complete multi-page layout plan (max 4 pages) for preview & PDF generation.
 */
export function buildDocumentPlan(images: LoadedImage[], settings: PdfSettings): DocumentPlan {
  const cappedImages = images.slice(0, 50);
  const totalPages = resolvePageCount(cappedImages.length, settings.pageCountMode);
  const groups = splitProportionalGroups(cappedImages, totalPages);

  const marginX = 28;
  const marginTop = settings.documentTitle.trim() ? 42 : 28;
  const marginBottom = settings.showPageNumbers ? 36 : 26;
  const gap = cappedImages.length > 24 ? 9 : 12;
  const captionHeight = settings.showFilenames ? 13 : 0;

  let globalOrder = 1;
  const pages: PagePlan[] = groups.map((group, pageIdx) => {
    const orientation = resolveOrientation(group, settings.orientation);
    const base = PAPER_POINTS[settings.paperSize];
    const pageWidth = orientation === 'portrait' ? base.width : base.height;
    const pageHeight = orientation === 'portrait' ? base.height : base.width;

    const usableWidth = pageWidth - marginX * 2;
    const usableHeight = pageHeight - marginTop - marginBottom;

    const { cols, rows } = solveBestGrid(
      group,
      usableWidth,
      usableHeight,
      gap,
      captionHeight
    );

    const cellW = (usableWidth - (cols - 1) * gap) / cols;
    const cellH = (usableHeight - (rows - 1) * gap) / rows;
    const imgMaxH = Math.max(20, cellH - captionHeight);

    const items: PlacedImage[] = group.map((img, idx) => {
      const row = Math.floor(idx / cols);
      const col = idx % cols;

      // Center items horizontally on the final row if it has fewer items than cols
      const isLastRow = row === rows - 1;
      const itemsInThisRow = isLastRow ? group.length - row * cols : cols;
      const rowWidth = itemsInThisRow * cellW + (itemsInThisRow - 1) * gap;
      const rowOffsetX = isLastRow && itemsInThisRow < cols ? (usableWidth - rowWidth) / 2 : 0;

      const cellX = marginX + rowOffsetX + col * (cellW + gap);
      const cellYTop = marginTop + row * (cellH + gap);

      // Fit image preserving original aspect ratio (contain) without cropping or distortion
      const scale = Math.min(cellW / img.width, imgMaxH / img.height);
      const renderedW = img.width * scale;
      const renderedH = img.height * scale;

      const x = cellX + (cellW - renderedW) / 2;
      const yTop = cellYTop + (imgMaxH - renderedH) / 2;

      return {
        image: img,
        orderIndex: globalOrder++,
        x,
        yTop,
        width: renderedW,
        height: renderedH,
        cellX,
        cellYTop,
        cellWidth: cellW,
        cellHeight: cellH,
      };
    });

    return {
      pageNumber: pageIdx + 1,
      pageWidth,
      pageHeight,
      cols,
      rows,
      items,
    };
  });

  return {
    pages,
    totalImages: cappedImages.length,
    totalPages: pages.length,
    countsPerPage: pages.map((p) => p.items.length),
  };
}
