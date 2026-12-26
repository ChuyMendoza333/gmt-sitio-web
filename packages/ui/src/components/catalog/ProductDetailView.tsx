import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  FileText,
  HelpCircle,
  Minus,
  Plus,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  PRODUCT_COMMERCIAL_STATUS_LABELS,
  PRODUCT_MODALITY_LABELS,
  TAX_INCLUSION_LABELS,
} from '@gmt/content';
import {
  formatMXN,
  getCatalogSlug,
  getEffectiveVariantView,
  getProductModality,
  getProjectsForCatalogItem,
  getProjectSlug,
  getRelatedCatalogItems,
  getServiceSlug,
  resolveCatalogCategoryName,
  resolveCatalogFamilyName,
  resolveProjectCategoryName,
  type CatalogCategoryNode,
  type CatalogFamilyItem,
  type CatalogItem,
  type ProductConfigurationValues,
  type ProductVariant,
  type ProjectCategoryItem,
  type ProjectItem,
  type QuoteCartItem,
  type ServiceItem,
} from '@gmt/core';
import { ProjectMediaGallery } from '../projects/ProjectMediaGallery';
import { ProjectSpecsView } from '../projects/ProjectSpecsView';
import { ResilientImage } from '../ResilientImage';
import { Reveal } from '../Reveal';
import { ProductConfiguratorView } from './ProductConfiguratorView';
import { ProductVariantSelector } from './ProductVariantSelector';

export interface ProductDetailViewProps {
  item: CatalogItem;
  catalog: CatalogItem[];
  catalogCategories: CatalogCategoryNode[];
  catalogFamilies: CatalogFamilyItem[];
  services: ServiceItem[];
  projects: ProjectItem[];
  projectCategories: ProjectCategoryItem[];
  cartItems: QuoteCartItem[];
  onToggleCartItem?: (item: CatalogItem) => void;
  onUpdateCartQuantity?: (catalogId: string, delta: number) => void;
  onAddVariantToQuote?: (item: CatalogItem, variant: ProductVariant) => void;
  onAddConfiguredToQuote?: (
    item: CatalogItem,
    variant: ProductVariant | null,
    payload: {
      quantity: number;
      values: ProductConfigurationValues;
      selectedAccessoryIds: string[];
      selectedServiceIds: string[];
      estimatedUnitPrice: number | null;
      requiresEngineeringReview: boolean;
    }
  ) => void;
  previewMode?: boolean;
}

