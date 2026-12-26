import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Database, FileDiff, ShieldCheck } from 'lucide-react';
import { PUBLIC_SITE_CONFIG, validatePublicContent } from '@gmt/content';
import { loadAdminQuotes } from '@gmt/core/studio-browser';
import { useStudio } from '../context/StudioContext';

export function DashboardPage() {
  const {
    content,
    editorialDiff,
    liveValidation,
    hasLocalDraft,
    setValidationReport,
    showNotice,
  } = useStudio();

  const publishedServices = content.services.filter(
    (s) => !s.status || s.status === 'published'
  ).length;
  const publishedProjects = content.projects.filter(
    (p) => !p.publicationStatus || p.publicationStatus === 'published'
  ).length;
  const publishedCatalog = content.catalog.filter(
    (c) => !c.publicationStatus || c.publicationStatus === 'published'
  ).length;

  const formalQuotesCount = useMemo(() => loadAdminQuotes().documents.length, []);

  const handleRunValidation = () => {
    const check = validatePublicContent(content, PUBLIC_SITE_CONFIG);
    if (check.errors.length === 0 && check.warnings.length === 0) {
      setValidationReport(null);
      showNotice('Validación Zod y referencias superada: sin errores ni advertencias.');
      return;
    }
    setValidationReport({
      source:
        check.errors.length > 0
          ? `Validación con ${check.errors.length} error(es)`
          : `Validación con ${check.warnings.length} advertencia(s)`,
      errors: check.errors,
      warnings: check.warnings,
    });
    showNotice(
      check.errors.length > 0
        ? `Se encontraron ${check.errors.length} error(es) de integridad.`
        : `Se encontraron ${check.warnings.length} advertencia(s).`
    );
  };

  const quickCards = [
    {
      to: '/servicios',
      label: 'Servicios de ingeniería',
      metric: `${publishedServices} / ${content.services.length}`,
      hint: 'publicados / totales',
    },
    {
      to: '/proyectos',
      label: 'Casos de estudio',
      metric: `${publishedProjects} / ${content.projects.length}`,
      hint: 'publicados / totales',
    },
    {
      to: '/catalogo',
      label: 'Catálogo industrial',
      metric: `${publishedCatalog} / ${content.catalog.length}`,
      hint: 'publicados / totales',
    },
    {
      to: '/galeria',
      label: 'Galería técnica',
      metric: `${content.gallery.length}`,
      hint: 'elementos registrados',
    },
    {
      to: '/cotizaciones',
      label: 'Cotizaciones formales',
      metric: `${formalQuotesCount}`,
      hint: 'documentos locales en Studio',
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-['Manrope'] text-2xl font-bold tracking-tight text-[#F1F5F9]">
            GMT Studio · Resumen editorial y comercial
          </h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Administra fichas técnicas, casos de estudio, catálogo configurable y cotizaciones formales en local.
          </p>
        </div>
        <button
          type="button"
          onClick={handleRunValidation}
          className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-md border border-[#26405D] bg-[#0D1B2A] px-4 py-2 text-xs font-semibold text-[#F1F5F9] transition-colors hover:border-[#38BDF8] hover:bg-[#112236]"
        >
          <ShieldCheck className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
          Validar contenido (Zod + referencias)
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {quickCards.map((card) => (
          <Link
            key={card.to}
            to={card.to}
            className="group rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-5 transition-colors hover:border-[#38BDF8]"
          >
            <p className="text-xs text-[#94A3B8] group-hover:text-[#CBD5E1]">{card.label}</p>
            <p className="mt-1.5 font-['IBM_Plex_Mono'] text-2xl font-medium text-[#F1F5F9] tabular-nums">
              {card.metric}
            </p>
            <p className="mt-1 text-[11px] text-[#64748B]">{card.hint}</p>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-6 lg:col-span-2">
          <h2 className="font-['Manrope'] text-base font-semibold text-[#F8FAFC]">
            Flujo de publicación en monorepo (@gmt/studio → @gmt/web)
          </h2>
          <ol className="mt-4 space-y-2.5 text-sm leading-relaxed text-[#CBD5E1]">
            <li>
              <span className="mr-2 font-['IBM_Plex_Mono'] text-xs text-[#38BDF8]">01.</span>
              La fuente única de verdad del contenido público vive en{' '}
              <span className="font-['IBM_Plex_Mono'] text-xs text-[#F8FAFC]">
                packages/content/src/site-content.json
              </span>
              .
            </li>
            <li>
              <span className="mr-2 font-['IBM_Plex_Mono'] text-xs text-[#38BDF8]">02.</span>
              Revisa cambios, previsualiza el resultado público y valida esquemas en{' '}
              <Link to="/publicacion" className="font-semibold text-[#38BDF8] hover:underline">
                Validación y publicación
              </Link>
              .
            </li>
            <li>
              <span className="mr-2 font-['IBM_Plex_Mono'] text-xs text-[#38BDF8]">03.</span>
              Resguarda cotizaciones, folios, solicitudes y revisiones desde{' '}
              <Link to="/respaldos" className="font-semibold text-[#38BDF8] hover:underline">
                Respaldos y migración
              </Link>
              .
            </li>
            <li>
              <span className="mr-2 font-['IBM_Plex_Mono'] text-xs text-[#38BDF8]">04.</span>
              Ejecuta{' '}
              <span className="font-['IBM_Plex_Mono'] text-xs text-[#F8FAFC]">
                npm run validate:content && npm run build
              </span>{' '}
              para generar{' '}
              <span className="font-['IBM_Plex_Mono'] text-xs text-[#F8FAFC]">
                apps/web/dist/
              </span>{' '}
              exclusivamente con el sitio público.
            </li>
          </ol>
        </div>

        <div className="space-y-4 rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-6">
          <h2 className="font-['Manrope'] text-base font-semibold text-[#F8FAFC]">
            Estado del espacio de trabajo
          </h2>
          <div className="space-y-2.5 text-xs text-[#CBD5E1]">
            <p className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#38BDF8]" aria-hidden="true" />
              Esquema v{content.schemaVersion ?? 5} ·{' '}
              {liveValidation.valid
                ? 'Validación correcta'
                : `${liveValidation.errors.length} error(es)`}
            </p>
            <p>
              Origen activo:{' '}
              <span className="font-semibold text-[#F8FAFC]">
                {hasLocalDraft ? 'Borrador separado en Studio' : 'Archivo base del repositorio'}
              </span>
            </p>
            <p>
              Cambios vs publicado:{' '}
              <span className="font-['IBM_Plex_Mono'] text-[#38BDF8]">
                {editorialDiff.totalChanged} registro(s)
              </span>
            </p>
            <p>
              Última actualización:{' '}
              <span className="font-['IBM_Plex_Mono'] text-[#94A3B8]">
                {new Date(content.updatedAt).toLocaleString('es-MX')}
              </span>
            </p>
          </div>
          <div className="flex flex-col gap-2 border-t border-[#1E3249] pt-4">
            <Link
              to="/publicacion"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#38BDF8] hover:underline"
            >
              <FileDiff className="h-3.5 w-3.5" aria-hidden="true" />
              Ir a revisión y exportación validada →
            </Link>
            <Link
              to="/respaldos"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#38BDF8] hover:underline"
            >
              <Database className="h-3.5 w-3.5" aria-hidden="true" />
              Administrar almacenes y respaldos →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
