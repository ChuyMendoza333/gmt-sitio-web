import { useMemo, useState, type ReactNode } from 'react';
import { ArrowRight, ArrowUpRight, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  formatMXN,
  getServiceSlug,
  type ServiceCategoryItem,
  type ServiceItem,
} from '@gmt/core';
import { Reveal } from '@gmt/ui';

interface ServicesSectionProps {
  services: ServiceItem[];
  categories?: ServiceCategoryItem[];
  selectedServiceIds: string[];
  onQuoteService: (serviceId: string) => void;
  maxItems?: number;
  showFilters?: boolean;
  selectedCategoryId?: string;
  onSelectCategoryId?: (categoryId: string) => void;
  selectedSubcategoryId?: string;
  onSelectSubcategoryId?: (subcategoryId: string) => void;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  headerSlot?: ReactNode;
  footerLink?: { to: string; label: string };
  headingLevel?: 'h1' | 'h2';
}

const ALL_FILTER = 'Todas';

export function ServicesSection({
  services,
  categories = [],
  selectedServiceIds,
  onQuoteService,
  maxItems,
  showFilters = false,
  selectedCategoryId: controlledCategory,
  onSelectCategoryId,
  selectedSubcategoryId: controlledSubcategory,
  onSelectSubcategoryId,
  searchQuery: controlledSearch,
  onSearchChange,
  headerSlot,
  footerLink,
  headingLevel = 'h2',
}: ServicesSectionProps) {
  const [internalCategory, setInternalCategory] = useState<string>(ALL_FILTER);
  const [internalSubcategory, setInternalSubcategory] = useState<string>(ALL_FILTER);
  const [internalSearch, setInternalSearch] = useState<string>('');

  const selectedCategoryId = controlledCategory ?? internalCategory;
  const setCategoryId = onSelectCategoryId ?? setInternalCategory;
  const selectedSubcategoryId = controlledSubcategory ?? internalSubcategory;
  const setSubcategoryId = onSelectSubcategoryId ?? setInternalSubcategory;
  const searchQuery = controlledSearch ?? internalSearch;
  const setSearchQuery = onSearchChange ?? setInternalSearch;

  const Heading = headingLevel;

  const categoryMap = useMemo(() => {
    const map = new Map<string, ServiceCategoryItem>();
    for (const cat of categories) map.set(cat.id, cat);
    return map;
  }, [categories]);

  const activeCategory = useMemo(
    () => (selectedCategoryId !== ALL_FILTER ? categoryMap.get(selectedCategoryId) : undefined),
    [selectedCategoryId, categoryMap]
  );

  const orderedCategories = useMemo(
    () => [...categories].sort((a, b) => a.order - b.order),
    [categories]
  );

  const countByCategory = useMemo(() => {
    const counts = new Map<string, number>();
    for (const srv of services) {
      if (srv.categoryId) {
        counts.set(srv.categoryId, (counts.get(srv.categoryId) ?? 0) + 1);
      }
    }
    return counts;
  }, [services]);

  const featuredServices = useMemo(
    () => services.filter((s) => s.featured),
    [services]
  );

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = services.filter((srv) => {
      const matchCategory =
        !showFilters || selectedCategoryId === ALL_FILTER || srv.categoryId === selectedCategoryId;
      const matchSubcategory =
        !showFilters ||
        selectedSubcategoryId === ALL_FILTER ||
        srv.subcategoryId === selectedSubcategoryId;
      const catName = srv.categoryId ? categoryMap.get(srv.categoryId)?.name ?? '' : '';
      const subName =
        srv.categoryId && srv.subcategoryId
          ? categoryMap
              .get(srv.categoryId)
              ?.subcategories.find((s) => s.id === srv.subcategoryId)?.name ?? ''
          : '';
      const matchSearch =
        !showFilters ||
        !q ||
        srv.title.toLowerCase().includes(q) ||
        srv.summary.toLowerCase().includes(q) ||
        (srv.technicalDescription ?? '').toLowerCase().includes(q) ||
        (srv.technologies ?? []).some((t) => t.toLowerCase().includes(q)) ||
        (srv.applications ?? []).some((a) => a.toLowerCase().includes(q)) ||
        catName.toLowerCase().includes(q) ||
        subName.toLowerCase().includes(q);
      return matchCategory && matchSubcategory && matchSearch;
    });
    return typeof maxItems === 'number' ? list.slice(0, maxItems) : list;
  }, [
    services,
    showFilters,
    selectedCategoryId,
    selectedSubcategoryId,
    searchQuery,
    categoryMap,
    maxItems,
  ]);

  const showFeaturedStrip =
    showFilters &&
    featuredServices.length > 0 &&
    selectedCategoryId === ALL_FILTER &&
    !searchQuery.trim();

  return (
    <section id="servicios" className="border-t border-[#1E3249] bg-[#0A1624] py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
        {headerSlot}
        <Reveal className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <Heading className="font-['Manrope'] text-[clamp(1.65rem,3vw,2.35rem)] font-bold tracking-[-0.02em] text-[#F8FAFC]">
              Servicios de ingeniería
            </Heading>
            <p className="mt-3 text-[15px] leading-relaxed text-[#CBD5E1]">
              Acompañamos cada proyecto desde el levantamiento técnico y diseño en SolidWorks hasta el armado eléctrico, firmware embebido, programación PLC y puesta en marcha.
            </p>
          </div>

          {showFilters ? (
            <div className="relative w-full lg:w-72">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar servicio o especialidad"
                aria-label="Buscar servicios de ingeniería"
                className="h-10 w-full rounded-md border border-[#1E3249] bg-[#07111C] pl-9 pr-3 text-sm text-[#F1F5F9] placeholder:text-[#64748B] transition-colors focus:border-[#38BDF8]"
              />
            </div>
          ) : footerLink ? (
            <Link
              to={footerLink.to}
              className="group inline-flex items-center gap-1.5 text-sm font-semibold text-[#38BDF8] transition-colors hover:text-[#7DD3FC] whitespace-nowrap shrink-0"
            >
              {footerLink.label}
              <ArrowRight
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          ) : null}
        </Reveal>

        {showFilters && orderedCategories.length > 0 && (
          <div className="mt-8 space-y-3">
            <div
              className="flex flex-wrap items-center gap-1 rounded-lg border border-[#1E3249] bg-[#07111C] p-1"
              role="tablist"
              aria-label="Filtrar servicios por categoría"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedCategoryId === ALL_FILTER}
                onClick={() => {
                  setCategoryId(ALL_FILTER);
                  setSubcategoryId(ALL_FILTER);
                }}
                className={`cursor-pointer whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-all duration-200 ${
                  selectedCategoryId === ALL_FILTER
                    ? 'bg-[#0284C7] text-white'
                    : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                Todas ({services.length})
              </button>
              {orderedCategories.map((cat) => {
                const count = countByCategory.get(cat.id) ?? 0;
                const active = selectedCategoryId === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setCategoryId(cat.id);
                      setSubcategoryId(ALL_FILTER);
                    }}
                    className={`cursor-pointer whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-all duration-200 ${
                      active
                        ? 'bg-[#0284C7] text-white'
                        : count > 0
                          ? 'text-[#CBD5E1] hover:text-[#F1F5F9]'
                          : 'text-[#64748B] hover:text-[#94A3B8]'
                    }`}
                  >
                    {cat.name}
                    {count > 0 && (
                      <span className="ml-1.5 font-['IBM_Plex_Mono'] text-[11px] opacity-80">
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {activeCategory && activeCategory.subcategories.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 border-l-2 border-[#1E3249] pl-3">
                <span className="text-[11px] font-medium text-[#94A3B8]">Especialidad:</span>
                <button
                  type="button"
                  onClick={() => setSubcategoryId(ALL_FILTER)}
                  className={`cursor-pointer rounded border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    selectedSubcategoryId === ALL_FILTER
                      ? 'border-[#38BDF8] bg-[#0284C7]/20 text-[#F8FAFC]'
                      : 'border-[#1E3249] bg-[#0D1B2A] text-[#94A3B8] hover:text-[#F1F5F9]'
                  }`}
                >
                  Todas
                </button>
                {activeCategory.subcategories.map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setSubcategoryId(sub.id)}
                    className={`cursor-pointer rounded border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      selectedSubcategoryId === sub.id
                        ? 'border-[#38BDF8] bg-[#0284C7]/20 text-[#F8FAFC]'
                        : 'border-[#1E3249] bg-[#0D1B2A] text-[#94A3B8] hover:text-[#F1F5F9]'
                    }`}
                  >
                    {sub.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {showFeaturedStrip && (
          <div className="mt-10 rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-5 sm:p-6">
            <p className="text-xs font-medium text-[#38BDF8]">Servicios destacados</p>
            <div className="mt-3 divide-y divide-[#1E3249]">
              {featuredServices.map((srv) => (
                <div
                  key={`feat-${srv.id}`}
                  className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center"
                >
                  <Link
                    to={`/servicios/${getServiceSlug(srv)}`}
                    className="font-['Manrope'] text-sm font-semibold text-[#F1F5F9] hover:text-[#38BDF8]"
                  >
                    <span className="mr-2 font-['IBM_Plex_Mono'] text-xs text-[#38BDF8]">
                      {srv.index}.
                    </span>
                    {srv.title}
                  </Link>
                  <Link
                    to={`/servicios/${getServiceSlug(srv)}`}
                    className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[#38BDF8]"
                  >
                    Consultar ficha
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              ))}
            </div>
          </div>
        )}

        {filteredServices.length === 0 ? (
          <div className="mt-10 rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-12 text-center">
            <p className="text-sm text-[#94A3B8]">
              No hay servicios publicados que coincidan con los filtros seleccionados.
            </p>
            {showFilters && (
              <button
                type="button"
                onClick={() => {
                  setCategoryId(ALL_FILTER);
                  setSubcategoryId(ALL_FILTER);
                  setSearchQuery('');
                }}
                className="mt-4 cursor-pointer text-xs font-semibold text-[#38BDF8] hover:underline"
              >
                Limpiar filtros
              </button>
            )}
          </div>
        ) : (
          <div className="mt-12 divide-y divide-[#1E3249] border-t border-b border-[#1E3249]">
            {filteredServices.map((service, idx) => {
              const isSelected = selectedServiceIds.includes(service.id);
              const detailPath = `/servicios/${getServiceSlug(service)}`;
              const cat = service.categoryId ? categoryMap.get(service.categoryId) : undefined;
              const sub =
                cat && service.subcategoryId
                  ? cat.subcategories.find((s) => s.id === service.subcategoryId)
                  : undefined;

              return (
                <Reveal key={service.id} delayMs={idx * 45}>
                  <div className="grid grid-cols-1 gap-6 py-8 transition-colors duration-200 hover:bg-[#0D1B2A]/80 md:grid-cols-12 md:gap-8 md:px-4">
                    <div className="md:col-span-5">
                      {(cat || sub) && showFilters && (
                        <p className="mb-1.5 text-[11px] font-medium text-[#94A3B8]">
                          {cat?.name}
                          {sub ? ` · ${sub.name}` : ''}
                        </p>
                      )}
                      <h3 className="font-['Manrope'] text-lg font-semibold leading-snug text-[#F1F5F9] sm:text-xl">
                        <Link
                          to={detailPath}
                          className="transition-colors hover:text-[#38BDF8]"
                        >
                          <span className="mr-2 font-['IBM_Plex_Mono'] text-sm font-medium text-[#38BDF8] tabular-nums">
                            {service.index}.
                          </span>
                          {service.title}
                        </Link>
                      </h3>
                      <p className="mt-2.5 text-[15px] leading-relaxed text-[#CBD5E1]">
                        {service.summary}
                      </p>
                      <Link
                        to={detailPath}
                        className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[#38BDF8] transition-colors hover:text-[#7DD3FC]"
                      >
                        Ver detalle técnico
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>

                    <div className="md:col-span-4">
                      <p className="text-xs font-medium text-[#94A3B8]">Entregables principales</p>
                      <ul className="mt-2 space-y-1.5 text-sm text-[#CBD5E1]">
                        {service.deliverables.map((item, dIdx) => (
                          <li key={`${service.id}-del-${dIdx}`} className="leading-snug">
                            <span className="mr-2 text-[#38BDF8]/70" aria-hidden="true">
                              —
                            </span>
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="flex flex-col justify-between gap-4 md:col-span-3 md:items-end md:text-right">
                      <div>
                        {service.typicalDuration && (
                          <>
                            <p className="text-xs text-[#94A3B8]">Tiempo estimado</p>
                            <p className="mt-0.5 text-sm font-medium text-[#F1F5F9]">
                              {service.typicalDuration}
                            </p>
                          </>
                        )}
                        {service.indicativeRateMXN > 0 && (
                          <p className="mt-2 font-['IBM_Plex_Mono'] text-xs text-[#94A3B8] tabular-nums">
                            Desde {formatMXN(service.indicativeRateMXN)} MXN
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onQuoteService(service.id)}
                        className={`group inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition-all duration-200 whitespace-nowrap shrink-0 ${
                          isSelected
                            ? 'bg-[#0284C7] text-white hover:bg-[#0369A1]'
                            : 'border border-[#2A425E] bg-[#0D1B2A] text-[#F1F5F9] hover:border-[#38BDF8] hover:text-[#38BDF8]'
                        }`}
                      >
                        {isSelected ? 'Agregado al cotizador' : 'Cotizar servicio'}
                        <ArrowUpRight
                          className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
