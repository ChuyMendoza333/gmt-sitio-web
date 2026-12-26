import { ArrowRight, Check, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  getCatalogSlug,
  getProjectSlug,
  getServiceSlug,
  resolveProjectCategoryName,
  resolveProjectTechnologyAreas,
  type CatalogItem,
  type ProjectCategoryItem,
  type ProjectItem,
  type QuoteCartItem,
  type ServiceItem,
} from '@gmt/core';
import { ResilientImage } from '../ResilientImage';
import { ProjectMediaGallery } from './ProjectMediaGallery';
import { ProjectSpecsView } from './ProjectSpecsView';
import { ProjectTimelineView } from './ProjectTimelineView';

export interface ProjectCaseStudyViewProps {
  project: ProjectItem;
  categories: ProjectCategoryItem[];
  services: ServiceItem[];
  catalog: CatalogItem[];
  allProjects: ProjectItem[];
  cartItems?: QuoteCartItem[];
  onToggleCartItem?: (item: CatalogItem) => void;
  onRequestSimilar?: () => void;
  isPreview?: boolean;
}

function cleanList(items?: string[]): string[] {
  return (items ?? []).map((i) => i.trim()).filter(Boolean);
}

function getRelatedProjects(project: ProjectItem, allProjects: ProjectItem[]): ProjectItem[] {
  const explicitIds = project.relatedProjectIds ?? [];
  if (explicitIds.length > 0) {
    return explicitIds
      .map((id) => allProjects.find((p) => p.id === id && p.id !== project.id))
      .filter((p): p is ProjectItem => Boolean(p));
  }
  return allProjects.filter((p) => p.id !== project.id).slice(0, 2);
}

