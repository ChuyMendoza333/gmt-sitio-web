import { ArrowRight, Check, ExternalLink, FileText, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  formatMXN,
  getCatalogSlug,
  getProjectSlug,
  getProjectsForService,
  getServiceSlug,
  type CatalogItem,
  type ProjectItem,
  type QuoteCartItem,
  type ServiceCategoryItem,
  type ServiceItem,
  type ServiceTechnicalResponses,
} from '@gmt/core';
import { ResilientImage } from '../ResilientImage';
import { DynamicTechnicalForm } from './DynamicTechnicalForm';

export interface ServiceSheetViewProps {
  service: ServiceItem;
  categories: ServiceCategoryItem[];
  projects: ProjectItem[];
  catalog: CatalogItem[];
  relatedServices?: ServiceItem[];
  cartItems?: QuoteCartItem[];
  isSelected?: boolean;
  technicalResponses?: ServiceTechnicalResponses;
  onTechnicalResponsesChange?: (next: ServiceTechnicalResponses) => void;
  onAddAndQuote?: () => void;
  onAddAndStay?: () => void;
  onToggleCartItem?: (item: CatalogItem) => void;
  isPreview?: boolean;
}

export function ServiceSheetView({
  service,
  categories,
  projects,
  catalog,
  relatedServices = [],
  cartItems = [],
  isSelected = false,
  technicalResponses = {},
  onTechnicalResponsesChange,
  onAddAndQuote,
  onAddAndStay,
  onToggleCartItem,
  isPreview = false,
}: ServiceSheetViewProps) {
  const category = categories.find((c) => c.id === service.categoryId);
  const subcategory = category?.subcategories.find((sub) => sub.id === service.subcategoryId);

  const problemsSolved = (service.problemsSolved ?? []).filter(Boolean);
  const scope = (service.scope ?? []).filter(Boolean);
  const applications = (service.applications ?? []).filter(Boolean);
  const technologies = (service.technologies ?? []).filter(Boolean);
  const deliverables = (service.deliverables ?? []).filter(Boolean);
  const clientRequirements = (service.clientRequirements ?? []).filter(Boolean);
  const exclusions = (service.exclusions ?? []).filter(Boolean);
  const media = (service.media ?? []).filter((m) => m.url?.trim());
  const documentation = (service.documentation ?? []).filter((d) => d.label?.trim() && d.url?.trim());
  const faqs = (service.faqs ?? []).filter((f) => f.question?.trim() && f.answer?.trim());
  const customFields = service.customFields ?? [];

  const relatedProjects = getProjectsForService(service, projects);

  const relatedCatalog = (service.relatedCatalogIds ?? [])
    .map((id) => catalog.find((c) => c.id === id))
    .filter((c): c is CatalogItem => Boolean(c));

  const hasSidebarData =
    Boolean(service.engagementModel?.trim()) ||
    Boolean(service.typicalDuration?.trim()) ||
    service.indicativeRateMXN > 0;

  return (
    <div className="space-y-12">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-8">
          <div>
            <p className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
              <span className="font-['IBM_Plex_Mono'] font-medium text-[#38BDF8] tabular-nums">
                Servicio {service.index}
              </span>
              {category && (
                <>
                  <span className="text-[#334155]" aria-hidden="true">·</span>
                  <span>{category.name}</span>
                </>
              )}
              {subcategory && (
                <>
                  <span className="text-[#334155]" aria-hidden="true">·</span>
                  <span className="text-[#CBD5E1]">{subcategory.name}</span>
                </>
              )}
            </p>
            <h1 className="mt-2 font-['Manrope'] text-[clamp(1.85rem,3.4vw,2.65rem)] font-bold leading-tight tracking-[-0.02em] text-[#F8FAFC]">
              {service.title}
            </h1>
            {service.summary && (
              <p className="mt-5 text-[16px] leading-[1.7] text-[#CBD5E1]">
                {service.summary}
              </p>
            )}
          </div>

          {service.technicalDescription?.trim() && (
            <section className="border-t border-[#1E3249] pt-7">
              <h2 className="font-['Manrope'] text-lg font-semibold text-[#F8FAFC]">
                Descripción técnica
              </h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-[1.75] text-[#CBD5E1]">
                {service.technicalDescription}
              </p>
            </section>
          )}

          {(problemsSolved.length > 0 || scope.length > 0) && (
            <section className="grid grid-cols-1 gap-6 border-t border-[#1E3249] pt-7 sm:grid-cols-2">
              {problemsSolved.length > 0 && (
                <div>
                  <h2 className="font-['Manrope'] text-base font-semibold text-[#F8FAFC]">
                    Problemáticas que resuelve
                  </h2>
                  <ul className="mt-3 space-y-2 text-sm text-[#CBD5E1]">
                    {problemsSolved.map((item, idx) => (
                      <li key={`${service.id}-prob-${idx}`} className="flex items-start gap-2.5">
                        <span className="mt-0.5 text-[#38BDF8]" aria-hidden="true">—</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {scope.length > 0 && (
                <div>
                  <h2 className="font-['Manrope'] text-base font-semibold text-[#F8FAFC]">
                    Alcance del servicio
                  </h2>
                  <ul className="mt-3 space-y-2 text-sm text-[#CBD5E1]">
                    {scope.map((item, idx) => (
                      <li key={`${service.id}-scope-${idx}`} className="flex items-start gap-2.5">
                        <span className="mt-0.5 text-[#38BDF8]" aria-hidden="true">—</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}

          {deliverables.length > 0 && (
            <section className="rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-6 sm:p-8">
              <h2 className="font-['Manrope'] text-lg font-semibold text-[#F8FAFC]">
                Entregables principales
              </h2>
              <ul className="mt-4 divide-y divide-[#1E3249]">
                {deliverables.map((item, idx) => (
                  <li
                    key={`${service.id}-del-${idx}`}
                    className="flex items-start gap-3 py-3 text-sm text-[#CBD5E1]"
                  >
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#38BDF8]" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {(applications.length > 0 || technologies.length > 0) && (
            <section className="grid grid-cols-1 gap-6 border-t border-[#1E3249] pt-7 sm:grid-cols-2">
              {applications.length > 0 && (
                <div>
                  <h2 className="font-['Manrope'] text-base font-semibold text-[#F8FAFC]">
                    Aplicaciones industriales
                  </h2>
                  <ul className="mt-3 space-y-1.5 text-sm text-[#CBD5E1]">
                    {applications.map((item, idx) => (
                      <li key={`${service.id}-app-${idx}`} className="leading-snug">
                        <span className="mr-2 text-[#38BDF8]" aria-hidden="true">·</span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {technologies.length > 0 && (
                <div>
                  <h2 className="font-['Manrope'] text-base font-semibold text-[#F8FAFC]">
                    Tecnologías relacionadas
                  </h2>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {technologies.map((tech, idx) => (
                      <span
                        key={`${service.id}-tech-${idx}`}
                        className="rounded border border-[#1E3249] bg-[#0D1B2A] px-2.5 py-1 font-['IBM_Plex_Mono'] text-xs text-[#CBD5E1]"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {(clientRequirements.length > 0 || exclusions.length > 0) && (
            <section className="grid grid-cols-1 gap-6 border-t border-[#1E3249] pt-7 sm:grid-cols-2">
              {clientRequirements.length > 0 && (
                <div className="rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-5">
                  <h2 className="font-['Manrope'] text-sm font-semibold text-[#F8FAFC]">
                    Requisitos del cliente
                  </h2>
                  <ul className="mt-3 space-y-1.5 text-xs leading-relaxed text-[#CBD5E1]">
                    {clientRequirements.map((req, idx) => (
                      <li key={`${service.id}-req-${idx}`}>— {req}</li>
                    ))}
                  </ul>
                </div>
              )}
              {exclusions.length > 0 && (
                <div className="rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-5">
                  <h2 className="font-['Manrope'] text-sm font-semibold text-[#F8FAFC]">
                    Exclusiones
                  </h2>
                  <ul className="mt-3 space-y-1.5 text-xs leading-relaxed text-[#94A3B8]">
                    {exclusions.map((ex, idx) => (
                      <li key={`${service.id}-ex-${idx}`}>— {ex}</li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}

          {media.length > 0 && (
            <section className="border-t border-[#1E3249] pt-7">
              <h2 className="font-['Manrope'] text-lg font-semibold text-[#F8FAFC]">
                Galería multimedia
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {media.map((m) => (
                  <figure
                    key={m.id}
                    className="overflow-hidden rounded-lg border border-[#1E3249] bg-[#0D1B2A]"
                  >
                    <ResilientImage
                      src={m.url}
                      alt={m.alt || m.caption || service.title}
                      fallbackTitle={m.caption || service.title}
                      className="aspect-[4/3] w-full object-cover"
                    />
                    {m.caption && (
                      <figcaption className="px-4 py-2.5 text-xs text-[#94A3B8]">
                        {m.caption}
                      </figcaption>
                    )}
                  </figure>
                ))}
              </div>
            </section>
          )}

          {documentation.length > 0 && (
            <section className="border-t border-[#1E3249] pt-7">
              <h2 className="font-['Manrope'] text-lg font-semibold text-[#F8FAFC]">
                Documentación
              </h2>
              <ul className="mt-4 divide-y divide-[#1E3249] rounded-lg border border-[#1E3249] bg-[#0D1B2A]">
                {documentation.map((doc) => (
                  <li key={doc.id} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                    <span className="inline-flex items-center gap-2.5 text-[#F1F5F9]">
                      <FileText className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
                      <span>{doc.label}</span>
                      {doc.format && (
                        <span className="font-['IBM_Plex_Mono'] text-[11px] text-[#94A3B8]">
                          {doc.format}
                        </span>
                      )}
                    </span>
                    <a
                      href={doc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#38BDF8] hover:underline"
                    >
                      Abrir
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {customFields.length > 0 && (
            <section className="rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-6 sm:p-8">
              <div className="mb-5">
                <h2 className="font-['Manrope'] text-lg font-semibold text-[#F8FAFC]">
                  Parámetros técnicos para solicitud
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
                  Completa los datos que tengas disponibles. Esta información se adjunta al borrador de tu cotizador y no realiza cálculos ni determina compatibilidad técnica definitiva.
                </p>
              </div>
              <DynamicTechnicalForm
                fields={customFields}
                values={technicalResponses}
                onChange={onTechnicalResponsesChange ?? (() => undefined)}
                idPrefix={`detail-${service.id}`}
              />
            </section>
          )}

          {faqs.length > 0 && (
            <section className="border-t border-[#1E3249] pt-7">
              <h2 className="font-['Manrope'] text-lg font-semibold text-[#F8FAFC]">
                Preguntas frecuentes
              </h2>
              <div className="mt-4 divide-y divide-[#1E3249] rounded-lg border border-[#1E3249] bg-[#0D1B2A]">
                {faqs.map((faq) => (
                  <details key={faq.id} className="group px-5 py-4">
                    <summary className="cursor-pointer list-none font-['Manrope'] text-sm font-semibold text-[#F1F5F9] group-open:text-[#38BDF8]">
                      {faq.question}
                    </summary>
                    <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1]">{faq.answer}</p>
                  </details>
                ))}
              </div>
            </section>
          )}
        </div>

        <div className="lg:col-span-4">
          <aside className="rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-6 lg:sticky lg:top-24">
            <p className="text-xs font-medium text-[#94A3B8]">Ficha de referencia</p>

            {hasSidebarData && (
              <div className="mt-4 space-y-4 border-t border-b border-[#1E3249] py-4 text-sm">
                {service.engagementModel?.trim() && (
                  <div>
                    <p className="text-xs text-[#94A3B8]">Modalidad de contratación</p>
                    <p className="mt-0.5 font-medium text-[#F1F5F9]">{service.engagementModel}</p>
                  </div>
                )}
                {service.typicalDuration?.trim() && (
                  <div>
                    <p className="text-xs text-[#94A3B8]">Tiempo estimado</p>
                    <p className="mt-0.5 font-medium text-[#F1F5F9]">{service.typicalDuration}</p>
                  </div>
                )}
                {service.indicativeRateMXN > 0 && (
                  <div>
                    <p className="text-xs text-[#94A3B8]">Precio indicativo</p>
                    <p className="mt-0.5 font-['IBM_Plex_Mono'] text-base font-semibold text-[#38BDF8] tabular-nums">
                      Desde {formatMXN(service.indicativeRateMXN)} MXN
                    </p>
                    <p className="mt-1 text-[11px] text-[#94A3B8]">
                      Valor referencial; no representa una cotización definitiva.
                    </p>
                  </div>
                )}
              </div>
            )}

            <p className="mt-4 text-xs leading-relaxed text-[#94A3B8]">
              Agrega este servicio al borrador del cotizador para combinarlo con otras especialidades o equipos relacionados.
            </p>

            {!isPreview && onAddAndQuote && (
              <div className="mt-5 flex flex-col gap-3">
                <button
                  type="button"
                  onClick={onAddAndQuote}
                  className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-[#0284C7] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0369A1]"
                >
                  {isSelected ? 'Ver en el cotizador' : 'Agregar y cotizar servicio'}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>

                {!isSelected && onAddAndStay && (
                  <button
                    type="button"
                    onClick={onAddAndStay}
                    className="inline-flex min-h-[40px] w-full cursor-pointer items-center justify-center rounded-md border border-[#2A425E] bg-[#07111C] px-4 py-2 text-xs font-medium text-[#F1F5F9] transition-colors hover:border-[#38BDF8] hover:text-[#38BDF8]"
                  >
                    Agregar y seguir navegando
                  </button>
                )}
              </div>
            )}
          </aside>
        </div>
      </div>

      {relatedProjects.length > 0 && (
        <section className="border-t border-[#1E3249] pt-10">
          <h2 className="font-['Manrope'] text-lg font-semibold text-[#F8FAFC]">
            Proyectos relacionados
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
            {relatedProjects.map((prj) => (
              <Link
                key={prj.id}
                to={`/proyectos/${getProjectSlug(prj)}`}
                className="card-interactive group flex overflow-hidden rounded-lg border border-[#1E3249] bg-[#0D1B2A]"
              >
                <div className="w-32 shrink-0 overflow-hidden bg-[#07111C] sm:w-40">
                  <ResilientImage
                    src={prj.imageUrl}
                    alt={prj.title}
                    fallbackTitle={prj.title}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-center p-4">
                  <p className="text-[11px] text-[#94A3B8]">{prj.category} · {prj.year}</p>
                  <h3 className="mt-1 font-['Manrope'] text-sm font-semibold text-[#F1F5F9] group-hover:text-[#38BDF8]">
                    {prj.title}
                  </h3>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {relatedCatalog.length > 0 && (
        <section className="border-t border-[#1E3249] pt-10">
          <h2 className="font-['Manrope'] text-lg font-semibold text-[#F8FAFC]">
            Productos relacionados
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-3">
            {relatedCatalog.map((item) => {
              const inCart = cartItems.some((c) => c.catalogId === item.id);
              return (
                <div
                  key={item.id}
                  className="flex flex-col overflow-hidden rounded-lg border border-[#1E3249] bg-[#0D1B2A]"
                >
                  <Link to={`/catalogo/${getCatalogSlug(item)}`} className="block overflow-hidden bg-[#07111C]">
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

      {relatedServices.length > 0 && !isPreview && (
        <section className="border-t border-[#1E3249] pt-10">
          <h2 className="font-['Manrope'] text-lg font-semibold text-[#F8FAFC]">
            Servicios relacionados
          </h2>
          <div className="mt-5 divide-y divide-[#1E3249] border-t border-b border-[#1E3249]">
            {relatedServices.map((item) => (
              <Link
                key={item.id}
                to={`/servicios/${getServiceSlug(item)}`}
                className="flex flex-col justify-between gap-2 py-4 transition-colors hover:bg-[#0D1B2A]/80 sm:flex-row sm:items-center sm:px-3"
              >
                <div>
                  <p className="font-['Manrope'] text-sm font-semibold text-[#F1F5F9]">
                    <span className="mr-2 font-['IBM_Plex_Mono'] text-xs text-[#38BDF8]">
                      {item.index}.
                    </span>
                    {item.title}
                  </p>
                  <p className="mt-0.5 line-clamp-1 text-xs text-[#94A3B8]">{item.summary}</p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[#38BDF8]">
                  Ver ficha
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
