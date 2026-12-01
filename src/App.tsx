import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDownAZ,
  Download,
  FileCode2,
  Trash,
  X,
} from 'lucide-react';
import { DropZone } from './components/DropZone';
import { Header } from './components/Header';
import { ImageOrganizerGrid } from './components/ImageOrganizerGrid';
import { PdfPreviewGrid } from './components/PdfPreviewGrid';
import { SettingsSidebar } from './components/SettingsSidebar';
import {
  GeneratedPdfResult,
  LoadedImage,
  MAX_IMAGES,
  PdfSettings,
} from './types/imagePdf';
import { loadImageFiles } from './utils/imageLoader';
import { buildDocumentPlan } from './utils/layoutEngine';
import { generatePdfDocument } from './utils/pdfBuilder';

interface NoticeState {
  type: 'warning' | 'error';
  message: string;
}

const DEFAULT_SETTINGS: PdfSettings = {
  paperSize: 'letter',
  orientation: 'auto',
  pageCountMode: 'auto',
  compression: 'balanced',
  showFilenames: false,
  showPageNumbers: true,
  documentTitle: '',
};

export default function App() {
  const [images, setImages] = useState<LoadedImage[]>([]);
  const [settings, setSettings] = useState<PdfSettings>(DEFAULT_SETTINGS);
  const [activeView, setActiveView] = useState<'organize' | 'preview'>('organize');
  const [notice, setNotice] = useState<NoticeState | null>(null);

  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState({ processed: 0, total: 0, currentName: '' });
  const [generatedPdf, setGeneratedPdf] = useState<GeneratedPdfResult | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const imagesRef = useRef<LoadedImage[]>([]);
  const pdfUrlRef = useRef<string | null>(null);

  useEffect(() => {
    imagesRef.current = images;
  }, [images]);

  useEffect(() => {
    pdfUrlRef.current = generatedPdf?.url ?? null;
  }, [generatedPdf]);

  // Release object URLs cleanly on unmount
  useEffect(() => {
    return () => {
      imagesRef.current.forEach((img) => URL.revokeObjectURL(img.previewUrl));
      if (pdfUrlRef.current) {
        URL.revokeObjectURL(pdfUrlRef.current);
      }
    };
  }, []);

  const plan = useMemo(() => buildDocumentPlan(images, settings), [images, settings]);

  const invalidateGeneratedPdf = useCallback(() => {
    setGeneratedPdf((prev) => {
      if (prev) URL.revokeObjectURL(prev.url);
      return null;
    });
  }, []);

  const handleBrowseClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleNavigateSection = useCallback((sectionId: string) => {
    if (sectionId === 'inicio') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const target = document.getElementById(sectionId);
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const handleFilesSelected = useCallback(
    async (fileList: FileList | File[]) => {
      const result = await loadImageFiles(fileList, images.length);

      if (result.accepted.length > 0) {
        setImages((prev) => [...prev, ...result.accepted]);
        invalidateGeneratedPdf();
      }

      const messages: string[] = [];
      if (result.rejectedLimit.length > 0) {
        messages.push(
          `Se alcanzó el máximo permitido de ${MAX_IMAGES} imágenes (se omitieron ${result.rejectedLimit.length} archivo(s) adicional(es)).`
        );
      }
      if (result.rejectedUnsupported.length > 0) {
        messages.push(
          `Se omitieron ${result.rejectedUnsupported.length} archivo(s) con formato no compatible (usa JPG, JPEG, PNG o WEBP).`
        );
      }
      if (result.rejectedCorrupted.length > 0) {
        messages.push(
          `No se pudieron leer ${result.rejectedCorrupted.length} imagen(es) porque están dañadas o vacías.`
        );
      }

      if (messages.length > 0) {
        setNotice({
          type: result.rejectedCorrupted.length > 0 && result.accepted.length === 0 ? 'error' : 'warning',
          message: messages.join(' '),
        });
      } else {
        setNotice(null);
      }
    },
    [images.length, invalidateGeneratedPdf]
  );

  const handleMoveImage = useCallback(
    (fromIndex: number, toIndex: number) => {
      if (toIndex < 0 || toIndex >= images.length || fromIndex === toIndex) return;
      setImages((prev) => {
        const next = prev.slice();
        const [moved] = next.splice(fromIndex, 1);
        next.splice(toIndex, 0, moved);
        return next;
      });
      invalidateGeneratedPdf();
    },
    [images.length, invalidateGeneratedPdf]
  );

  const handleRemoveImage = useCallback(
    (id: string) => {
      setImages((prev) => {
        const target = prev.find((img) => img.id === id);
        if (target) URL.revokeObjectURL(target.previewUrl);
        return prev.filter((img) => img.id !== id);
      });
      invalidateGeneratedPdf();
      setNotice(null);
    },
    [invalidateGeneratedPdf]
  );

  const handleClearAll = useCallback(() => {
    images.forEach((img) => URL.revokeObjectURL(img.previewUrl));
    setImages([]);
    invalidateGeneratedPdf();
    setNotice(null);
  }, [images, invalidateGeneratedPdf]);

  const handleSortByName = useCallback(() => {
    setImages((prev) =>
      prev.slice().sort((a, b) => a.name.localeCompare(b.name, 'es', { numeric: true }))
    );
    invalidateGeneratedPdf();
  }, [invalidateGeneratedPdf]);

  const handleChangeSettings = useCallback(
    (patch: Partial<PdfSettings>) => {
      setSettings((prev) => ({ ...prev, ...patch }));
      invalidateGeneratedPdf();
    },
    [invalidateGeneratedPdf]
  );

  const handleGeneratePdf = useCallback(async () => {
    if (images.length === 0) {
      setNotice({
        type: 'warning',
        message: 'No hay imágenes seleccionadas. Agrega al menos 1 imagen para generar el PDF.',
      });
      return;
    }

    setNotice(null);
    invalidateGeneratedPdf();
    setIsGenerating(true);
    setProgress({ processed: 0, total: plan.totalImages, currentName: '' });

    try {
      const result = await generatePdfDocument(plan, settings, (processed, total, currentName) => {
        setProgress({ processed, total, currentName });
      });
      setGeneratedPdf(result);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Ocurrió un problema inesperado al generar el PDF.';
      setNotice({ type: 'error', message });
    } finally {
      setIsGenerating(false);
    }
  }, [images.length, invalidateGeneratedPdf, plan, settings]);

  const handleDownloadPdf = useCallback(() => {
    if (!generatedPdf) return;
    const link = document.createElement('a');
    link.href = generatedPdf.url;
    link.download = generatedPdf.filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }, [generatedPdf]);

  return (
    <div id="inicio" className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header
        onSelectFilesClick={handleBrowseClick}
        onNavigateSection={handleNavigateSection}
        canAddMore={images.length < MAX_IMAGES}
      />

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            handleFilesSelected(e.target.files);
          }
          e.target.value = '';
        }}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="max-w-3xl mb-8">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance">
            Organiza hasta 50 imágenes en un PDF de máximo 4 páginas
          </h1>
          <p className="mt-3 text-base text-slate-600 leading-relaxed">
            Selecciona fotografías en formato JPG, PNG o WEBP desde tu dispositivo, ajusta su orden y genera un documento equilibrado listo para imprimir o compartir, sin subir tus archivos a servidores externos.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_390px] gap-8 items-start">
          <div className="space-y-6 min-w-0">
            <DropZone
              currentCount={images.length}
              onFilesSelected={handleFilesSelected}
              onBrowseClick={handleBrowseClick}
            />

            {notice && (
              <div
                role="alert"
                className={`rounded-xl border px-4 py-3.5 flex items-start justify-between gap-3 text-sm ${
                  notice.type === 'error'
                    ? 'bg-red-50 border-red-200 text-red-900'
                    : 'bg-amber-50 border-amber-200 text-amber-950'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {notice.type === 'error' ? (
                    <AlertCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                  )}
                  <p>{notice.message}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setNotice(null)}
                  aria-label="Cerrar aviso"
                  className="p-1 rounded hover:bg-black/5 shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <section id="organizar" className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-slate-900 tabular-nums">
                    {images.length} de {MAX_IMAGES} imágenes
                  </span>
                  {images.length > 0 && (
                    <span className="hidden sm:inline text-xs text-slate-500 tabular-nums">
                      · {plan.totalPages} {plan.totalPages === 1 ? 'página' : 'páginas'} en PDF
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div
                    className="inline-flex items-center p-1 rounded-lg bg-slate-100 border border-slate-200"
                    role="tablist"
                    aria-label="Modo de visualización"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeView === 'organize'}
                      onClick={() => setActiveView('organize')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        activeView === 'organize'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Organizar fotos
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeView === 'preview'}
                      onClick={() => setActiveView('preview')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        activeView === 'preview'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Vista previa PDF ({plan.totalPages})
                    </button>
                  </div>

                  {images.length > 1 && (
                    <button
                      type="button"
                      onClick={handleSortByName}
                      className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                    >
                      <ArrowDownAZ className="w-3.5 h-3.5" />
                      <span>Ordenar A–Z</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleClearAll}
                    disabled={images.length === 0}
                    className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-white text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:cursor-not-allowed transition-colors"
                  >
                    <Trash className="w-3.5 h-3.5" />
                    <span>Limpiar selección</span>
                  </button>
                </div>
              </div>

              {activeView === 'organize' ? (
                <ImageOrganizerGrid
                  images={images}
                  onMoveImage={handleMoveImage}
                  onRemoveImage={handleRemoveImage}
                  onBrowseClick={handleBrowseClick}
                />
              ) : (
                <PdfPreviewGrid plan={plan} settings={settings} />
              )}
            </section>
          </div>

          <SettingsSidebar
            settings={settings}
            onChangeSettings={handleChangeSettings}
            plan={plan}
            isGenerating={isGenerating}
            progress={progress}
            generatedPdf={generatedPdf}
            onGeneratePdf={handleGeneratePdf}
            onDownloadPdf={handleDownloadPdf}
          />
        </div>

        <section
          id="portatil"
          className="mt-12 rounded-xl border border-slate-200 bg-white p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5"
        >
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 shrink-0">
              <FileCode2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-base sm:text-lg font-semibold text-slate-900">
                Versión portátil en un solo archivo HTML (sin instalación)
              </h2>
              <p className="mt-1 text-sm text-slate-600 max-w-2xl">
                ¿Necesitas usar esta herramienta sin internet o abrirla directamente haciendo doble clic desde cualquier computador? Descarga el archivo único autocontenido y ábrelo en Chrome, Edge, Firefox o Safari.
              </p>
            </div>
          </div>

          <a
            href="/imagenes-a-pdf-portatil.html"
            download="imagenes-a-pdf-portatil.html"
            className="min-h-[44px] px-4 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-900 inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <Download className="w-4 h-4" />
            <span>Descargar HTML portátil</span>
          </a>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>Lámina PDF · Conversión privada directamente en tu navegador</span>
          <span>Hasta 50 imágenes JPG, PNG o WEBP · Máximo 4 páginas por documento</span>
        </div>
      </footer>
    </div>
  );
}
