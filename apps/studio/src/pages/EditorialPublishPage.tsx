import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Eye,
  FileCheck2,
  FileDiff,
  PackageCheck,
  RotateCcw,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import {
  buildPublicMediaManifest,
  extractPublicSeoMetadata,
  type ValidationEntityScope,
} from '@gmt/content';
import { ConfirmDialog } from '@gmt/ui';
import { useStudio } from '../context/StudioContext';

const SCOPE_LABELS: Record<ValidationEntityScope, { label: string; route?: string }> = {
  schema: { label: 'Esquema y versión' },
  security: { label: 'Separación público / privado' },
  company: { label: 'Empresa, portada y SEO', route: '/empresa' },
  taxonomies: { label: 'Taxonomías y categorías', route: '/servicios' },
  services: { label: 'Servicios de ingeniería', route: '/servicios' },
  projects: { label: 'Proyectos y casos de estudio', route: '/proyectos' },
  catalog: { label: 'Catálogo, variantes y reglas', route: '/catalogo' },
  gallery: { label: 'Galería institucional', route: '/galeria' },
  media: { label: 'Recursos multimedia', route: '/proyectos' },
};

type PreviewTab = 'summary' | 'services' | 'projects' | 'catalog' | 'gallery';

export function EditorialPublishPage() {
  const {
    content,
    editorialDiff,
    liveValidation,
    hasLocalDraft,
    studioConfig,
    importPublishedBaseline,
    createDraftFromPublished,
    resetContent,
    exportContentJson,
    exportValidatedPackage,
    setValidationReport,
    showNotice,
  } = useStudio();

  const baselineInputRef = useRef<HTMLInputElement | null>(null);
  const [previewTab, setPreviewTab] = useState<PreviewTab>('summary');
  const [confirmRestoreOpen, setConfirmRestoreOpen] = useState(false);

  const seoPreview = useMemo(() => extractPublicSeoMetadata(content), [content]);
  const mediaManifest = useMemo(() => buildPublicMediaManifest(content), [content]);

  const publishedServices = useMemo(
    () => content.services.filter((s) => !s.status || s.status === 'published'),
    [content.services]
  );
  const publishedProjects = useMemo(
    () => content.projects.filter((p) => !p.publicationStatus || p.publicationStatus === 'published'),
    [content.projects]
  );
  const publishedCatalog = useMemo(
    () => content.catalog.filter((c) => !c.publicationStatus || c.publicationStatus === 'published'),
    [content.catalog]
  );

  const handleBaselineUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      importPublishedBaseline(String(reader.result));
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const handleRunDeepValidation = () => {
    if (liveValidation.valid && liveValidation.warnings.length === 0) {
      setValidationReport(null);
      showNotice('Validación Zod y referencias superada sin errores ni advertencias.');
      return;
    }
    setValidationReport({
      source: liveValidation.valid
        ? `Validación completa con ${liveValidation.warnings.length} advertencia(s)`
        : `Validación bloqueada: ${liveValidation.errors.length} error(es) crítico(s)`,
      errors: liveValidation.errors,
      warnings: liveValidation.warnings,
    });
  };

  const workflowSteps = [
    {
      num: '01',
      title: 'Importar publicado',
      detail: studioConfig.lastPublishedImportAt
        ? `Última carga: ${new Date(studioConfig.lastPublishedImportAt).toLocaleString('es-MX')}`
        : 'Base activa: packages/content/src/site-content.json',
      done: true,
    },
    {
      num: '02',
      title: 'Crear / mantener borrador',
      detail: hasLocalDraft ? 'Borrador activo en localStorage' : 'Aún sin borrador divergente',
      done: hasLocalDraft,
    },
    {
      num: '03',
      title: 'Editar entidades',
      detail: `${editorialDiff.totalChanged} cambio(s) vs publicado`,
      done: editorialDiff.hasPendingChanges,
    },
    {
      num: '04',
      title: 'Validar esquema y reglas',
      detail: liveValidation.valid
        ? `Válido (${liveValidation.warnings.length} advert.)`
        : `${liveValidation.errors.length} error(es) crítico(s)`,
      done: liveValidation.valid,
    },
    {
      num: '05',
      title: 'Previsualizar público',
      detail: `${publishedServices.length} srv · ${publishedProjects.length} pry · ${publishedCatalog.length} cat`,
      done: true,
    },
    {
      num: '06',
      title: 'Revisar diferencias',
      detail: editorialDiff.hasPendingChanges ? 'Listo para inspección' : 'Sin diferencias',
      done: true,
    },
    {
      num: '07',
      title: 'Exportar validado',
      detail: liveValidation.valid ? 'Listo para descarga local' : 'Bloqueado hasta corregir errores',
      done: liveValidation.valid,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-['Manrope'] text-2xl font-bold tracking-tight text-[#F1F5F9]">
            Flujo editorial, validación y exportación pública
          </h1>
          <p className="mt-1 max-w-3xl text-xs leading-relaxed text-[#94A3B8]">
            Compara el contenido publicado contra tu borrador local, valida esquemas Zod, referencias e integridad antes de exportar. Ninguna edición altera el sitio público automáticamente ni simula commits o despliegues.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={baselineInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleBaselineUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => baselineInputRef.current?.click()}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-md border border-[#26405D] bg-[#0D1B2A] px-3 py-1.5 text-xs font-semibold text-[#F1F5F9] hover:border-[#38BDF8]"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            Importar base publicada
          </button>
          {!hasLocalDraft && (
            <button
              type="button"
              onClick={createDraftFromPublished}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-md border border-[#26405D] bg-[#0D1B2A] px-3 py-1.5 text-xs font-semibold text-[#38BDF8] hover:border-[#38BDF8]"
            >
              Crear borrador editable
            </button>
          )}
          <button
            type="button"
            onClick={() => setConfirmRestoreOpen(true)}
            disabled={!hasLocalDraft}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-md border border-[#26405D] bg-[#0D1B2A] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] hover:border-amber-400 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Restaurar desde publicado
          </button>
          <button
            type="button"
            onClick={() => void exportContentJson()}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-md border border-[#0284C7] bg-[#0D1B2A] px-3 py-1.5 text-xs font-semibold text-[#38BDF8] hover:bg-[#112236]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Exportar site-content.json
          </button>
          <button
            type="button"
            onClick={() => void exportValidatedPackage()}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-md bg-[#0284C7] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0369A1]"
          >
            <PackageCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Exportar paquete publicable
          </button>
        </div>
      </div>

      {/* Flujo de 7 etapas */}
      <section className="rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-['Manrope'] text-sm font-semibold text-[#F8FAFC]">
            Estado del ciclo editorial
          </h2>
          <button
            type="button"
            onClick={handleRunDeepValidation}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-[#26405D] bg-[#07111C] px-2.5 py-1 text-[11px] font-semibold text-[#38BDF8] hover:border-[#38BDF8]"
          >
            <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
            Mostrar detalle completo arriba
          </button>
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-7">
          {workflowSteps.map((step) => (
            <div
              key={step.num}
              className={`rounded-md border p-3 ${
                step.done
                  ? 'border-[#26405D] bg-[#07111C]'
                  : 'border-amber-500/40 bg-amber-950/20'
              }`}
            >
              <span className="font-['IBM_Plex_Mono'] text-[11px] font-semibold text-[#38BDF8]">
                {step.num}
              </span>
              <p className="mt-1 text-xs font-semibold text-[#F1F5F9]">{step.title}</p>
              <p className="mt-1 text-[11px] text-[#94A3B8]">{step.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Validación por entidad */}
      <section className="space-y-4 rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {liveValidation.valid ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-400" aria-hidden="true" />
            ) : (
              <ShieldAlert className="h-5 w-5 text-rose-400" aria-hidden="true" />
            )}
            <div>
              <h2 className="font-['Manrope'] text-base font-semibold text-[#F8FAFC]">
                Validación integral en tiempo de ejecución (Zod + referencias)
              </h2>
              <p className="text-xs text-[#94A3B8]">
                {liveValidation.valid
                  ? `Esquema v${liveValidation.schemaVersion} válido para exportación (${liveValidation.warnings.length} advertencia(s) no bloqueante(s)).`
                  : `Exportación bloqueada: ${liveValidation.errors.length} error(es) crítico(s) y ${liveValidation.warnings.length} advertencia(s).`}
              </p>
            </div>
          </div>
          <span className="rounded border border-[#26405D] bg-[#07111C] px-2.5 py-1 font-['IBM_Plex_Mono'] text-[11px] text-[#CBD5E1]">
            {mediaManifest.entries.length} recurso(s) en manifiesto multimedia
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {(Object.keys(SCOPE_LABELS) as ValidationEntityScope[]).map((scope) => {
            const group = liveValidation.byScope[scope];
            const meta = SCOPE_LABELS[scope];
            const hasErrors = group.errors.length > 0;
            const hasWarnings = group.warnings.length > 0;
            return (
              <div
                key={scope}
                className={`rounded-md border p-3.5 text-xs ${
                  hasErrors
                    ? 'border-rose-500/50 bg-rose-950/25'
                    : hasWarnings
                      ? 'border-amber-500/40 bg-amber-950/20'
                      : 'border-[#1E3249] bg-[#07111C]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#F1F5F9]">{meta.label}</span>
                  {meta.route && (
                    <Link to={meta.route} className="text-[11px] text-[#38BDF8] hover:underline">
                      Editar →
                    </Link>
                  )}
                </div>
                <p className="mt-1 font-['IBM_Plex_Mono'] text-[11px] text-[#94A3B8]">
                  {group.errors.length} error(es) · {group.warnings.length} advertencia(s)
                </p>
                {group.errors.slice(0, 3).map((err, idx) => (
                  <p key={idx} className="mt-1.5 text-[11px] text-rose-200">
                    • {err}
                  </p>
                ))}
                {group.warnings.slice(0, 2).map((warn, idx) => (
                  <p key={idx} className="mt-1 text-[11px] text-amber-200">
                    • {warn}
                  </p>
                ))}
              </div>
            );
          })}
        </div>
      </section>

      {/* Comparación publicado vs borrador */}
      <section className="space-y-4 rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileDiff className="h-5 w-5 text-[#38BDF8]" aria-hidden="true" />
            <div>
              <h2 className="font-['Manrope'] text-base font-semibold text-[#F8FAFC]">
                Comparación: contenido publicado vs borrador actual
              </h2>
              <p className="text-xs text-[#94A3B8]">
                {editorialDiff.hasPendingChanges
                  ? `${editorialDiff.totalAdded} agregado(s), ${editorialDiff.totalModified} modificado(s), ${editorialDiff.totalRemoved} eliminado(s).`
                  : 'El borrador coincide exactamente con la referencia publicada cargada.'}
              </p>
            </div>
          </div>
        </div>

        {!editorialDiff.hasPendingChanges ? (
          <div className="rounded-md border border-[#1E3249] bg-[#07111C] p-4 text-xs text-[#94A3B8]">
            No hay cambios pendientes por exportar respecto al contenido público base.
          </div>
        ) : (
          <div className="space-y-3">
            {editorialDiff.sections
              .filter((sec) => sec.changes.length > 0)
              .map((sec) => (
                <div
                  key={sec.section}
                  className="rounded-md border border-[#1E3249] bg-[#07111C] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold text-[#F1F5F9]">{sec.title}</h3>
                    <span className="font-['IBM_Plex_Mono'] text-[11px] text-[#94A3B8]">
                      +{sec.added} · ~{sec.modified} · -{sec.removed}
                    </span>
                  </div>
                  <ul className="mt-2.5 space-y-2 text-xs">
                    {sec.changes.map((chg) => (
                      <li
                        key={`${chg.section}-${chg.entityId}`}
                        className="flex flex-wrap items-baseline justify-between gap-2 border-t border-[#16273B] pt-2"
                      >
                        <div>
                          <span
                            className={`mr-2 inline-block rounded px-1.5 py-0.5 font-['IBM_Plex_Mono'] text-[10px] font-semibold uppercase ${
                              chg.changeKind === 'added'
                                ? 'bg-emerald-950 text-emerald-300'
                                : chg.changeKind === 'removed'
                                  ? 'bg-rose-950 text-rose-300'
                                  : 'bg-sky-950 text-sky-300'
                            }`}
                          >
                            {chg.changeKind === 'added'
                              ? 'Nuevo'
                              : chg.changeKind === 'removed'
                                ? 'Eliminado'
                                : 'Editado'}
                          </span>
                          <span className="font-medium text-[#F1F5F9]">{chg.label}</span>
                        </div>
                        <span className="font-['IBM_Plex_Mono'] text-[11px] text-[#94A3B8]">
                          Campos: {chg.changedFields.join(', ')}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
          </div>
        )}
      </section>

      {/* Previsualización estricta del resultado público */}
      <section className="space-y-4 rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Eye className="h-5 w-5 text-[#38BDF8]" aria-hidden="true" />
            <div>
              <h2 className="font-['Manrope'] text-base font-semibold text-[#F8FAFC]">
                Previsualización de contenido público
              </h2>
              <p className="text-xs text-[#94A3B8]">
                Muestra únicamente registros con estado publicado (excluyendo borradores y archivados).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['summary', 'Portada y SEO'],
                ['services', `Servicios (${publishedServices.length})`],
                ['projects', `Proyectos (${publishedProjects.length})`],
                ['catalog', `Catálogo (${publishedCatalog.length})`],
                ['gallery', `Galería (${content.gallery.length})`],
              ] as Array<[PreviewTab, string]>
            ).map(([tabId, label]) => (
              <button
                key={tabId}
                type="button"
                onClick={() => setPreviewTab(tabId)}
                className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium ${
                  previewTab === tabId
                    ? 'bg-[#0284C7] text-white'
                    : 'border border-[#26405D] bg-[#07111C] text-[#CBD5E1] hover:border-[#38BDF8]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {previewTab === 'summary' && (
          <div className="grid grid-cols-1 gap-4 rounded-md border border-[#1E3249] bg-[#07111C] p-5 md:grid-cols-2">
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#38BDF8]">
                Portada pública
              </p>
              <p className="font-['Manrope'] text-lg font-bold text-[#F1F5F9]">
                {content.company.heroTitle}
              </p>
              <p className="text-xs leading-relaxed text-[#CBD5E1]">
                {content.company.heroSubtitle}
              </p>
              <p className="text-[11px] text-[#94A3B8]">
                {content.company.legalName} · {content.company.city}, {content.company.country}
              </p>
            </div>
            <div className="space-y-2 border-t border-[#1E3249] pt-4 md:border-l md:border-t-0 md:pl-5 md:pt-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#38BDF8]">
                Metadatos SEO públicos
              </p>
              <p className="text-xs font-semibold text-[#F1F5F9]">{seoPreview.title}</p>
              <p className="text-xs leading-relaxed text-[#94A3B8]">{seoPreview.description}</p>
              <p className="font-['IBM_Plex_Mono'] text-[11px] text-[#64748B]">
                Correo: {content.company.email} · WhatsApp: {content.company.whatsapp}
              </p>
            </div>
          </div>
        )}

        {previewTab === 'services' && (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {publishedServices.map((srv) => (
              <div
                key={srv.id}
                className="rounded-md border border-[#1E3249] bg-[#07111C] p-4 text-xs"
              >
                <p className="font-['IBM_Plex_Mono'] text-[11px] text-[#38BDF8]">
                  /{srv.slug} · {srv.index}
                </p>
                <p className="mt-1 font-['Manrope'] text-sm font-semibold text-[#F1F5F9]">
                  {srv.title}
                </p>
                <p className="mt-1 text-[#94A3B8]">{srv.summary}</p>
              </div>
            ))}
          </div>
        )}

        {previewTab === 'projects' && (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {publishedProjects.map((prj) => (
              <div
                key={prj.id}
                className="rounded-md border border-[#1E3249] bg-[#07111C] p-4 text-xs"
              >
                <p className="font-['IBM_Plex_Mono'] text-[11px] text-[#38BDF8]">
                  /proyectos/{prj.slug} · {prj.year}
                </p>
                <p className="mt-1 font-['Manrope'] text-sm font-semibold text-[#F1F5F9]">
                  {prj.title}
                </p>
                <p className="mt-1 text-[#94A3B8]">{prj.summary}</p>
              </div>
            ))}
          </div>
        )}

        {previewTab === 'catalog' && (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {publishedCatalog.map((item) => (
              <div
                key={item.id}
                className="rounded-md border border-[#1E3249] bg-[#07111C] p-4 text-xs"
              >
                <p className="font-['IBM_Plex_Mono'] text-[11px] text-[#38BDF8]">
                  /catalogo/{item.slug} · SKU {item.sku} · {item.modality ?? 'standard'}
                </p>
                <p className="mt-1 font-['Manrope'] text-sm font-semibold text-[#F1F5F9]">
                  {item.name}
                </p>
                <p className="mt-1 text-[#94A3B8]">
                  {item.basePriceMXN !== null
                    ? `$${item.basePriceMXN.toLocaleString('es-MX')} ${item.currency ?? 'MXN'}`
                    : 'Bajo cotización técnica'}
                </p>
              </div>
            ))}
          </div>
        )}

        {previewTab === 'gallery' && (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {content.gallery.map((g) => (
              <div
                key={g.id}
                className="rounded-md border border-[#1E3249] bg-[#07111C] p-3 text-xs"
              >
                <p className="font-semibold text-[#F1F5F9]">{g.title}</p>
                <p className="mt-0.5 text-[11px] text-[#94A3B8]">
                  {g.category} ({g.year})
                </p>
                <p className="mt-1 truncate font-['IBM_Plex_Mono'] text-[10px] text-[#64748B]">
                  {g.imageUrl}
                </p>
              </div>
            ))}
          </div>
        )}

        {!liveValidation.valid && (
          <div className="flex items-start gap-2 rounded-md border border-rose-500/40 bg-rose-950/30 p-3 text-xs text-rose-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Mientras existan errores críticos en validación, la exportación de{' '}
              <code>site-content.json</code> y del paquete publicable permanece bloqueada.
            </span>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={confirmRestoreOpen}
        title="¿Restaurar el borrador desde el contenido publicado?"
        description="Esta acción descartará todas las ediciones no exportadas del borrador editorial local actual."
        details={[
          `Cambios locales que se perderán: ${editorialDiff.totalChanged} modificación(es).`,
          'Tus cotizaciones formales, folios, revisiones y solicitudes en otros almacenes de Studio NO serán modificados.',
        ]}
        confirmLabel="Sí, restaurar desde publicado"
        cancelLabel="Cancelar"
        tone="danger"
        onConfirm={() => {
          resetContent();
          setConfirmRestoreOpen(false);
          showNotice('Borrador restaurado a la referencia publicada.');
        }}
        onCancel={() => setConfirmRestoreOpen(false)}
      />
    </div>
  );
}
