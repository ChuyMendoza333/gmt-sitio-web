import { useMemo, useState, type ReactNode } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Plus,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  buildQuoteLinesFromBuilder,
  buildStructuredTechnicalSummary,
  calculateQuoteTotals,
  createEmptyCommercialConditions,
  createTechnicalRequestDocument,
  formatMXN,
  type CatalogItem,
  type CompanyInfo,
  type QuoteCartItem,
  type QuoteClientContact,
  type QuoteDraftIssue,
  type QuoteSelectedService,
  type QuoteSourceProjectRef,
  type ServiceItem,
  type ServiceTechnicalResponses,
} from '@gmt/core';
import { DynamicTechnicalForm, QuoteCommercialSummary } from '@gmt/ui';
import { QUOTE_SECTORS, QUOTE_URGENCIES, QuoteContactForm } from './QuoteContactForm';
import { QuoteExport } from './QuoteExport';
import { QuoteLineEditor } from './QuoteLineEditor';
import { QuoteTechnicalSummary } from './QuoteTechnicalSummary';

const WIZARD_STEPS = [
  { id: 0, label: 'Selección' },
  { id: 1, label: 'Configuración' },
  { id: 2, label: 'Requisitos' },
  { id: 3, label: 'Contacto' },
  { id: 4, label: 'Revisión' },
  { id: 5, label: 'Exportar' },
] as const;

interface QuoteWizardProps {
  company: CompanyInfo;
  services: ServiceItem[];
  catalog: CatalogItem[];
  selectedServiceIds: string[];
  selectedServiceItems: QuoteSelectedService[];
  cartItems: QuoteCartItem[];
  draftIssues: QuoteDraftIssue[];
  storageError: string | null;
  prefillNotes: string;
  sourceProjectRef?: QuoteSourceProjectRef | null;
  onClearSourceProject?: () => void;
  onToggleService: (serviceId: string) => void;
  onRemoveService: (serviceId: string) => void;
  onUpdateServiceResponses: (serviceId: string, responses: ServiceTechnicalResponses) => void;
  onToggleCartItem: (item: CatalogItem) => void;
  onUpdateCartQuantity: (lineKey: string, delta: number) => void;
  onRemoveCartItem: (lineKey: string) => void;
  onDuplicateCartItem?: (lineKey: string) => void;
  onAcknowledgePrices: () => void;
  onDismissIssue: (issueId: string) => void;
  onClearBuilder: () => void;
  onNotify?: (message: string) => void;
  headerSlot?: ReactNode;
  headingLevel?: 'h1' | 'h2';
}

