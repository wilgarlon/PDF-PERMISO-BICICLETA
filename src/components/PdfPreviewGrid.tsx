import React from 'react';
import { FileText } from 'lucide-react';
import { DocumentPlan, PdfSettings } from '../types/imagePdf';

interface PdfPreviewGridProps {
  plan: DocumentPlan;
  settings: PdfSettings;
}

export const PdfPreviewGrid: React.FC<PdfPreviewGridProps> = ({ plan, settings }) => {
  if (plan.totalImages === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
        <div className="mx-auto w-12 h-12 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500">
          <FileText className="w-5 h-5" />
        </div>
        <h3 className="mt-4 font-display text-base font-semibold text-slate-900">
          Vista previa del PDF no disponible aún
        </h3>
        <p className="mt-1.5 text-sm text-slate-600 max-w-md mx-auto">
          Selecciona al menos una imagen para visualizar cómo se distribuirán automáticamente en las páginas del documento final.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <span>
          Distribución proporcional en <strong className="text-slate-900 tabular-nums">{plan.totalPages}</strong>{' '}
          {plan.totalPages === 1 ? 'página' : 'páginas'} (máximo permitido: 4)
        </span>
        <span className="font-mono tabular-nums text-slate-500">
          Sin recortes · Proporción original conservada
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {plan.pages.map((page) => (
          <div key={page.pageNumber} className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span className="font-medium text-slate-800 tabular-nums">
                Página {page.pageNumber} de {plan.totalPages}
              </span>
              <span className="font-mono tabular-nums text-slate-500">
                {page.items.length} {page.items.length === 1 ? 'imagen' : 'imágenes'} · Cuadrícula {page.cols}×{page.rows}
              </span>
            </div>

            <div
              className="relative w-full bg-white border border-slate-300 rounded-lg shadow-sm overflow-hidden"
              style={{ aspectRatio: `${page.pageWidth} / ${page.pageHeight}` }}
            >
              {settings.documentTitle.trim() && (
                <div
                  className="absolute left-[4.6%] right-[4.6%] top-[2.2%] text-[10px] font-medium text-slate-600 truncate"
                  aria-hidden="true"
                >
                  {settings.documentTitle.trim()}
                </div>
              )}

              {page.items.map((item) => {
                const leftPct = (item.x / page.pageWidth) * 100;
                const topPct = (item.yTop / page.pageHeight) * 100;
                const widthPct = (item.width / page.pageWidth) * 100;
                const heightPct = (item.height / page.pageHeight) * 100;

                const cellLeftPct = (item.cellX / page.pageWidth) * 100;
                const cellWidthPct = (item.cellWidth / page.pageWidth) * 100;
                const captionTopPct =
                  ((item.cellYTop + item.cellHeight - 10) / page.pageHeight) * 100;

                return (
                  <React.Fragment key={item.image.id}>
                    <div
                      className="absolute border border-slate-200/90 bg-white overflow-hidden"
                      style={{
                        left: `${leftPct}%`,
                        top: `${topPct}%`,
                        width: `${widthPct}%`,
                        height: `${heightPct}%`,
                      }}
                    >
                      <img
                        src={item.image.previewUrl}
                        alt={item.image.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain"
                      />
                    </div>

                    {settings.showFilenames && (
                      <div
                        className="absolute text-[8px] leading-none text-slate-500 truncate font-sans"
                        style={{
                          left: `${cellLeftPct}%`,
                          top: `${captionTopPct}%`,
                          width: `${cellWidthPct}%`,
                        }}
                      >
                        {item.orderIndex}. {item.image.name}
                      </div>
                    )}
                  </React.Fragment>
                );
              })}

              {settings.showPageNumbers && (
                <div
                  className="absolute inset-x-0 bottom-[1.6%] text-center text-[9px] text-slate-500 tabular-nums"
                  aria-hidden="true"
                >
                  Página {page.pageNumber} de {plan.totalPages}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
