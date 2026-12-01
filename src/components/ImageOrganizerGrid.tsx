import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, GripVertical, Image as ImageIcon, Trash2 } from 'lucide-react';
import { LoadedImage } from '../types/imagePdf';
import { formatBytes } from '../utils/pdfBuilder';

interface ImageOrganizerGridProps {
  images: LoadedImage[];
  onMoveImage: (fromIndex: number, toIndex: number) => void;
  onRemoveImage: (id: string) => void;
  onBrowseClick: () => void;
}

export const ImageOrganizerGrid: React.FC<ImageOrganizerGridProps> = ({
  images,
  onMoveImage,
  onRemoveImage,
  onBrowseClick,
}) => {
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  if (images.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
        <div className="mx-auto w-12 h-12 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500">
          <ImageIcon className="w-5 h-5" />
        </div>
        <h3 className="mt-4 font-display text-base font-semibold text-slate-900">
          No hay imágenes seleccionadas
        </h3>
        <p className="mt-1.5 text-sm text-slate-600 max-w-md mx-auto">
          Carga entre 1 y 50 fotografías o ilustraciones en formato JPG, PNG o WEBP para organizarlas y convertirlas en un PDF de máximo 4 páginas.
        </p>
        <button
          type="button"
          onClick={onBrowseClick}
          className="mt-5 px-4 py-2 text-sm font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          Seleccionar imágenes desde tu equipo
        </button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
      {images.map((image, index) => {
        const isDragging = draggedIndex === index;
        const isDragTarget = dragOverIndex === index && draggedIndex !== index;

        return (
          <article
            key={image.id}
            draggable
            onDragStart={(e) => {
              setDraggedIndex(index);
              e.dataTransfer.effectAllowed = 'move';
              e.dataTransfer.setData('text/plain', String(index));
            }}
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = 'move';
              if (dragOverIndex !== index) setDragOverIndex(index);
            }}
            onDragLeave={() => {
              if (dragOverIndex === index) setDragOverIndex(null);
            }}
            onDrop={(e) => {
              e.preventDefault();
              if (draggedIndex !== null && draggedIndex !== index) {
                onMoveImage(draggedIndex, index);
              }
              setDraggedIndex(null);
              setDragOverIndex(null);
            }}
            onDragEnd={() => {
              setDraggedIndex(null);
              setDragOverIndex(null);
            }}
            className={`group rounded-xl border bg-white p-3 transition-all ${
              isDragging
                ? 'opacity-50 border-blue-400'
                : isDragTarget
                  ? 'border-blue-600 ring-2 ring-blue-100'
                  : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="relative aspect-[4/3] w-full rounded-lg bg-slate-100 overflow-hidden flex items-center justify-center">
              <img
                src={image.previewUrl}
                alt={`Vista previa de ${image.name}`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
                loading="lazy"
              />
              <div
                className="absolute top-2 left-2 px-2 py-0.5 rounded bg-slate-900/80 text-white text-xs font-mono tabular-nums flex items-center gap-1 cursor-grab active:cursor-grabbing"
                title="Arrastra para cambiar el orden"
              >
                <GripVertical className="w-3 h-3 text-slate-300" />
                <span>{String(index + 1).padStart(2, '0')}</span>
              </div>
            </div>

            <div className="mt-3">
              <p className="text-sm font-medium text-slate-900 truncate" title={image.name}>
                {image.name}
              </p>
              <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 font-mono tabular-nums">
                <span>
                  {image.width}×{image.height}
                </span>
                <span aria-hidden="true">·</span>
                <span>{formatBytes(image.sizeBytes)}</span>
              </div>
            </div>

            <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onMoveImage(index, index - 1)}
                  disabled={index === 0}
                  aria-label={`Mover ${image.name} hacia atrás`}
                  title="Mover antes"
                  className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-35 disabled:hover:bg-white cursor-pointer disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onMoveImage(index, index + 1)}
                  disabled={index === images.length - 1}
                  aria-label={`Mover ${image.name} hacia adelante`}
                  title="Mover después"
                  className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-35 disabled:hover:bg-white cursor-pointer disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => onRemoveImage(image.id)}
                aria-label={`Eliminar ${image.name}`}
                title="Eliminar imagen"
                className="h-9 px-2.5 inline-flex items-center gap-1.5 rounded-lg text-xs font-medium text-red-700 hover:bg-red-50 border border-transparent hover:border-red-200 cursor-pointer transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Eliminar</span>
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
};
