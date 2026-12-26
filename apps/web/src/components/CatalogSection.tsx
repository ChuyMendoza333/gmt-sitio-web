import { useMemo, useState, type ReactNode } from 'react';
import { ArrowRight, Check, Plus, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PRODUCT_MODALITY_LABELS } from '@gmt/content';
import {
  filterAndSortCatalog,
  formatMXN,
  getCatalogSlug,
  getProductModality,
  resolveCatalogCategoryName,
  resolveCatalogFamilyName,
  type CatalogCategoryNode,
  type CatalogFamilyItem,
  type CatalogItem,
  type CatalogSortOption,
  type ProductModality,
  type QuoteCartItem,
} from '@gmt/core';
import { ResilientImage, Reveal } from '@gmt/ui';

interface CatalogSectionProps {
  items: CatalogItem[];
  catalogCategories?: CatalogCategoryNode[];
  catalogFamilies?: CatalogFamilyItem[];
  cartItems: QuoteCartItem[];
  onToggleCartItem: (item: CatalogItem) => void;
  maxItems?: number;
  showControls?: boolean;
  selectedCategory?: string;
  onSelectCategory?: (category: string) => void;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  headerSlot?: ReactNode;
  footerLink?: { to: string; label: string };
  headingLevel?: 'h1' | 'h2';
}

const ALL_FILTER = 'Todo';

