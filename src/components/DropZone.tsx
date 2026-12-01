import React, { useState } from 'react';
import { ImagePlus, Upload } from 'lucide-react';
import { MAX_IMAGES } from '../types/imagePdf';

interface DropZoneProps {
  currentCount: number;
  onFilesSelected: (files: FileList) => void;
  onBrowseClick: () => void;
}

export const DropZone: React.FC<DropZoneProps> = ({
  currentCount,
  onFilesSelected,
  onBrowseClick,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const isFull = currentCount >= MAX_IMAGES;

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isFull) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (isFull) return;
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onFilesSelected(e.dataTransfer.files);
    }
  };

  return (
    <section id="cargar" aria-label="Área para cargar imágenes">
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`rounded-xl border-2 border-dashed transition-colors p-6 sm:p-8 bg-white ${
          isFull
            ? 'border-slate-200 bg-slate-50/70'
            : isDragging
              ? 'border-blue-600 bg-blue-50/40'
              : 'border-slate-300 hover:border-slate-400'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <div
              className={`w-12 h-12 rounded-lg flex items-center justify-center shrink-0 border ${
                isDragging
                  ? 'bg-blue-50 border-blue-200 text-blue-700'
                  : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              {isDragging ? <Upload className="w-5 h-5" /> : <ImagePlus className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="font-display text-base sm:text-lg font-semibold text-slate-900">
                {isFull
                  ? 'Límite de 50 imágenes alcanzado'
                  : isDragging
                    ? 'Suelta tus imágenes aquí'
                    : 'Arrastra y suelta tus imágenes aquí'}
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                {isFull
                  ? 'Elimina alguna imagen o limpia la selección si deseas cargar otras nuevas.'
                  : 'Formatos admitidos: JPG, JPEG, PNG y WEBP · Máximo 50 imágenes · Procesamiento privado en tu navegador.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onBrowseClick}
            disabled={isFull}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-200 disabled:text-slate-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 min-h-[44px]"
          >
            {currentCount > 0 ? 'Agregar más imágenes' : 'Seleccionar archivos'}
          </button>
        </div>
      </div>
    </section>
  );
};
