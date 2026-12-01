import React from 'react';
import { CheckCircle2, Download, ExternalLink, FileDown, Loader2 } from 'lucide-react';
import {
  CompressionLevel,
  DocumentPlan,
  GeneratedPdfResult,
  PageCountMode,
  PageOrientation,
  PaperSize,
  PdfSettings,
} from '../types/imagePdf';
import { formatBytes } from '../utils/pdfBuilder';

interface SettingsSidebarProps {
  settings: PdfSettings;
  onChangeSettings: (patch: Partial<PdfSettings>) => void;
  plan: DocumentPlan;
  isGenerating: boolean;
  progress: { processed: number; total: number; currentName: string };
  generatedPdf: GeneratedPdfResult | null;
  onGeneratePdf: () => void;
  onDownloadPdf: () => void;
}

export const SettingsSidebar: React.FC<SettingsSidebarProps> = ({
  settings,
  onChangeSettings,
  plan,
  isGenerating,
  progress,
  generatedPdf,
  onGeneratePdf,
  onDownloadPdf,
}) => {
  const progressPct =
    progress.total > 0 ? Math.round((progress.processed / progress.total) * 100) : 0;

  return (
    <aside id="ajustes" className="lg:sticky lg:top-24 space-y-5">
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="font-display text-lg font-semibold text-slate-900">
          Configuración del documento
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Ajusta el formato antes de generar tu archivo PDF.
        </p>

        <div className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="doc-title"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Título opcional en encabezado
            </label>
            <input
              id="doc-title"
              type="text"
              maxLength={70}
              value={settings.documentTitle}
              onChange={(e) => onChangeSettings({ documentTitle: e.target.value })}
              placeholder="Ej. Catálogo de evidencias — Noviembre"
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="paper-size"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Tamaño de papel
              </label>
              <select
                id="paper-size"
                value={settings.paperSize}
                onChange={(e) =>
                  onChangeSettings({ paperSize: e.target.value as PaperSize })
                }
                className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="letter">Carta (Letter)</option>
                <option value="a4">A4</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="orientation"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Orientación
              </label>
              <select
                id="orientation"
                value={settings.orientation}
                onChange={(e) =>
                  onChangeSettings({ orientation: e.target.value as PageOrientation })
                }
                className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="auto">Automática</option>
                <option value="portrait">Vertical</option>
                <option value="landscape">Horizontal</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="page-count-mode"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Páginas máximas
              </label>
              <select
                id="page-count-mode"
                value={settings.pageCountMode}
                onChange={(e) =>
                  onChangeSettings({ pageCountMode: e.target.value as PageCountMode })
                }
                className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="auto">Automático (1–4)</option>
                <option value="1">1 página</option>
                <option value="2">2 páginas</option>
                <option value="3">3 páginas</option>
                <option value="4">4 páginas</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="compression"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Peso del PDF
              </label>
              <select
                id="compression"
                value={settings.compression}
                onChange={(e) =>
                  onChangeSettings({ compression: e.target.value as CompressionLevel })
                }
                className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="balanced">Equilibrado</option>
                <option value="high">Alta calidad</option>
                <option value="light">Archivo ligero</option>
              </select>
            </div>
          </div>

          <div className="pt-1 space-y-2.5">
            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={settings.showFilenames}
                onChange={(e) => onChangeSettings({ showFilenames: e.target.checked })}
                className="w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
              />
              <span>Mostrar nombre debajo de cada imagen</span>
            </label>

            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={settings.showPageNumbers}
                onChange={(e) => onChangeSettings({ showPageNumbers: e.target.checked })}
                className="w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
              />
              <span>Incluir numeración (Página X de Y)</span>
            </label>
          </div>
        </div>

        <dl className="mt-6 pt-5 border-t border-slate-200 space-y-2.5 text-sm">
          <div className="flex items-center justify-between">
            <dt className="text-slate-600">Imágenes seleccionadas</dt>
            <dd className="font-mono tabular-nums font-medium text-slate-900">
              {plan.totalImages} de 50
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-slate-600">Páginas del PDF</dt>
            <dd className="font-mono tabular-nums font-medium text-slate-900">
              {plan.totalPages} de 4 máx.
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-slate-600">Distribución por página</dt>
            <dd className="font-mono tabular-nums text-slate-800">
              {plan.countsPerPage.length > 0 ? plan.countsPerPage.join(' / ') : '—'}
            </dd>
          </div>
        </dl>

        <div className="mt-6">
          <button
            type="button"
            onClick={onGeneratePdf}
            disabled={plan.totalImages === 0 || isGenerating}
            className="w-full min-h-[46px] px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-200 disabled:text-slate-500 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Generando PDF...</span>
              </>
            ) : (
              <>
                <FileDown className="w-4 h-4" />
                <span>Generar PDF</span>
              </>
            )}
          </button>
        </div>

        {isGenerating && (
          <div className="mt-4 space-y-2" role="status" aria-live="polite">
            <div className="flex items-center justify-between text-xs text-slate-700">
              <span className="truncate pr-2">
                Procesando: {progress.currentName || 'preparando imágenes'}
              </span>
              <span className="font-mono tabular-nums shrink-0 font-medium">
                {progress.processed}/{progress.total} ({progressPct}%)
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full bg-blue-700 transition-all duration-150"
                style={{ width: `${Math.max(4, progressPct)}%` }}
              />
            </div>
          </div>
        )}

        {generatedPdf && !isGenerating && (
          <div
            className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50/80 p-4"
            role="status"
            aria-live="polite"
          >
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-emerald-950">
                  PDF generado correctamente
                </p>
                <p className="mt-0.5 text-xs text-emerald-800 font-mono tabular-nums">
                  {generatedPdf.pageCount}{' '}
                  {generatedPdf.pageCount === 1 ? 'página' : 'páginas'} ·{' '}
                  {generatedPdf.imageCount}{' '}
                  {generatedPdf.imageCount === 1 ? 'imagen' : 'imágenes'} ·{' '}
                  {formatBytes(generatedPdf.sizeBytes)}
                </p>
              </div>
            </div>

            <div className="mt-3.5 flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={onDownloadPdf}
                className="flex-1 min-h-[42px] px-4 py-2 rounded-lg text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
              >
                <Download className="w-4 h-4" />
                <span>Descargar PDF</span>
              </button>
              <a
                href={generatedPdf.url}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[42px] px-3 py-2 rounded-lg text-xs font-medium text-emerald-900 bg-white hover:bg-emerald-100/60 border border-emerald-300 transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Ver PDF</span>
              </a>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
