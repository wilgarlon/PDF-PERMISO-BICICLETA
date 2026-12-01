import { LoadedImage, MAX_IMAGES } from '../types/imagePdf';

const SUPPORTED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const SUPPORTED_EXTENSIONS = /\.(jpe?g|png|webp)$/i;

export interface ImageLoadBatchResult {
  accepted: LoadedImage[];
  rejectedUnsupported: string[];
  rejectedLimit: string[];
  rejectedCorrupted: string[];
}

function isSupportedImageFile(file: File): boolean {
  if (file.type && SUPPORTED_MIME_TYPES.has(file.type.toLowerCase())) {
    return true;
  }
  return SUPPORTED_EXTENSIONS.test(file.name);
}

function readImageDimensions(previewUrl: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        resolve({ width: img.naturalWidth, height: img.naturalHeight });
      } else {
        reject(new Error('Dimensiones inválidas'));
      }
    };
    img.onerror = () => reject(new Error('Archivo de imagen dañado o ilegible'));
    img.src = previewUrl;
  });
}

export async function loadImageFiles(
  fileList: FileList | File[],
  existingCount: number
): Promise<ImageLoadBatchResult> {
  const files = Array.from(fileList);
  const accepted: LoadedImage[] = [];
  const rejectedUnsupported: string[] = [];
  const rejectedLimit: string[] = [];
  const rejectedCorrupted: string[] = [];

  const remainingSlots = Math.max(0, MAX_IMAGES - existingCount);
  const validFiles: File[] = [];

  for (const file of files) {
    if (!isSupportedImageFile(file)) {
      rejectedUnsupported.push(file.name);
      continue;
    }
    if (validFiles.length >= remainingSlots) {
      rejectedLimit.push(file.name);
      continue;
    }
    validFiles.push(file);
  }

  for (const file of validFiles) {
    const previewUrl = URL.createObjectURL(file);
    try {
      const { width, height } = await readImageDimensions(previewUrl);
      accepted.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
        file,
        name: file.name,
        mimeType: file.type || 'image/jpeg',
        sizeBytes: file.size,
        width,
        height,
        previewUrl,
      });
    } catch {
      URL.revokeObjectURL(previewUrl);
      rejectedCorrupted.push(file.name);
    }
  }

  return {
    accepted,
    rejectedUnsupported,
    rejectedLimit,
    rejectedCorrupted,
  };
}