export function ProjectCaseStudyView({
  project,
  categories,
  services,
  catalog,
  allProjects,
  cartItems = [],
  onToggleCartItem,
  onRequestSimilar,
  isPreview = false,
}: ProjectCaseStudyViewProps) {
  const categoryName = resolveProjectCategoryName(project, categories);
  const technologyAreas = resolveProjectTechnologyAreas(project, categories);
  const technologies = cleanList(project.technologies);

  const requirements = cleanList(project.requirements);
  const constraints = cleanList(project.constraints);
  const objectives = cleanList(project.objectives);
  const results = cleanList(project.results);
  const benefits = cleanList(project.benefits);
  const limitations = cleanList(project.limitations);

  const hasProblemSection = Boolean(
    project.context?.trim() ||
      project.problemStatement?.trim() ||
      project.challenge?.trim() ||
      requirements.length > 0 ||
      constraints.length > 0 ||
      objectives.length > 0
  );

  const hasSolutionSection = Boolean(
    project.proposedSolution?.trim() ||
      project.implementedSolution?.trim() ||
      project.solution?.trim() ||
      project.methodology?.trim()
  );

  const hasArchitectureSection = Boolean(
    project.systemArchitecture?.trim() || project.subsystemIntegration?.trim()
  );

  const hasSpecsSection = Boolean(
    (project.specGroups ?? []).some(
      (g) => g.name.trim() && (g.parameters ?? []).some((p) => p.name.trim() && p.value.trim())
    ) || cleanList(project.specs).length > 0
  );

  const hasTechSection = technologies.length > 0 || technologyAreas.length > 0;
  const visibleTimeline = (project.timeline ?? []).filter((t) => t.title.trim());
  const visibleMedia = (project.media ?? []).filter((m) => m.visible !== false && m.path.trim());

  const hasValidationResultsSection = Boolean(
    project.validationTesting?.trim() ||
      project.outcome?.trim() ||
      results.length > 0 ||
      benefits.length > 0 ||
      limitations.length > 0 ||
      project.futureEvolution?.trim()
  );

  const relatedServices = (project.relatedServiceIds ?? [])
    .map((id) => services.find((s) => s.id === id))
    .filter((s): s is ServiceItem => Boolean(s));

  const relatedCatalog = (project.relatedCatalogIds ?? [])
    .map((id) => catalog.find((c) => c.id === id))
    .filter((c): c is CatalogItem => Boolean(c));

  const relatedProjects = getRelatedProjects(project, allProjects);

  const toc: Array<{ id: string; label: string }> = [
    ...(hasProblemSection ? [{ id: 'sec-problema', label: 'Problemática y requerimientos' }] : []),
    ...(hasSolutionSection ? [{ id: 'sec-solucion', label: 'Desarrollo de la solución' }] : []),
    ...(hasArchitectureSection ? [{ id: 'sec-arquitectura', label: 'Arquitectura del sistema' }] : []),
    ...(hasSpecsSection ? [{ id: 'sec-especificaciones', label: 'Especificaciones técnicas' }] : []),
    ...(hasTechSection ? [{ id: 'sec-tecnologias', label: 'Tecnologías utilizadas' }] : []),
    ...(visibleTimeline.length > 0 ? [{ id: 'sec-cronologia', label: 'Cronología de ingeniería' }] : []),
    ...(visibleMedia.length > 0 ? [{ id: 'sec-multimedia', label: 'Galería y documentación' }] : []),
    ...(hasValidationResultsSection ? [{ id: 'sec-resultados', label: 'Resultados y validación' }] : []),
    ...(relatedServices.length > 0 ? [{ id: 'sec-servicios', label: 'Servicios relacionados' }] : []),
    ...(relatedCatalog.length > 0 ? [{ id: 'sec-productos', label: 'Productos relacionados' }] : []),
  ];

  const hasDates = Boolean(project.startDate?.trim() || project.endDate?.trim());

  return (
    <div className="space-y-12">
      <header className="space-y-6">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#94A3B8]">
          <span className="font-medium text-[#38BDF8]">{categoryName}</span>
          {project.subcategory?.trim() && (
            <>
              <span className="text-[#334155]" aria-hidden="true">·</span>
              <span>{project.subcategory}</span>
            </>
          )}
          {project.sector?.trim() && (
            <>
              <span className="text-[#334155]" aria-hidden="true">·</span>
              <span>{project.sector}</span>
            </>
          )}
          {project.year?.trim() && (
            <>
              <span className="text-[#334155]" aria-hidden="true">·</span>
              <span className="font-['IBM_Plex_Mono'] tabular-nums">{project.year}</span>
            </>
          )}
          {project.location?.trim() && (
            <>
              <span className="text-[#334155]" aria-hidden="true">·</span>
              <span>{project.location}</span>
            </>
          )}
        </div>

        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-4xl">
            <h1 className="font-['Manrope'] text-[clamp(1.85rem,3.4vw,2.75rem)] font-bold leading-tight tracking-[-0.02em] text-[#F8FAFC]">
              {project.title}
            </h1>
            {project.summary?.trim() && (
              <p className="mt-4 max-w-3xl text-[16px] leading-[1.7] text-[#CBD5E1]">
                {project.summary}
              </p>
            )}
          </div>
          {!isPreview && onRequestSimilar && (
            <button
              type="button"
              onClick={onRequestSimilar}
              className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md bg-[#0284C7] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0369A1] whitespace-nowrap"
            >
              Solicitar proyecto similar
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4 rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-5 text-xs sm:grid-cols-4">
          {project.projectStatus && (
            <div>
              <p className="text-[#94A3B8]">Estado técnico</p>
              <p className="mt-1 font-medium text-[#F8FAFC]">{project.projectStatus}</p>
            </div>
          )}
          {project.client?.trim() && (
            <div>
              <p className="text-[#94A3B8]">Cliente</p>
              <p className="mt-1 font-medium text-[#F8FAFC]">{project.client}</p>
            </div>
          )}
          {project.location?.trim() && (
            <div>
              <p className="text-[#94A3B8]">Ubicación</p>
              <p className="mt-1 font-medium text-[#F8FAFC]">{project.location}</p>
            </div>
          )}
          {hasDates ? (
            <div>
              <p className="text-[#94A3B8]">Periodo</p>
              <p className="mt-1 font-['IBM_Plex_Mono'] font-medium text-[#F8FAFC] tabular-nums">
                {project.startDate || '—'} / {project.endDate || '—'}
              </p>
            </div>
          ) : project.year?.trim() ? (
            <div>
              <p className="text-[#94A3B8]">Año</p>
              <p className="mt-1 font-['IBM_Plex_Mono'] font-medium text-[#F8FAFC] tabular-nums">
                {project.year}
              </p>
            </div>
          ) : null}
          {project.sector?.trim() && (
            <div>
              <p className="text-[#94A3B8]">Sector</p>
              <p className="mt-1 font-medium text-[#F8FAFC]">{project.sector}</p>
            </div>
          )}
        </div>

        {project.imageUrl?.trim() && (
          <div className="overflow-hidden rounded-lg border border-[#1E3249] bg-[#0D1B2A]">
            <ResilientImage
              src={project.imageUrl}
              alt={project.title}
              fallbackTitle={project.title}
              loading="eager"
              className="aspect-[16/9] w-full object-cover"
            />
          </div>
        )}
      </header>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="space-y-12 lg:col-span-8">
          {hasProblemSection && (
            <section id="sec-problema" className="scroll-mt-24 space-y-5 border-t border-[#1E3249] pt-8">
              <h2 className="font-['Manrope'] text-xl font-semibold text-[#F8FAFC]">
                Problemática y requerimientos
              </h2>

              {project.context?.trim() && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[#38BDF8]">
                    Contexto
                  </h3>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#CBD5E1]">
                    {project.context}
                  </p>
                </div>
              )}

              {(project.problemStatement?.trim() || project.challenge?.trim()) && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[#38BDF8]">
                    Problemática
                  </h3>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#CBD5E1]">
                    {project.problemStatement?.trim() || project.challenge}
                  </p>
                </div>
              )}

              {(requirements.length > 0 || constraints.length > 0 || objectives.length > 0) && (
                <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-2">
                  {requirements.length > 0 && (
                    <div className="rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-5">
                      <h3 className="text-xs font-semibold uppercase tracking-wide text-[#38BDF8]">
                        Requerimientos
                      </h3>
                      <ul className="mt-3 space-y-1.5 text-sm text-[#CBD5E1]">
                        {requirements.map((item, i) => (
                          <li key={`req-${i}`}>— {item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {constraints.length > 0 && (
                    <div className="rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-5">
                      <h3 className="text-xs font-semibold uppercase tracking-wide text-[#38BDF8]">
                        Restricciones
                      </h3>
                      <ul className="mt-3 space-y-1.5 text-sm text-[#CBD5E1]">
                        {constraints.map((item, i) => (
                          <li key={`con-${i}`}>— {item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {objectives.length > 0 && (
                    <div className="rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-5 sm:col-span-2">
                      <h3 className="text-xs font-semibold uppercase tracking-wide text-[#38BDF8]">
                        Objetivos
                      </h3>
                      <ul className="mt-3 grid grid-cols-1 gap-1.5 text-sm text-[#CBD5E1] sm:grid-cols-2">
                        {objectives.map((item, i) => (
                          <li key={`obj-${i}`} className="flex items-start gap-2">
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#38BDF8]" aria-hidden="true" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          {hasSolutionSection && (
            <section id="sec-solucion" className="scroll-mt-24 space-y-5 border-t border-[#1E3249] pt-8">
              <h2 className="font-['Manrope'] text-xl font-semibold text-[#F8FAFC]">
                Desarrollo de la solución
              </h2>

              {project.proposedSolution?.trim() && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[#38BDF8]">
                    Solución propuesta
                  </h3>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#CBD5E1]">
                    {project.proposedSolution}
                  </p>
                </div>
              )}

              {(project.implementedSolution?.trim() || project.solution?.trim()) && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[#38BDF8]">
                    Solución implementada
                  </h3>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#CBD5E1]">
                    {project.implementedSolution?.trim() || project.solution}
                  </p>
                </div>
              )}

              {project.methodology?.trim() && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[#38BDF8]">
                    Metodología de desarrollo
                  </h3>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#CBD5E1]">
                    {project.methodology}
                  </p>
                </div>
              )}
            </section>
          )}

          {hasArchitectureSection && (
            <section id="sec-arquitectura" className="scroll-mt-24 space-y-5 border-t border-[#1E3249] pt-8">
              <h2 className="font-['Manrope'] text-xl font-semibold text-[#F8FAFC]">
                Arquitectura del sistema
              </h2>
              {project.systemArchitecture?.trim() && (
                <p className="whitespace-pre-line text-sm leading-relaxed text-[#CBD5E1]">
                  {project.systemArchitecture}
                </p>
              )}
              {project.subsystemIntegration?.trim() && (
                <div className="rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-5">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[#38BDF8]">
                    Integración de subsistemas
                  </h3>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#CBD5E1]">
                    {project.subsystemIntegration}
                  </p>
                </div>
              )}
            </section>
          )}

          {hasSpecsSection && (
            <section id="sec-especificaciones" className="scroll-mt-24 space-y-5 border-t border-[#1E3249] pt-8">
              <h2 className="font-['Manrope'] text-xl font-semibold text-[#F8FAFC]">
                Especificaciones técnicas
              </h2>
              <ProjectSpecsView
                specGroups={project.specGroups}
                legacySpecs={project.specs}
                projectId={project.id}
              />
            </section>
          )}

          {hasTechSection && (
            <section id="sec-tecnologias" className="scroll-mt-24 space-y-4 border-t border-[#1E3249] pt-8">
              <h2 className="font-['Manrope'] text-xl font-semibold text-[#F8FAFC]">
                Tecnologías y áreas aplicadas
              </h2>
              {technologyAreas.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {technologyAreas.map((area) => (
                    <Link
                      key={area.id}
                      to={`/proyectos?cat=${encodeURIComponent(area.name)}`}
                      className="rounded border border-[#26405D] bg-[#0D1B2A] px-3 py-1.5 text-xs font-medium text-[#38BDF8] hover:border-[#38BDF8]"
                    >
                      {area.name}
                    </Link>
                  ))}
                </div>
              )}
              {technologies.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {technologies.map((tech, idx) => (
                    <span
                      key={`${project.id}-tech-${idx}`}
                      className="rounded border border-[#1E3249] bg-[#0D1B2A] px-2.5 py-1 font-['IBM_Plex_Mono'] text-xs text-[#CBD5E1]"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              )}
            </section>
          )}

          {visibleTimeline.length > 0 && (
            <section id="sec-cronologia" className="scroll-mt-24 space-y-5 border-t border-[#1E3249] pt-8">
              <h2 className="font-['Manrope'] text-xl font-semibold text-[#F8FAFC]">
                Cronología de ingeniería
              </h2>
              <ProjectTimelineView timeline={visibleTimeline} media={visibleMedia} />
            </section>
          )}

          {visibleMedia.length > 0 && (
            <section id="sec-multimedia" className="scroll-mt-24 space-y-5 border-t border-[#1E3249] pt-8">
              <h2 className="font-['Manrope'] text-xl font-semibold text-[#F8FAFC]">
                Galería y documentación
              </h2>
              <ProjectMediaGallery media={visibleMedia} projectTitle={project.title} />
            </section>
          )}

          {hasValidationResultsSection && (
            <section id="sec-resultados" className="scroll-mt-24 space-y-5 border-t border-[#1E3249] pt-8">
              <h2 className="font-['Manrope'] text-xl font-semibold text-[#F8FAFC]">
                Resultados y validación
              </h2>

              {project.validationTesting?.trim() && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[#38BDF8]">
                    Validación y pruebas
                  </h3>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#CBD5E1]">
                    {project.validationTesting}
                  </p>
                </div>
              )}

              {project.outcome?.trim() && (
                <div className="rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-5">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[#38BDF8]">
                    Resultado principal
                  </h3>
                  <p className="mt-2 text-sm font-medium leading-relaxed text-[#F1F5F9]">
                    {project.outcome}
                  </p>
                </div>
              )}

              {results.length > 0 && (
                <div className="rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-5">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[#38BDF8]">
                    Resultados documentados
                  </h3>
                  <ul className="mt-3 space-y-1.5 text-sm text-[#CBD5E1]">
                    {results.map((r, i) => (
                      <li key={`res-${i}`}>— {r}</li>
                    ))}
                  </ul>
                </div>
              )}

              {(benefits.length > 0 || limitations.length > 0) && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {benefits.length > 0 && (
                    <div className="rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-5">
                      <h3 className="text-xs font-semibold uppercase tracking-wide text-[#38BDF8]">
                        Beneficios obtenidos
                      </h3>
                      <ul className="mt-3 space-y-1.5 text-sm text-[#CBD5E1]">
                        {benefits.map((b, i) => (
                          <li key={`ben-${i}`}>— {b}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {limitations.length > 0 && (
                    <div className="rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-5">
                      <h3 className="text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">
                        Limitaciones conocidas
                      </h3>
                      <ul className="mt-3 space-y-1.5 text-sm text-[#94A3B8]">
                        {limitations.map((lim, i) => (
                          <li key={`lim-${i}`}>— {lim}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {project.futureEvolution?.trim() && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[#38BDF8]">
                    Evolución futura
                  </h3>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#CBD5E1]">
                    {project.futureEvolution}
                  </p>
                </div>
              )}
            </section>
          )}
        </div>

        <aside className="lg:col-span-4">
          <div className="space-y-6 rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-6 lg:sticky lg:top-24">
            {toc.length > 0 && (
              <div>
                <h2 className="font-['Manrope'] text-sm font-semibold text-[#F8FAFC]">
                  Índice de contenido
                </h2>
                <nav aria-label="Índice del caso de estudio" className="mt-3">
                  <ul className="space-y-2 text-xs">
                    {toc.map((item) => (
                      <li key={item.id}>
                        <a
                          href={`#${item.id}`}
                          className="text-[#CBD5E1] transition-colors hover:text-[#38BDF8]"
                        >
                          {item.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </nav>
              </div>
            )}

            <div className={toc.length > 0 ? 'border-t border-[#1E3249] pt-5' : ''}>
              <p className="text-xs leading-relaxed text-[#94A3B8]">
                {relatedServices.length > 0
                  ? 'Al solicitar un proyecto similar se agregarán los servicios relacionados al cotizador y se conservará la referencia de este caso de estudio.'
                  : 'Solicita una evaluación técnica tomando este proyecto como referencia. No se generan precios automáticos a partir de proyectos anteriores.'}
              </p>

              {!isPreview && onRequestSimilar && (
                <button
                  type="button"
                  onClick={onRequestSimilar}
                  className="mt-4 inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-[#0284C7] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0369A1]"
                >
                  Solicitar proyecto similar
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </aside>
      </div>

      {relatedServices.length > 0 && (
        <section id="sec-servicios" className="scroll-mt-24 border-t border-[#1E3249] pt-10">
          <h2 className="font-['Manrope'] text-lg font-semibold text-[#F8FAFC]">
            Servicios involucrados
          </h2>
          <div className="mt-5 divide-y divide-[#1E3249] border-t border-b border-[#1E3249]">
            {relatedServices.map((srv) => (
              <Link
                key={srv.id}
                to={`/servicios/${getServiceSlug(srv)}`}
                className="flex flex-col justify-between gap-2 py-4 transition-colors hover:bg-[#0D1B2A]/80 sm:flex-row sm:items-center sm:px-3"
              >
                <div>
                  <p className="font-['Manrope'] text-sm font-semibold text-[#F1F5F9]">
                    <span className="mr-2 font-['IBM_Plex_Mono'] text-xs text-[#38BDF8]">
                      {srv.index}.
                    </span>
                    {srv.title}
                  </p>
                  {srv.summary && (
                    <p className="mt-0.5 line-clamp-1 text-xs text-[#94A3B8]">{srv.summary}</p>
                  )}
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[#38BDF8]">
                  Ver servicio
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {relatedCatalog.length > 0 && (
        <section id="sec-productos" className="scroll-mt-24 border-t border-[#1E3249] pt-10">
          <h2 className="font-['Manrope'] text-lg font-semibold text-[#F8FAFC]">
            Productos y módulos utilizados
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-3">
            {relatedCatalog.map((item) => {
              const inCart = cartItems.some((c) => c.catalogId === item.id);
              return (
                <div
                  key={item.id}
                  className="flex flex-col overflow-hidden rounded-lg border border-[#1E3249] bg-[#0D1B2A]"
                >
                  <Link
                    to={`/catalogo/${getCatalogSlug(item)}`}
                    className="block overflow-hidden bg-[#07111C]"
                  >
                    <ResilientImage
                      src={item.imageUrl}
                      alt={item.name}
                      fallbackTitle={item.name}
                      className="aspect-[4/3] w-full object-cover"
                    />
                  </Link>
                  <div className="flex flex-1 flex-col p-4">
                    <p className="font-['IBM_Plex_Mono'] text-[11px] text-[#38BDF8]">{item.sku}</p>
                    <Link
                      to={`/catalogo/${getCatalogSlug(item)}`}
                      className="mt-1 font-['Manrope'] text-sm font-semibold text-[#F1F5F9] hover:text-[#38BDF8]"
                    >
                      {item.name}
                    </Link>
                    {!isPreview && onToggleCartItem && (
                      <button
                        type="button"
                        disabled={!item.available}
                        onClick={() => onToggleCartItem(item)}
                        className={`mt-4 inline-flex min-h-[36px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-md text-xs font-semibold transition-colors disabled:opacity-50 ${
                          inCart
                            ? 'bg-[#0284C7] text-white'
                            : 'border border-[#2A425E] bg-[#07111C] text-[#F1F5F9] hover:border-[#38BDF8]'
                        }`}
                      >
                        {inCart ? (
                          <>
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            En cotizador
                          </>
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            Agregar producto
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {relatedProjects.length > 0 && !isPreview && (
        <section className="border-t border-[#1E3249] pt-10">
          <h2 className="font-['Manrope'] text-lg font-semibold text-[#F8FAFC]">
            Proyectos relacionados
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2">
            {relatedProjects.map((rel) => (
              <Link
                key={rel.id}
                to={`/proyectos/${getProjectSlug(rel)}`}
                className="card-interactive group flex flex-col overflow-hidden rounded-lg border border-[#1E3249] bg-[#0D1B2A] sm:flex-row"
              >
                <div className="shrink-0 overflow-hidden bg-[#0A1624] sm:w-44">
                  <ResilientImage
                    src={rel.imageUrl}
                    alt={rel.title}
                    fallbackTitle={rel.title}
                    className="aspect-[4/3] h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-center p-5">
                  <p className="text-xs text-[#94A3B8]">
                    {resolveProjectCategoryName(rel, categories)} · {rel.year}
                  </p>
                  <h3 className="mt-1 font-['Manrope'] text-base font-semibold text-[#F1F5F9] group-hover:text-[#38BDF8]">
                    {rel.title}
                  </h3>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
