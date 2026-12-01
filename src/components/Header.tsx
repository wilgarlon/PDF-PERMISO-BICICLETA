import React from 'react';

interface HeaderProps {
  onSelectFilesClick: () => void;
  onNavigateSection: (sectionId: string) => void;
  canAddMore: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  onSelectFilesClick,
  onNavigateSection,
  canAddMore,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        <a
          href="#inicio"
          onClick={(e) => {
            e.preventDefault();
            onNavigateSection('inicio');
          }}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
        >
          Lámina PDF
        </a>

        <nav
          aria-label="Navegación principal"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          <a
            href="#cargar"
            onClick={(e) => {
              e.preventDefault();
              onNavigateSection('cargar');
            }}
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Cargar imágenes
          </a>
          <a
            href="#organizar"
            onClick={(e) => {
              e.preventDefault();
              onNavigateSection('organizar');
            }}
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Organizar y vista previa
          </a>
          <a
            href="#ajustes"
            onClick={(e) => {
              e.preventDefault();
              onNavigateSection('ajustes');
            }}
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Generar PDF
          </a>
          <a
            href="#portatil"
            onClick={(e) => {
              e.preventDefault();
              onNavigateSection('portatil');
            }}
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Versión sin instalación
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onSelectFilesClick}
            disabled={!canAddMore}
            className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 disabled:text-slate-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          >
            Seleccionar imágenes
          </button>
        </div>
      </div>
    </header>
  );
};
