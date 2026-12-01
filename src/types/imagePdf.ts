export const MAX_IMAGES = 50;
export const MAX_PAGES = 4;

export type PaperSize = 'letter' | 'a4';
export type PageOrientation = 'auto' | 'portrait' | 'landscape';
export type PageCountMode = 'auto' | '1' | '2' | '3' | '4';
export type CompressionLevel = 'high' | 'balanced' | 'light';

export interface LoadedImage {
  id: string;
  file: File;
  name: string;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
  previewUrl: string;
}

export interface PdfSettings {
  paperSize: PaperSize;
  orientation: PageOrientation;
  pageCountMode: PageCountMode;
  compression: CompressionLevel;
  showFilenames: boolean;
  showPageNumbers: boolean;
  documentTitle: string;
}

export interface PlacedImage {
  image: LoadedImage;
  orderIndex: number;
  /** X coordinate from left edge of page in PDF points */
  x: number;
  /** Y coordinate from TOP edge of page in PDF points */
  yTop: number;
  /** Rendered image width in PDF points */
  width: number;
  /** Rendered image height in PDF points */
  height: number;
  /** Cell outer bounds for clean alignment & caption placement */
  cellX: number;
  cellYTop: number;
  cellWidth: number;
  cellHeight: number;
}

export interface PagePlan {
  pageNumber: number;
  pageWidth: number;
  pageHeight: number;
  cols: number;
  rows: number;
  items: PlacedImage[];
}

export interface DocumentPlan {
  pages: PagePlan[];
  totalImages: number;
  totalPages: number;
  countsPerPage: number[];
}

export interface GeneratedPdfResult {
  blob: Blob;
  url: string;
  filename: string;
  pageCount: number;
  imageCount: number;
  sizeBytes: number;
  createdAt: Date;
}