export function CatalogSection({
  items,
  catalogCategories = [],
  catalogFamilies = [],
  cartItems,
  onToggleCartItem,
  maxItems,
  showControls = true,
  selectedCategory: controlledCategory,
  onSelectCategory,
  searchQuery: controlledSearch,
  onSearchChange,
  headerSlot,
  footerLink,
  headingLevel = 'h2',
}: CatalogSectionProps) {
  const [internalCategory, setInternalCategory] = useState<string>(ALL_FILTER);
  const [internalSearch, setInternalSearch] = useState('');
  const [selectedFamily, setSelectedFamily] = useState<string>('Todas');
  const [selectedModality, setSelectedModality] = useState<ProductModality | 'all'>('all');
  const [sortBy, setSortBy] = useState<CatalogSortOption>('order');

  const selectedCategory = controlledCategory ?? internalCategory;
  const setCategory = onSelectCategory ?? setInternalCategory;
  const searchQuery = controlledSearch ?? internalSearch;
  const setSearchQuery = onSearchChange ?? setInternalSearch;
  const Heading = headingLevel;

  const categories = useMemo(() => {
    const present = Array.from(
      new Set(
        items
          .map((item) => ({
            id: item.categoryId || resolveCatalogCategoryName(item, catalogCategories),
            label: resolveCatalogCategoryName(item, catalogCategories),
          }))
          .map((entry) => JSON.stringify(entry))
      )
    ).map((str) => JSON.parse(str) as { id: string; label: string });
    return [{ id: ALL_FILTER, label: ALL_FILTER }, ...present];
  }, [items, catalogCategories]);

  const filtered = useMemo(() => {
    const result = filterAndSortCatalog(
      items,
      {
        query: searchQuery,
        categoryId: selectedCategory,
        familyId: selectedFamily,
        modality: selectedModality,
        sort: sortBy,
      },
      catalogCategories,
      catalogFamilies
    );
    return typeof maxItems === 'number' ? result.slice(0, maxItems) : result;
  }, [
    items,
    searchQuery,
    selectedCategory,
    selectedFamily,
    selectedModality,
    sortBy,
    catalogCategories,
    catalogFamilies,
    maxItems,
  ]);

  const isInCart = (id: string) =>
    cartItems.some((c) => c.catalogId === id && !c.variantId && !c.configurationValues);

  return (
    <section id="catalogo" className="border-t border-[#1E3249] bg-[#0A1624] py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
        {headerSlot}
        <Reveal className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <Heading className="font-['Manrope'] text-[clamp(1.65rem,3vw,2.35rem)] font-bold tracking-[-0.02em] text-[#F8FAFC]">
              Catálogo de equipos y módulos
            </Heading>
            <p className="mt-3 text-[15px] leading-relaxed text-[#CBD5E1]">
              Selecciona equipos base, tableros o paquetes de ingeniería y agrégalos directamente al cotizador para recibir una propuesta ajustada a tus dimensiones.
            </p>
          </div>

          {showControls ? (
            <div className="relative w-full lg:w-72">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por equipo o SKU"
                aria-label="Buscar en catálogo"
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

        {showControls && (
          <div className="mt-8 space-y-4">
            <div
              className="flex w-fit max-w-full flex-wrap items-center gap-1 rounded-lg border border-[#1E3249] bg-[#07111C] p-1"
              role="tablist"
              aria-label="Categorías del catálogo"
            >
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === cat.id}
                  onClick={() => setCategory(cat.id)}
                  className={`cursor-pointer whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-all duration-200 ${
                    selectedCategory === cat.id
                      ? 'bg-[#0284C7] text-white'
                      : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              <select
                aria-label="Filtrar por modalidad"
                value={selectedModality}
                onChange={(e) => setSelectedModality(e.target.value as ProductModality | 'all')}
                className="rounded-md border border-[#1E3249] bg-[#07111C] px-3 py-1.5 text-[#CBD5E1] focus:border-[#38BDF8]"
              >
                <option value="all">Todas las modalidades</option>
                <option value="standard">Estándar</option>
                <option value="variant">Con variantes</option>
                <option value="configurable">Configurable</option>
                <option value="custom">Bajo pedido</option>
              </select>

              {catalogFamilies.length > 0 && (
                <select
                  aria-label="Filtrar por familia"
                  value={selectedFamily}
                  onChange={(e) => setSelectedFamily(e.target.value)}
                  className="rounded-md border border-[#1E3249] bg-[#07111C] px-3 py-1.5 text-[#CBD5E1] focus:border-[#38BDF8]"
                >
                  <option value="Todas">Todas las familias</option>
                  {catalogFamilies.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              )}

              <select
                aria-label="Ordenar catálogo"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as CatalogSortOption)}
                className="rounded-md border border-[#1E3249] bg-[#07111C] px-3 py-1.5 text-[#CBD5E1] focus:border-[#38BDF8]"
              >
                <option value="order">Orden recomendado</option>
                <option value="name">Nombre (A–Z)</option>
                <option value="price_asc">Precio menor a mayor</option>
                <option value="price_desc">Precio mayor a menor</option>
              </select>

              <span className="ml-auto text-[#94A3B8]">
                {filtered.length} producto{filtered.length === 1 ? '' : 's'}
              </span>
            </div>
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="mt-10 rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-12 text-center">
            <p className="text-sm text-[#94A3B8]">
              No se encontraron equipos que coincidan con tu búsqueda.
            </p>
            <button
              type="button"
              onClick={() => {
                setCategory(ALL_FILTER);
                setSelectedFamily('Todas');
                setSelectedModality('all');
                setSortBy('order');
                setSearchQuery('');
              }}
              className="mt-4 cursor-pointer text-xs font-semibold text-[#38BDF8] hover:underline"
            >
              Limpiar filtros
            </button>
          </div>
        ) : (
          <div className={`mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 ${filtered.length >= 3 ? 'lg:grid-cols-3' : ''}`}>
            {filtered.map((item, idx) => {
              const added = isInCart(item.id);
              const detailPath = `/catalogo/${getCatalogSlug(item)}`;
              const modality = getProductModality(item);
              const catLabel = resolveCatalogCategoryName(item, catalogCategories);
              const famLabel = resolveCatalogFamilyName(item, catalogFamilies);
              const requiresDetailAction =
                modality === 'configurable' ||
                modality === 'variant' ||
                Boolean(item.configuration) ||
                (item.variants?.length ?? 0) > 0;

              return (
                <Reveal key={item.id} delayMs={idx * 55}>
                  <article className="card-interactive group flex h-full flex-col overflow-hidden rounded-lg border border-[#1E3249] bg-[#0D1B2A]">
                    <Link to={detailPath} className="block overflow-hidden bg-[#07111C]">
                      <ResilientImage
                        src={item.imageUrl}
                        alt={item.name}
                        fallbackTitle={item.name}
                        className="aspect-[4/3] w-full object-contain transition-transform duration-500 ease-out group-hover:scale-[1.025]"
                      />
                    </Link>

                    <div className="flex flex-1 flex-col p-5">
                      <p className="flex items-center justify-between text-xs text-[#94A3B8]">
                        <span className="font-['IBM_Plex_Mono'] font-medium text-[#38BDF8]">
                          {item.sku}
                        </span>
                        <span>{PRODUCT_MODALITY_LABELS[modality]}</span>
                      </p>

                      <h3 className="mt-2 font-['Manrope'] text-[17px] font-semibold leading-snug text-[#F1F5F9]">
                        <Link to={detailPath} className="transition-colors hover:text-[#38BDF8]">
                          {item.name}
                        </Link>
                      </h3>

                      <p className="mt-1 text-xs text-[#94A3B8]">
                        {catLabel}
                        {famLabel ? ` · ${famLabel}` : ''}
                      </p>

                      <p className="mt-3 text-sm leading-relaxed text-[#CBD5E1]">
                        {item.description}
                      </p>

                      <ul className="mt-4 flex-1 space-y-1 border-t border-[#1E3249] pt-3 text-xs text-[#CBD5E1]">
                        {item.specs.slice(0, 3).map((spec, sIdx) => (
                          <li key={`${item.id}-s-${sIdx}`} className="leading-snug">
                            <span className="mr-1.5 text-[#38BDF8]/70" aria-hidden="true">
                              ·
                            </span>
                            {spec}
                          </li>
                        ))}
                      </ul>

                      <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#1E3249] pt-4">
                        <div>
                          <p className="text-[11px] text-[#94A3B8]">Referencia</p>
                          <p className="font-['IBM_Plex_Mono'] text-sm font-medium text-[#F1F5F9] tabular-nums">
                            {item.basePriceMXN !== null
                              ? `${formatMXN(item.basePriceMXN)}`
                              : 'Solicitar cotización'}
                          </p>
                        </div>

                        {requiresDetailAction ? (
                          <Link
                            to={detailPath}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#2A425E] bg-[#112236] px-3 py-1.5 text-xs font-semibold text-[#F1F5F9] transition-all duration-200 hover:border-[#38BDF8] hover:bg-[#0284C7] hover:text-white whitespace-nowrap shrink-0"
                          >
                            {modality === 'configurable' || item.configuration
                              ? 'Configurar'
                              : 'Ver variantes'}
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        ) : (
                          <button
                            type="button"
                            disabled={!item.available}
                            onClick={() => onToggleCartItem(item)}
                            className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-all duration-200 whitespace-nowrap shrink-0 disabled:cursor-not-allowed disabled:opacity-50 ${
                              added
                                ? 'bg-[#0284C7] text-white hover:bg-[#0369A1]'
                                : 'border border-[#2A425E] bg-[#112236] text-[#F1F5F9] hover:border-[#38BDF8] hover:bg-[#0284C7] hover:text-white'
                            }`}
                          >
                            {added ? (
                              <>
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                En cotizador
                              </>
                            ) : (
                              <>
                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                {item.available ? 'Agregar' : 'Agotado'}
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                </Reveal>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