function renderListSection(title: string, items?: string[]) {
  const clean = (items ?? []).filter((x) => x.trim().length > 0);
  if (clean.length === 0) return null;
  return (
    <div className="rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-6">
      <h2 className="font-['Manrope'] text-base font-semibold text-[#F8FAFC]">{title}</h2>
      <ul className="mt-3 space-y-2 text-sm text-[#CBD5E1]">
        {clean.map((entry, idx) => (
          <li key={`${title}-${idx}`} className="flex items-start gap-2.5">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#38BDF8]" aria-hidden="true" />
            <span>{entry}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ProductDetailView({
  item,
  catalog,
  catalogCategories,
  catalogFamilies,
  services,
  projects,
  projectCategories,
  cartItems,
  onToggleCartItem,
  onUpdateCartQuantity,
  onAddVariantToQuote,
  onAddConfiguredToQuote,
  previewMode = false,
}: ProductDetailViewProps) {
  const modality = getProductModality(item);
  const hasVariants = (item.variants?.length ?? 0) > 0;
  const [selectedVariantId, setSelectedVariantId] = useState<string | undefined>(
    hasVariants ? item.variants![0].id : undefined
  );

  const selectedVariant = hasVariants
    ? (item.variants!.find((v) => v.id === selectedVariantId) ?? item.variants![0])
    : null;
  const effectiveVariant = selectedVariant
    ? getEffectiveVariantView(item, selectedVariant)
    : null;

  const displaySku = effectiveVariant?.sku ?? item.sku;
  const displayPrice = effectiveVariant ? effectiveVariant.priceMXN : item.basePriceMXN;
  const displayAvailable = effectiveVariant ? effectiveVariant.available : item.available;
  const displayLeadTime = effectiveVariant ? effectiveVariant.leadTimeWeeks : item.leadTimeWeeks;
  const displaySpecGroups = effectiveVariant?.specGroups ?? item.specGroups ?? [];
  const displayMedia = effectiveVariant?.media ?? item.media ?? [];
  const displayCommercialStatus =
    effectiveVariant?.commercialStatus ??
    item.commercialStatus ??
    (displayAvailable ? 'available' : 'temporary_unavailable');

  const currency = item.currency ?? 'MXN';
  const categoryName = resolveCatalogCategoryName(item, catalogCategories);
  const familyName = resolveCatalogFamilyName(item, catalogFamilies);

  const activePromo =
    !selectedVariant &&
    item.promoPriceMXN !== undefined &&
    item.promoPriceMXN !== null &&
    (!item.promoValidUntil || item.promoValidUntil >= new Date().toISOString().slice(0, 10));

  const cartEntry = !selectedVariant
    ? cartItems.find((c) => c.catalogId === item.id && !c.variantId && !c.configurationValues)
    : cartItems.find((c) => c.catalogId === item.id && c.variantId === selectedVariant.id && !c.configurationValues);

  const applicationProjects = getProjectsForCatalogItem(item, projects);
  const relatedServices = (item.relatedServiceIds ?? [])
    .map((id) => services.find((s) => s.id === id))
    .filter((s): s is ServiceItem => Boolean(s));
  const compatibleProducts = getRelatedCatalogItems(item, catalog, item.compatibleCatalogIds);
  const accessoryProducts = getRelatedCatalogItems(item, catalog, item.accessoryCatalogIds);
  const fallbackRelated =
    compatibleProducts.length === 0
      ? catalog.filter((c) => c.id !== item.id && (!c.publicationStatus || c.publicationStatus === 'published')).slice(0, 3)
      : [];

  return (
    <div className="space-y-12">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <Reveal className="space-y-8 lg:col-span-7">
          <div className="overflow-hidden rounded-lg border border-[#1E3249] bg-[#07111C]">
            <ResilientImage
              src={item.imageUrl}
              alt={item.name}
              fallbackTitle={item.name}
              loading="eager"
              className="aspect-[4/3] w-full object-contain"
            />
          </div>

          {item.technicalDescription && (
            <div className="rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-6 sm:p-8">
              <h2 className="font-['Manrope'] text-lg font-semibold text-[#F8FAFC]">
                Descripción técnica
              </h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#CBD5E1]">
                {item.technicalDescription}
              </p>
            </div>
          )}

          {(displaySpecGroups.length > 0 || item.specs.length > 0) && (
            <ProjectSpecsView
              projectId={item.id}
              specGroups={displaySpecGroups}
              legacySpecs={item.specs}
            />
          )}

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {renderListSection('Aplicaciones industriales', item.applications)}
            {renderListSection('Características', item.features)}
            {renderListSection('Funciones', item.functions)}
            {renderListSection('Beneficios', item.benefits)}
            {renderListSection('Condiciones de operación', item.operatingConditions)}
            {renderListSection('Requisitos de instalación', item.installationRequirements)}
            {renderListSection('Alcance del suministro', item.supplyScope)}
            {renderListSection('Elementos incluidos', item.includedItems)}
            {renderListSection('Elementos no incluidos', item.excludedItems)}
          </div>

          {(item.warnings?.length ?? 0) > 0 && (
            <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-6">
              <h2 className="flex items-center gap-2 font-['Manrope'] text-base font-semibold text-amber-200">
                <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                Advertencias técnicas
              </h2>
              <ul className="mt-3 space-y-1.5 text-sm text-amber-100/90">
                {item.warnings!.map((w, idx) => (
                  <li key={`warn-${idx}`}>· {w}</li>
                ))}
              </ul>
            </div>
          )}

          {displayMedia.length > 0 && (
            <ProjectMediaGallery media={displayMedia} projectTitle={item.name} />
          )}

          {(item.documentation?.length ?? 0) > 0 && (
            <div className="rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-6">
              <h2 className="flex items-center gap-2 font-['Manrope'] text-base font-semibold text-[#F8FAFC]">
                <FileText className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
                Documentación técnica
              </h2>
              <ul className="mt-4 divide-y divide-[#1E3249]">
                {item.documentation!.map((doc) => (
                  <li key={doc.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                    <div>
                      <p className="font-medium text-[#F1F5F9]">{doc.label}</p>
                      {doc.description && (
                        <p className="text-xs text-[#94A3B8]">{doc.description}</p>
                      )}
                    </div>
                    <a
                      href={doc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 rounded-md border border-[#2A425E] px-3 py-1.5 text-xs font-medium text-[#38BDF8] hover:border-[#38BDF8]"
                    >
                      Abrir {doc.format ? `(${doc.format})` : ''}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {(item.faqs?.length ?? 0) > 0 && (
            <div className="rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-6">
              <h2 className="flex items-center gap-2 font-['Manrope'] text-base font-semibold text-[#F8FAFC]">
                <HelpCircle className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
                Preguntas frecuentes
              </h2>
              <dl className="mt-4 divide-y divide-[#1E3249]">
                {item.faqs!.map((faq) => (
                  <div key={faq.id} className="py-3">
                    <dt className="text-sm font-semibold text-[#F1F5F9]">{faq.question}</dt>
                    <dd className="mt-1 text-sm leading-relaxed text-[#CBD5E1]">{faq.answer}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {!previewMode && (
            <div>
              <Link
                to="/catalogo"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#94A3B8] transition-colors hover:text-[#38BDF8]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Volver al catálogo
              </Link>
            </div>
          )}
        </Reveal>

        <Reveal delayMs={80} className="lg:col-span-5">
          <aside className="rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-6 sm:p-8 lg:sticky lg:top-24">
            <p className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-['IBM_Plex_Mono'] font-semibold text-[#38BDF8]">
                {displaySku}
              </span>
              <span className="text-[#CBD5E1]">
                {item.availabilityLabel || PRODUCT_COMMERCIAL_STATUS_LABELS[displayCommercialStatus]}
              </span>
            </p>

            <h1 className="mt-3 font-['Manrope'] text-2xl font-bold leading-snug tracking-[-0.02em] text-[#F8FAFC]">
              {item.name}
            </h1>
            {item.technicalName && (
              <p className="mt-1 font-['IBM_Plex_Mono'] text-xs text-[#94A3B8]">
                {item.technicalName}
              </p>
            )}
            <p className="mt-2 text-xs text-[#94A3B8]">
              {categoryName}
              {familyName ? ` · ${familyName}` : ''}
              {' · '}
              <span className="text-[#38BDF8]">{PRODUCT_MODALITY_LABELS[modality]}</span>
            </p>

            <p className="mt-4 text-sm leading-relaxed text-[#CBD5E1]">{item.description}</p>

            <div className="mt-6 grid grid-cols-2 gap-4 border-t border-b border-[#1E3249] py-4 text-sm">
              <div>
                <p className="text-xs text-[#94A3B8]">Referencia</p>
                {activePromo && item.promoPriceMXN != null ? (
                  <div>
                    <p className="font-['IBM_Plex_Mono'] text-base font-semibold text-[#38BDF8] tabular-nums">
                      {formatMXN(item.promoPriceMXN)} {currency}
                    </p>
                    {item.basePriceMXN !== null && (
                      <p className="font-['IBM_Plex_Mono'] text-xs text-[#64748B] line-through tabular-nums">
                        {formatMXN(item.basePriceMXN)} {currency}
                      </p>
                    )}
                    {item.promoValidUntil && (
                      <p className="text-[11px] text-[#94A3B8]">Vigente hasta {item.promoValidUntil}</p>
                    )}
                  </div>
                ) : (
                  <p className="mt-0.5 font-['IBM_Plex_Mono'] text-base font-semibold text-[#F8FAFC] tabular-nums">
                    {displayPrice !== null
                      ? `${formatMXN(displayPrice)} ${currency}`
                      : 'Solicitar cotización'}
                  </p>
                )}
              </div>
              <div>
                <p className="text-xs text-[#94A3B8]">Tiempo de entrega</p>
                <p className="mt-0.5 font-medium text-[#F1F5F9]">
                  {item.deliveryTime || `${displayLeadTime} semanas`}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#94A3B8]">Unidad de suministro</p>
                <p className="mt-0.5 text-[#F1F5F9]">{item.unit}</p>
              </div>
              {item.minOrderQty && (
                <div>
                  <p className="text-xs text-[#94A3B8]">Cantidad mínima</p>
                  <p className="mt-0.5 text-[#F1F5F9]">{item.minOrderQty}</p>
                </div>
              )}
              {item.manufacturingTime && (
                <div className="col-span-2">
                  <p className="text-xs text-[#94A3B8]">Tiempo de fabricación</p>
                  <p className="mt-0.5 text-[#F1F5F9]">{item.manufacturingTime}</p>
                </div>
              )}
              {item.warranty && (
                <div className="col-span-2">
                  <p className="text-xs text-[#94A3B8]">Garantía</p>
                  <p className="mt-0.5 text-[#F1F5F9]">{item.warranty}</p>
                </div>
              )}
            </div>

            {hasVariants && (
              <ProductVariantSelector
                product={item}
                selectedVariantId={selectedVariant?.id}
                onSelectVariant={(v) => setSelectedVariantId(v.id)}
              />
            )}

            {item.configuration ? (
              <a
                href="#configurador"
                className="mt-6 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-[#0284C7] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0369A1]"
              >
                Configurar requisitos
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            ) : cartEntry && onUpdateCartQuantity ? (
              <div className="mt-6 space-y-3">
                <div className="flex items-center justify-between rounded-md border border-[#1E3249] bg-[#07111C] px-4 py-2.5">
                  <span className="text-xs font-medium text-[#CBD5E1]">
                    Cantidad en borrador
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onUpdateCartQuantity(cartEntry.lineKey ?? item.id, -1)}
                      aria-label={`Reducir cantidad de ${item.name}`}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded border border-[#2A425E] text-[#F1F5F9] hover:border-[#38BDF8]"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-7 text-center font-['IBM_Plex_Mono'] text-sm font-medium text-[#F1F5F9] tabular-nums">
                      {cartEntry.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => onUpdateCartQuantity(cartEntry.lineKey ?? item.id, 1)}
                      aria-label={`Aumentar cantidad de ${item.name}`}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded border border-[#2A425E] text-[#F1F5F9] hover:border-[#38BDF8]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {!previewMode && (
                  <Link
                    to="/cotizador"
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-[#0284C7] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0369A1]"
                  >
                    Ir al cotizador
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                )}
              </div>
            ) : (
              <button
                type="button"
                disabled={previewMode || !displayAvailable}
                onClick={() => {
                  if (selectedVariant && onAddVariantToQuote) {
                    onAddVariantToQuote(item, selectedVariant);
                  } else if (onToggleCartItem) {
                    onToggleCartItem(item);
                  }
                }}
                className="mt-6 inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-[#0284C7] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0369A1] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                {displayAvailable ? 'Agregar al cotizador' : 'No disponible'}
              </button>
            )}

            <p className="mt-3 text-[11px] leading-relaxed text-[#94A3B8]">
              {TAX_INCLUSION_LABELS[item.taxInclusion ?? 'excluded']} ({currency}).{' '}
              {item.commercialTerms
                ? item.commercialTerms
                : 'La selección se conserva en este navegador mientras exploras el sitio.'}
            </p>
          </aside>
        </Reveal>
      </div>

      {item.configuration && (
        <ProductConfiguratorView
          product={item}
          variant={selectedVariant}
          catalog={catalog}
          services={services}
          onAddConfiguredToQuote={
            !previewMode && onAddConfiguredToQuote
              ? (payload) => onAddConfiguredToQuote(item, selectedVariant, payload)
              : undefined
          }
        />
      )}

      {relatedServices.length > 0 && (
        <section className="border-t border-[#1E3249] pt-12">
          <h2 className="font-['Manrope'] text-lg font-semibold text-[#F8FAFC]">
            Servicios relacionados
          </h2>
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            {relatedServices.map((srv) => (
              <Link
                key={srv.id}
                to={`/servicios/${getServiceSlug(srv)}`}
                className="card-interactive rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-5"
              >
                <p className="font-['IBM_Plex_Mono'] text-xs text-[#38BDF8]">{srv.index}</p>
                <h3 className="mt-1 font-['Manrope'] text-base font-semibold text-[#F1F5F9]">
                  {srv.title}
                </h3>
                <p className="mt-1 text-xs text-[#94A3B8]">{srv.typicalDuration}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {applicationProjects.length > 0 && (
        <section className="border-t border-[#1E3249] pt-12">
          <h2 className="font-['Manrope'] text-lg font-semibold text-[#F8FAFC]">
            Casos de aplicación
          </h2>
          <p className="mt-1 text-xs text-[#94A3B8]">
            Proyectos documentados donde se integró este equipo o módulo.
          </p>
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
            {applicationProjects.map((prj) => (
              <Link
                key={prj.id}
                to={`/proyectos/${getProjectSlug(prj)}`}
                className="card-interactive group flex flex-col overflow-hidden rounded-lg border border-[#1E3249] bg-[#0D1B2A] sm:flex-row"
              >
                <div className="shrink-0 overflow-hidden bg-[#07111C] sm:w-40">
                  <ResilientImage
                    src={prj.imageUrl}
                    alt={prj.title}
                    fallbackTitle={prj.title}
                    className="aspect-[4/3] h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-center p-5">
                  <p className="text-xs text-[#94A3B8]">
                    {resolveProjectCategoryName(prj, projectCategories)} · {prj.year}
                  </p>
                  <h3 className="mt-1 font-['Manrope'] text-base font-semibold text-[#F1F5F9] group-hover:text-[#38BDF8]">
                    {prj.title}
                  </h3>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {(compatibleProducts.length > 0 || accessoryProducts.length > 0 || fallbackRelated.length > 0) && (
        <section className="border-t border-[#1E3249] pt-12">
          <h2 className="font-['Manrope'] text-lg font-semibold text-[#F8FAFC]">
            {compatibleProducts.length > 0 || accessoryProducts.length > 0
              ? 'Productos compatibles y accesorios'
              : 'Otros equipos del catálogo'}
          </h2>
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
            {[...compatibleProducts, ...accessoryProducts, ...fallbackRelated]
              .filter((v, idx, arr) => arr.findIndex((x) => x.id === v.id) === idx)
              .slice(0, 6)
              .map((rel) => (
                <Link
                  key={rel.id}
                  to={`/catalogo/${getCatalogSlug(rel)}`}
                  className="card-interactive group overflow-hidden rounded-lg border border-[#1E3249] bg-[#0D1B2A]"
                >
                  <div className="overflow-hidden bg-[#07111C]">
                    <ResilientImage
                      src={rel.imageUrl}
                      alt={rel.name}
                      fallbackTitle={rel.name}
                      className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                  </div>
                  <div className="p-4">
                    <p className="font-['IBM_Plex_Mono'] text-xs text-[#38BDF8]">{rel.sku}</p>
                    <h3 className="mt-1 font-['Manrope'] text-sm font-semibold text-[#F1F5F9] group-hover:text-[#38BDF8]">
                      {rel.name}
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
