import { GMT_LOGO_URL } from '@gmt/content';
import { AlertBanner, ConfirmDialog, ToastBanner } from '@gmt/ui';
import {
  Download,
  RotateCcw,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useStudio } from '../context/StudioContext';

const STUDIO_NAV_ITEMS = [
  { to: '/', label: 'Resumen', end: true },
  { to: '/servicios', label: 'Servicios' },
  { to: '/proyectos', label: 'Proyectos' },
  { to: '/catalogo', label: 'Catálogo' },
  { to: '/galeria', label: 'Galería' },
  { to: '/cotizaciones', label: 'Cotizaciones' },
  { to: '/empresa', label: 'Empresa y SEO' },
  { to: '/publicacion', label: 'Validación y publicación' },
  { to: '/respaldos', label: 'Respaldos y migración' },
];

export function StudioLayout() {
  const {
    content,
    editorialDiff,
    liveValidation,
    hasLocalDraft,
    contentWarnings,
    storageError,
    clearStorageError,
    validationReport,
    setValidationReport,
    toast,
    showNotice,
    resetContent,
    importContentJson,
    exportContentJson,
  } = useStudio();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const handleImportFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      importContentJson(String(reader.result));
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#07111C] text-[#F1F5F9]">
      <header className="no-print sticky top-0 z-40 border-b border-[#1E3249] bg-[#07111C]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <NavLink
              to="/"
              className="inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap font-['Manrope'] text-[15px] font-bold tracking-tight text-[#F1F5F9] transition-colors hover:text-[#38BDF8]"
            >
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded">
                <img
                  src={GMT_LOGO_URL}
                  alt={content.company.legalName}
                  className="h-full w-full scale-[1.28] object-cover object-[50%_20%] brightness-0 invert"
                />
              </span>
              <span>{content.company.shortName} Studio</span>
            </NavLink>
            <span className="hidden text-xs text-[#64748B] sm:inline" aria-hidden="true">
              ·
            </span>
            <span className="hidden items-center gap-1.5 whitespace-nowrap rounded border border-[#26405D] bg-[#0D1B2A] px-2 py-0.5 font-['IBM_Plex_Mono'] text-[11px] text-[#38BDF8] sm:inline-flex">
              127.0.0.1:3001 · Local
            </span>
            {editorialDiff.hasPendingChanges && (
              <NavLink
                to="/publicacion"
                className="hidden items-center gap-1 whitespace-nowrap rounded border border-amber-500/40 bg-amber-950/35 px-2 py-0.5 font-['IBM_Plex_Mono'] text-[11px] text-amber-200 hover:border-amber-400 md:inline-flex"
              >
                {editorialDiff.totalChanged} cambio(s) sin publicar
              </NavLink>
            )}
            {!liveValidation.valid && (
              <NavLink
                to="/publicacion"
                className="hidden items-center gap-1 whitespace-nowrap rounded border border-rose-500/40 bg-rose-950/40 px-2 py-0.5 font-['IBM_Plex_Mono'] text-[11px] text-rose-200 hover:border-rose-400 md:inline-flex"
              >
                {liveValidation.errors.length} error(es)
              </NavLink>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-[#26405D] bg-[#0D1B2A] px-3 py-1.5 text-xs font-semibold text-[#F1F5F9] transition-colors hover:border-[#38BDF8] hover:bg-[#112236]"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Importar JSON</span>
            </button>
            <button
              type="button"
              onClick={() => void exportContentJson()}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md bg-[#0284C7] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#0369A1]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Exportar site-content.json</span>
            </button>
          </div>
        </div>

        <nav
          aria-label="Navegación de GMT Studio"
          className="border-t border-[#1E3249] bg-[#0A1624]"
        >
          <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-5 py-2 sm:px-6 lg:px-8">
            {STUDIO_NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-[#0284C7] text-white shadow-sm'
                      : 'text-[#CBD5E1] hover:bg-[#112236] hover:text-[#F8FAFC]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </div>
        </nav>
      </header>

      {/* Honest local-only separation disclaimer */}
      <div className="no-print border-b border-[#1E3249] bg-[#0A1624]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-5 py-2 text-xs text-[#94A3B8] sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-2">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[#38BDF8]" aria-hidden="true" />
            Entorno administrativo separado del sitio público (<code className="font-['IBM_Plex_Mono'] text-[#CBD5E1]">@gmt/studio</code>). No se incluye en <code className="font-['IBM_Plex_Mono'] text-[#CBD5E1]">dist/</code> público ni publica cambios automáticamente.
          </span>
          {hasLocalDraft && (
            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 font-semibold text-[#38BDF8] hover:underline"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Descartar borrador local
            </button>
          )}
        </div>
      </div>

      {storageError && (
        <div className="no-print mx-auto mt-4 w-full max-w-7xl px-5 sm:px-6 lg:px-8">
          <div className="overflow-hidden rounded-lg border border-[#7F1D1D]">
            <AlertBanner
              message={`Error de almacenamiento local: ${storageError}`}
              onDismiss={clearStorageError}
              maxWidthClass="max-w-7xl"
            />
          </div>
        </div>
      )}

      {contentWarnings.length > 0 && (
        <div className="no-print mx-auto mt-4 w-full max-w-7xl px-5 sm:px-6 lg:px-8">
          <div
            role="status"
            className="rounded-lg border border-amber-500/40 bg-amber-950/30 px-4 py-3 text-xs text-amber-200"
          >
            <p className="font-semibold text-amber-100">Advertencias de normalización</p>
            <ul className="mt-1.5 list-disc space-y-1 pl-4">
              {contentWarnings.map((warning, idx) => (
                <li key={idx}>{warning}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {validationReport && (
        <div className="no-print mx-auto mt-4 w-full max-w-7xl px-5 sm:px-6 lg:px-8">
          <div
            role="alert"
            className={`rounded-lg border px-4 py-3 text-xs ${
              validationReport.errors.length > 0
                ? 'border-red-500/40 bg-red-950/35 text-red-200'
                : 'border-[#38BDF8]/40 bg-[#0D1B2A] text-[#CBD5E1]'
            }`}
          >
            <div className="flex items-start justify-between gap-4">
              <p className="font-semibold text-[#F1F5F9]">{validationReport.source}</p>
              <button
                type="button"
                onClick={() => setValidationReport(null)}
                className="shrink-0 cursor-pointer rounded border border-[#26405D] px-2 py-0.5 text-[11px] font-medium text-[#CBD5E1] hover:border-[#38BDF8] hover:text-white"
              >
                Cerrar
              </button>
            </div>
            {validationReport.errors.length > 0 && (
              <ul className="mt-1.5 list-disc space-y-1 pl-4">
                {validationReport.errors.map((err, i) => (
                  <li key={`err-${i}`}>{err}</li>
                ))}
              </ul>
            )}
            {validationReport.warnings.length > 0 && (
              <ul className="mt-1.5 list-disc space-y-1 pl-4">
                {validationReport.warnings.map((warn, i) => (
                  <li key={`warn-${i}`}>{warn}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-8 sm:px-6 lg:px-8">
        <Outlet />
      </main>

      <ConfirmDialog
        open={confirmResetOpen}
        title="¿Descartar borrador editorial local?"
        description="Se eliminará el borrador almacenado en gmt_studio_editorial_draft_v1 y se recargará la referencia publicada."
        details={[
          `Cambios pendientes que se descartarán: ${editorialDiff.totalChanged}.`,
          'Tus cotizaciones formales, folios y respaldos no serán afectados.',
        ]}
        confirmLabel="Sí, descartar borrador"
        cancelLabel="Cancelar"
        tone="danger"
        onConfirm={() => {
          resetContent();
          setConfirmResetOpen(false);
          showNotice('Se recargó el contenido publicado.');
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />

      {toast && <ToastBanner message={toast} />}
    </div>
  );
}