export function QuoteWizard({
  company,
  services,
  catalog,
  selectedServiceIds,
  selectedServiceItems,
  cartItems,
  draftIssues,
  storageError,
  prefillNotes,
  sourceProjectRef,
  onClearSourceProject,
  onToggleService,
  onRemoveService,
  onUpdateServiceResponses,
  onToggleCartItem,
  onUpdateCartQuantity,
  onRemoveCartItem,
  onDuplicateCartItem,
  onAcknowledgePrices,
  onDismissIssue,
  onClearBuilder,
  onNotify,
  headerSlot,
  headingLevel = 'h2',
}: QuoteWizardProps) {
  const Heading = headingLevel;
  const [step, setStep] = useState<number>(0);
  const [generalRequirements, setGeneralRequirements] = useState('');
  const [contact, setContact] = useState<QuoteClientContact>({
    clientName: '',
    company: '',
    email: '',
    phone: '',
    sector: QUOTE_SECTORS[0],
    urgency: QUOTE_URGENCIES[0],
    projectReference: sourceProjectRef?.projectTitle ?? '',
  });

  const effectiveRequirements = generalRequirements || prefillNotes;

  const catalogSlugsById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const c of catalog) map[c.id] = c.slug;
    return map;
  }, [catalog]);

  const responsesByService = useMemo(() => {
    const map: Record<string, ServiceTechnicalResponses> = {};
    for (const entry of selectedServiceItems) {
      map[entry.serviceId] = entry.technicalResponses;
    }
    return map;
  }, [selectedServiceItems]);

  const activeServices = useMemo(
    () => selectedServiceItems.filter((s) => !s.isRemoved && !s.isUnpublished),
    [selectedServiceItems]
  );

  const servicesWithFields = useMemo(
    () =>
      activeServices
        .map((sel) => ({
          selected: sel,
          definition: services.find((s) => s.id === sel.serviceId),
        }))
        .filter(
          (item): item is { selected: QuoteSelectedService; definition: ServiceItem } =>
            Boolean(item.definition && (item.definition.customFields?.length ?? 0) > 0)
        ),
    [activeServices, services]
  );

  const technicalSummary = useMemo(
    () =>
      buildStructuredTechnicalSummary(
        services,
        activeServices.map((s) => s.serviceId),
        responsesByService
      ),
    [services, activeServices, responsesByService]
  );

  const quoteLines = useMemo(
    () =>
      buildQuoteLinesFromBuilder({
        selectedServices: selectedServiceItems,
        cartItems,
        servicesCatalog: services,
        catalog,
        technicalSummary,
      }),
    [selectedServiceItems, cartItems, services, catalog, technicalSummary]
  );

  const totals = useMemo(
    () =>
      calculateQuoteTotals({
        lines: quoteLines,
        conditions: createEmptyCommercialConditions('MXN'),
      }),
    [quoteLines]
  );

  const missingInfo = useMemo(() => {
    const list: string[] = [];
    if (quoteLines.length === 0 && !effectiveRequirements.trim()) {
      list.push('No se han seleccionado productos, servicios ni requisitos generales.');
    }
    if (!contact.clientName.trim() || !contact.company.trim()) {
      list.push('Datos de contacto opcionales incompletos (nombre y empresa).');
    }
    if (!contact.email.trim() && !contact.phone.trim()) {
      list.push('Sin correo ni teléfono capturados para que GMT pueda responderte.');
    }
    return list;
  }, [quoteLines.length, effectiveRequirements, contact]);

  const warnings = useMemo(() => {
    const list = draftIssues.map((i) => i.message);
    if (totals.hasPendingPrices) {
      list.push('Hay partidas con precio pendiente de determinar por GMT.');
    }
    return list;
  }, [draftIssues, totals.hasPendingPrices]);

  const requestDoc = useMemo(
    () =>
      createTechnicalRequestDocument({
        lines: quoteLines,
        client:
          contact.clientName.trim() ||
          contact.company.trim() ||
          contact.email.trim() ||
          contact.phone.trim()
            ? contact
            : undefined,
        generalRequirements: effectiveRequirements,
        sourceProject: sourceProjectRef ?? undefined,
        warnings,
      }),
    [quoteLines, contact, effectiveRequirements, sourceProjectRef, warnings]
  );

  const hasPriceChangeIssues = useMemo(
    () =>
      draftIssues.some(
        (issue) =>
          issue.kind === 'service_price_changed' ||
          issue.kind === 'product_price_changed' ||
          issue.kind === 'draft_migrated'
      ),
    [draftIssues]
  );

  const suggestedCatalogItems = useMemo(() => {
    const relatedIds = new Set<string>();
    for (const sel of activeServices) {
      const def = services.find((s) => s.id === sel.serviceId);
      for (const cid of def?.relatedCatalogIds ?? []) relatedIds.add(cid);
    }
    return Array.from(relatedIds)
      .map((id) => catalog.find((c) => c.id === id && (!c.publicationStatus || c.publicationStatus === 'published')))
      .filter((c): c is CatalogItem => Boolean(c));
  }, [activeServices, services, catalog]);

  return (
    <section id="cotizador" className="border-t border-[#1E3249] bg-[#0A1624] py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
        {headerSlot}

        <div className="max-w-3xl">
          <Heading className="font-['Manrope'] text-[clamp(1.65rem,3vw,2.35rem)] font-bold tracking-[-0.02em] text-[#F8FAFC]">
            Solicitud técnica y cotizador
          </Heading>
          <p className="mt-2.5 text-sm leading-relaxed text-[#CBD5E1]">
            Recopila servicios de ingeniería, productos estándar, variantes y configuraciones en una solicitud técnica estructurada. Las referencias económicas son preliminares; únicamente el entorno administrativo de GMT emite cotizaciones formales.
          </p>
        </div>

        <nav aria-label="Etapas del cotizador" className="no-print mt-8">
          <ol className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {WIZARD_STEPS.map((st) => {
              const isCurrent = step === st.id;
              const isPast = step > st.id;
              return (
                <li key={st.id}>
                  <button
                    type="button"
                    onClick={() => setStep(st.id)}
                    aria-current={isCurrent ? 'step' : undefined}
                    className={`flex w-full cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-left text-xs font-medium transition-colors ${
                      isCurrent
                        ? 'border-[#38BDF8] bg-[#0284C7]/20 text-[#F8FAFC]'
                        : isPast
                          ? 'border-[#26405D] bg-[#0D1B2A] text-[#CBD5E1] hover:border-[#38BDF8]'
                          : 'border-[#1E3249] bg-[#07111C] text-[#94A3B8] hover:border-[#26405D] hover:text-[#CBD5E1]'
                    }`}
                  >
                    <span
                      className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-['IBM_Plex_Mono'] text-[11px] ${
                        isCurrent
                          ? 'bg-[#0284C7] text-white'
                          : isPast
                            ? 'bg-[#1E3249] text-[#38BDF8]'
                            : 'bg-[#0D1B2A] text-[#94A3B8]'
                      }`}
                    >
                      {isPast ? <Check className="h-3 w-3" aria-hidden="true" /> : st.id + 1}
                    </span>
                    <span className="truncate">{st.label}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        {(storageError || draftIssues.length > 0) && (
          <div
            role="alert"
            className="no-print mt-6 space-y-2 rounded-lg border border-[#78350F] bg-[#451A03]/40 p-4 text-xs text-[#FDE68A]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="inline-flex items-center gap-2 font-semibold text-[#FEF3C7]">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                Avisos sobre tu borrador
              </p>
              {hasPriceChangeIssues && (
                <button
                  type="button"
                  onClick={onAcknowledgePrices}
                  className="cursor-pointer rounded border border-[#92400E] bg-[#0D1B2A] px-2.5 py-1 text-[11px] font-medium text-[#FEF3C7] hover:border-[#FBBF24]"
                >
                  Confirmar valores vigentes
                </button>
              )}
            </div>
            {storageError && <p className="text-[#FCA5A5]">{storageError}</p>}
            <ul className="space-y-1">
              {draftIssues.map((issue) => (
                <li key={issue.id} className="flex items-start justify-between gap-3">
                  <span>{issue.message}</span>
                  <button
                    type="button"
                    onClick={() => onDismissIssue(issue.id)}
                    aria-label="Ocultar aviso"
                    className="shrink-0 cursor-pointer rounded p-0.5 text-[#FCD34D] hover:bg-[#78350F]/60"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {sourceProjectRef && (
          <div className="no-print mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#26405D] bg-[#0D1B2A] px-4 py-2.5 text-xs text-[#CBD5E1]">
            <span>
              Proyecto de referencia:{' '}
              <Link
                to={`/proyectos/${sourceProjectRef.projectSlug}`}
                className="font-semibold text-[#38BDF8] hover:underline"
              >
                {sourceProjectRef.projectTitle}
              </Link>
            </span>
            {onClearSourceProject && (
              <button
                type="button"
                onClick={onClearSourceProject}
                className="cursor-pointer text-[#94A3B8] hover:text-[#F1F5F9]"
              >
                Quitar referencia
              </button>
            )}
          </div>
        )}

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <div className="rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-6">
              {step === 0 && (
                <div className="space-y-6">
                  <div>
                    <h2 className="font-['Manrope'] text-lg font-semibold text-[#F8FAFC]">
                      1. Selección de productos y servicios
                    </h2>
                    <p className="mt-1 text-xs text-[#94A3B8]">
                      Marca las especialidades requeridas o agrega módulos directamente desde{' '}
                      <Link to="/catalogo" className="text-[#38BDF8] hover:underline">
                        Catálogo
                      </Link>
                      .
                    </p>
                  </div>

                  <div className="divide-y divide-[#1E3249] rounded-md border border-[#1E3249] bg-[#07111C] px-4">
                    {services.map((service) => {
                      const checked = selectedServiceIds.includes(service.id);
                      return (
                        <label
                          key={service.id}
                          className="flex cursor-pointer items-center justify-between gap-4 py-3 text-sm"
                        >
                          <span className="flex items-center gap-3">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => onToggleService(service.id)}
                              className="h-4 w-4 rounded border-[#334155] accent-[#0284C7]"
                            />
                            <span className="font-medium text-[#F1F5F9]">
                              {service.index}. {service.title}
                            </span>
                          </span>
                          <span className="shrink-0 font-['IBM_Plex_Mono'] text-xs text-[#94A3B8] tabular-nums">
                            {service.indicativeRateMXN > 0
                              ? `Ref. ${formatMXN(service.indicativeRateMXN)}`
                              : 'Pendiente / a medida'}
                          </span>
                        </label>
                      );
                    })}
                  </div>

                  {suggestedCatalogItems.length > 0 && (
                    <div>
                      <p className="mb-2 text-xs font-medium text-[#94A3B8]">
                        Equipos sugeridos relacionados
                      </p>
                      <div className="divide-y divide-[#1E3249] rounded-md border border-[#1E3249] bg-[#07111C] px-4">
                        {suggestedCatalogItems.map((item) => {
                          const inCart = cartItems.some((c) => c.catalogId === item.id);
                          return (
                            <div
                              key={item.id}
                              className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center"
                            >
                              <div>
                                <p className="text-sm font-medium text-[#F1F5F9]">{item.name}</p>
                                <p className="font-['IBM_Plex_Mono'] text-[11px] text-[#94A3B8]">
                                  {item.sku} ·{' '}
                                  {item.basePriceMXN !== null
                                    ? formatMXN(item.basePriceMXN)
                                    : 'Precio pendiente'}
                                </p>
                              </div>
                              <button
                                type="button"
                                disabled={!item.available}
                                onClick={() => onToggleCartItem(item)}
                                className={`inline-flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
                                  inCart
                                    ? 'bg-[#0284C7] text-white'
                                    : 'border border-[#2A425E] bg-[#0D1B2A] text-[#F1F5F9] hover:border-[#38BDF8]'
                                }`}
                              >
                                {inCart ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                                {inCart ? 'Agregado' : 'Agregar'}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <QuoteLineEditor
                    selectedServices={selectedServiceItems}
                    cartItems={cartItems}
                    catalogSlugsById={catalogSlugsById}
                    onRemoveService={onRemoveService}
                    onUpdateCartQuantity={onUpdateCartQuantity}
                    onRemoveCartItem={onRemoveCartItem}
                    onDuplicateCartItem={onDuplicateCartItem}
                  />
                </div>
              )}

              {step === 1 && (
                <div className="space-y-6">
                  <div>
                    <h2 className="font-['Manrope'] text-lg font-semibold text-[#F8FAFC]">
                      2. Configuración técnica
                    </h2>
                    <p className="mt-1 text-xs text-[#94A3B8]">
                      Completa los parámetros disponibles. Si algún dato aún está pendiente de ingeniería, puedes continuar y documentarlo sin bloqueo.
                    </p>
                  </div>

                  {servicesWithFields.length === 0 ? (
                    <p className="rounded-md border border-[#1E3249] bg-[#07111C] p-4 text-xs text-[#94A3B8]">
                      Ninguno de los servicios seleccionados tiene formulario técnico dinámico. Si agregaste equipos configurables, sus parámetros aparecen en tu resumen lateral.
                    </p>
                  ) : (
                    servicesWithFields.map(({ definition, selected }) => (
                      <div
                        key={definition.id}
                        className="rounded-md border border-[#1E3249] bg-[#07111C] p-4"
                      >
                        <p className="mb-4 border-b border-[#1E3249] pb-2 font-['Manrope'] text-sm font-semibold text-[#38BDF8]">
                          {definition.index}. {definition.title}
                        </p>
                        <DynamicTechnicalForm
                          fields={definition.customFields ?? []}
                          values={selected.technicalResponses}
                          onChange={(next) => onUpdateServiceResponses(definition.id, next)}
                          idPrefix={`qw-${definition.id}`}
                        />
                      </div>
                    ))
                  )}

                  {cartItems.length > 0 && (
                    <QuoteLineEditor
                      selectedServices={[]}
                      cartItems={cartItems}
                      catalogSlugsById={catalogSlugsById}
                      onRemoveService={onRemoveService}
                      onUpdateCartQuantity={onUpdateCartQuantity}
                      onRemoveCartItem={onRemoveCartItem}
                      onDuplicateCartItem={onDuplicateCartItem}
                    />
                  )}
                </div>
              )}

              {step === 2 && (
                <div className="space-y-4">
                  <div>
                    <h2 className="font-['Manrope'] text-lg font-semibold text-[#F8FAFC]">
                      3. Requisitos adicionales
                    </h2>
                    <p className="mt-1 text-xs text-[#94A3B8]">
                      Describe condiciones de instalación, normativa aplicable, tiempo ciclo, disponibilidad de planos o cualquier dato relevante.
                    </p>
                  </div>
                  <textarea
                    rows={7}
                    value={effectiveRequirements}
                    onChange={(e) => setGeneralRequirements(e.target.value)}
                    placeholder="Ejemplo: alimentación disponible 440 VCA trifásica, espacio libre de 2.0 × 1.2 m, integración con línea existente..."
                    className="w-full rounded-md border border-[#26405D] bg-[#07111C] p-3 text-sm text-[#F1F5F9] placeholder:text-[#64748B] focus:border-[#38BDF8]"
                  />
                  <p className="text-[11px] text-[#94A3B8]">
                    Las notas libres no se persisten de forma permanente en el navegador para proteger la confidencialidad de tu proyecto.
                  </p>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-4">
                  <div>
                    <h2 className="font-['Manrope'] text-lg font-semibold text-[#F8FAFC]">
                      4. Información de contacto
                    </h2>
                  </div>
                  <QuoteContactForm value={contact} onChange={setContact} />
                </div>
              )}

              {step === 4 && (
                <div className="space-y-5">
                  <div>
                    <h2 className="font-['Manrope'] text-lg font-semibold text-[#F8FAFC]">
                      5. Revisión de la solicitud técnica
                    </h2>
                    <p className="mt-1 text-xs text-[#94A3B8]">
                      Verifica las partidas, configuraciones, advertencias y referencias económicas antes de exportar.
                    </p>
                  </div>
                  <QuoteTechnicalSummary
                    lines={quoteLines}
                    generalRequirements={effectiveRequirements}
                    warnings={warnings}
                    missingInfo={missingInfo}
                    requiresEngineeringReview={totals.requiresEngineeringReview}
                  />
                </div>
              )}

              {step === 5 && (
                <div className="space-y-5">
                  <div>
                    <h2 className="font-['Manrope'] text-lg font-semibold text-[#F8FAFC]">
                      6. Exportación o contacto con GMT
                    </h2>
                  </div>
                  <QuoteExport
                    requestDoc={requestDoc}
                    company={company}
                    onNotify={onNotify}
                    onResetBuilder={() => {
                      onClearBuilder();
                      setGeneralRequirements('');
                      setStep(0);
                    }}
                  />
                </div>
              )}

              <div className="no-print mt-6 flex items-center justify-between border-t border-[#1E3249] pt-5">
                <button
                  type="button"
                  disabled={step === 0}
                  onClick={() => setStep((s) => Math.max(0, s - 1))}
                  className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-md border border-[#2A425E] bg-[#07111C] px-4 py-2 text-xs font-medium text-[#F1F5F9] hover:border-[#38BDF8] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Etapa anterior
                </button>
                <span className="font-['IBM_Plex_Mono'] text-[11px] text-[#94A3B8]">
                  {step + 1} / {WIZARD_STEPS.length}
                </span>
                <button
                  type="button"
                  disabled={step === WIZARD_STEPS.length - 1}
                  onClick={() => setStep((s) => Math.min(WIZARD_STEPS.length - 1, s + 1))}
                  className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-md bg-[#0284C7] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0369A1] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Siguiente etapa
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          <aside className="space-y-4 lg:col-span-4">
            <div className="space-y-4 lg:sticky lg:top-24">
              <QuoteCommercialSummary totals={totals} />
              <div className="rounded-md border border-[#1E3249] bg-[#0D1B2A] p-4 text-xs text-[#CBD5E1]">
                <p className="font-semibold text-[#F8FAFC]">Resumen rápido</p>
                <ul className="mt-2 space-y-1 text-[11px] text-[#94A3B8]">
                  <li>Servicios seleccionados: {activeServices.length}</li>
                  <li>Partidas de catálogo: {cartItems.length}</li>
                  <li>
                    Revisión de ingeniería:{' '}
                    {totals.requiresEngineeringReview ? 'Requerida' : 'Sin alertas automáticas'}
                  </li>
                </ul>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
