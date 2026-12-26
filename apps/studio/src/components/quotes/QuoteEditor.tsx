import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Copy,
  FileText,
  Lock,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  QUOTE_LIFECYCLE_LABELS,
  QUOTE_LIFECYCLE_ORDER,
  calculateQuoteTotals,
  createInternalDocumentId,
  detectQuoteCatalogIncompatibilities,
  duplicateQuoteLine,
  formatRevisionLabel,
  validateFormalQuoteReadiness,
  type CatalogItem,
  type FormalQuoteDocument,
  type QuoteAdditionalCost,
  type QuoteClientContact,
  type QuoteCommercialConditions,
  type QuoteDiscountSpec,
  type QuoteLifecycleStatus,
  type QuoteLineItem,
  type ServiceItem,
} from '@gmt/core';
import { QuoteCommercialSummary } from '@gmt/ui';
import { QuoteConditionsEditor } from './QuoteConditionsEditor';
import { QuotePricingEditor } from './QuotePricingEditor';
import { QuoteRevisionManager } from './QuoteRevisionManager';

interface QuoteEditorProps {
  document: FormalQuoteDocument;
  catalog: CatalogItem[];
  services: ServiceItem[];
  onChange: (next: FormalQuoteDocument) => void;
  onIssue: (reason: string) => void;
  onCreateRevision: (reason: string) => void;
  onOpenPreview: () => void;
  onBack: () => void;
}

type EditorTab = 'resumen' | 'precios' | 'condiciones' | 'revisiones';

export function QuoteEditor({
  document,
  catalog,
  services,
  onChange,
  onIssue,
  onCreateRevision,
  onOpenPreview,
  onBack,
}: QuoteEditorProps) {
  const [activeTab, setActiveTab] = useState<EditorTab>('resumen');
  const [selectedCatalogId, setSelectedCatalogId] = useState('');
  const [selectedServiceId, setSelectedServiceId] = useState('');

  const isLocked = document.isFrozenSnapshot;

  const incompatibilities = useMemo(
    () => detectQuoteCatalogIncompatibilities(document.lines, catalog, services),
    [document.lines, catalog, services]
  );

  const readiness = useMemo(
    () => validateFormalQuoteReadiness(document),
    [document]
  );

  const applyEditablePatch = (
    patch: Partial<
      Pick<
        FormalQuoteDocument,
        | 'folio'
        | 'status'
        | 'client'
        | 'projectReference'
        | 'lines'
        | 'additionalCosts'
        | 'globalDiscount'
        | 'conditions'
        | 'adminObservations'
      >
    >
  ) => {
    if (isLocked) {
      if (patch.status && Object.keys(patch).length === 1) {
        onChange({
          ...document,
          status: patch.status,
          updatedAt: new Date().toISOString(),
        });
      }
      return;
    }

    const nextLines = patch.lines ?? document.lines;
    const nextCosts = patch.additionalCosts ?? document.additionalCosts;
    const nextGlobalDiscount =
      'globalDiscount' in patch ? patch.globalDiscount : document.globalDiscount;
    const nextConditions = patch.conditions ?? document.conditions;

    const totals = calculateQuoteTotals({
      lines: nextLines,
      additionalCosts: nextCosts,
      globalDiscount: nextGlobalDiscount,
      conditions: nextConditions,
    });

    onChange({
      ...document,
      ...patch,
      lines: nextLines,
      additionalCosts: nextCosts,
      globalDiscount: nextGlobalDiscount,
      conditions: nextConditions,
      validUntil: nextConditions.validUntil ?? document.validUntil,
      totals,
      updatedAt: new Date().toISOString(),
    });
  };

  const updateClient = (patch: Partial<QuoteClientContact>) => {
    applyEditablePatch({
      client: { ...document.client, ...patch },
      projectReference:
        patch.projectReference !== undefined
          ? patch.projectReference
          : document.projectReference,
    });
  };

  const addManualLine = () => {
    const newLine: QuoteLineItem = {
      id: createInternalDocumentId('line-man'),
      lineKey: `custom:${createInternalDocumentId('k')}`,
      kind: 'custom',
      title: 'Nueva partida personalizada',
      quantity: 1,
      currency: document.conditions.currency,
      unitPrice: null,
      priceSource: 'pending',
      isTaxable: true,
    };
    applyEditablePatch({ lines: [...document.lines, newLine] });
  };

  const addCatalogLine = () => {
    const item = catalog.find((c) => c.id === selectedCatalogId);
    if (!item) return;
    const newLine: QuoteLineItem = {
      id: createInternalDocumentId('line-cat'),
      lineKey: `product:${item.id}`,
      kind: 'product',
      sourceId: item.id,
      sku: item.sku,
      title: item.name,
      technicalDescription: item.description,
      quantity: 1,
      currency: item.currency ?? document.conditions.currency,
      unitPrice: item.basePriceMXN,
      priceSource: item.basePriceMXN === null ? 'pending' : 'catalog',
      requiresEngineeringReview:
        item.modality === 'custom' || item.basePriceMXN === null,
      isTaxable: true,
      catalogSnapshotAt: new Date().toISOString(),
    };
    applyEditablePatch({ lines: [...document.lines, newLine] });
    setSelectedCatalogId('');
  };

  const addServiceLine = () => {
    const srv = services.find((s) => s.id === selectedServiceId);
    if (!srv) return;
    const isZero = !srv.indicativeRateMXN || srv.indicativeRateMXN <= 0;
    const newLine: QuoteLineItem = {
      id: createInternalDocumentId('line-srv'),
      lineKey: `service:${srv.id}`,
      kind: 'service',
      sourceId: srv.id,
      sku: srv.index ? `SRV-${srv.index}` : undefined,
      title: srv.title,
      technicalDescription: srv.summary,
      quantity: 1,
      currency: 'MXN',
      unitPrice: isZero ? null : srv.indicativeRateMXN,
      priceSource: isZero ? 'pending' : 'service',
      isTaxable: true,
      catalogSnapshotAt: new Date().toISOString(),
    };
    applyEditablePatch({ lines: [...document.lines, newLine] });
    setSelectedServiceId('');
  };

  const updateLine = (id: string, patch: Partial<QuoteLineItem>) => {
    applyEditablePatch({
      lines: document.lines.map((l) => (l.id === id ? { ...l, ...patch } : l)),
    });
  };

  const removeLine = (id: string) => {
    applyEditablePatch({ lines: document.lines.filter((l) => l.id !== id) });
  };

  const handleDuplicateLine = (line: QuoteLineItem) => {
    applyEditablePatch({ lines: [...document.lines, duplicateQuoteLine(line)] });
  };

  const inputClass =
    'mt-1 h-9 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 text-xs text-[#F1F5F9] placeholder:text-[#64748B] focus:border-[#38BDF8] disabled:opacity-50';

  const tabs: Array<{ id: EditorTab; label: string }> = [
    { id: 'resumen', label: 'Resumen y cliente' },
    { id: 'precios', label: 'Precios y descuentos' },
    { id: 'condiciones', label: 'Condiciones comerciales' },
    { id: 'revisiones', label: `Revisiones (${document.revisions.length})` },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-[#26405D] bg-[#07111C] px-3 text-xs font-medium text-[#CBD5E1] hover:border-[#38BDF8]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Volver
          </button>
          <div>
            <p className="font-['IBM_Plex_Mono'] text-xs font-semibold text-[#38BDF8]">
              {document.folio} · {formatRevisionLabel(document.revisionNumber)}
            </p>
            <p className="text-xs text-[#CBD5E1]">
              {document.client.company || 'Sin empresa'} —{' '}
              {QUOTE_LIFECYCLE_LABELS[document.status]}
              {isLocked && (
                <span className="ml-2 inline-flex items-center gap-1 text-emerald-300">
                  <Lock className="h-3 w-3" aria-hidden="true" />
                  Solo lectura (emitida)
                </span>
              )}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenPreview}
          className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md bg-[#0284C7] px-3.5 text-xs font-semibold text-white hover:bg-[#0369A1]"
        >
          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
          Vista previa / PDF
        </button>
      </div>

      {isLocked && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-emerald-500/30 bg-emerald-950/20 p-3 text-xs text-emerald-200">
          <p className="flex items-center gap-2">
            <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
            Esta cotización ya fue emitida y su contenido está congelado como instantánea. Para modificar partidas, precios o condiciones, crea una nueva revisión.
          </p>
          <button
            type="button"
            onClick={() => setActiveTab('revisiones')}
            className="cursor-pointer rounded border border-emerald-400/50 px-3 py-1 text-[11px] font-semibold text-emerald-100 hover:bg-emerald-900/40"
          >
            Ir a revisiones
          </button>
        </div>
      )}

      {incompatibilities.length > 0 && (
        <div className="rounded-md border border-amber-500/40 bg-amber-950/20 p-3 text-xs text-amber-200">
          <p className="flex items-center gap-1.5 font-semibold">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            Observaciones frente al catálogo vigente ({incompatibilities.length})
          </p>
          <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-[11px]">
            {incompatibilities.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
          <p className="mt-1.5 text-[10px] text-amber-300/80">
            Estas diferencias son informativas; el documento conserva los valores guardados.
          </p>
        </div>
      )}

      <div className="flex flex-wrap gap-1 border-b border-[#1E3249]">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`cursor-pointer border-b-2 px-4 py-2 text-xs font-semibold transition-colors ${
              activeTab === t.id
                ? 'border-[#38BDF8] text-[#38BDF8]'
                : 'border-transparent text-[#94A3B8] hover:text-[#F1F5F9]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-5">
        {activeTab === 'resumen' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">
                  Folio comercial
                </label>
                <input
                  type="text"
                  disabled={isLocked}
                  value={document.folio}
                  onChange={(e) => applyEditablePatch({ folio: e.target.value })}
                  className={`${inputClass} font-['IBM_Plex_Mono']`}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">
                  Estado administrativo local
                </label>
                <select
                  value={document.status}
                  onChange={(e) =>
                    applyEditablePatch({
                      status: e.target.value as QuoteLifecycleStatus,
                    })
                  }
                  className={inputClass}
                >
                  {QUOTE_LIFECYCLE_ORDER.map((st) => (
                    <option key={st} value={st}>
                      {QUOTE_LIFECYCLE_LABELS[st]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">
                  Referencia de proyecto
                </label>
                <input
                  type="text"
                  disabled={isLocked}
                  value={document.projectReference ?? ''}
                  onChange={(e) =>
                    applyEditablePatch({ projectReference: e.target.value })
                  }
                  placeholder="Nombre o clave de proyecto"
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                Datos del cliente
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1]">
                    Empresa / Razón social
                  </label>
                  <input
                    type="text"
                    disabled={isLocked}
                    value={document.client.company}
                    onChange={(e) => updateClient({ company: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1]">
                    Contacto
                  </label>
                  <input
                    type="text"
                    disabled={isLocked}
                    value={document.client.clientName}
                    onChange={(e) => updateClient({ clientName: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1]">
                    RFC (opcional)
                  </label>
                  <input
                    type="text"
                    disabled={isLocked}
                    value={document.client.rfc ?? ''}
                    onChange={(e) => updateClient({ rfc: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1]">
                    Correo electrónico
                  </label>
                  <input
                    type="email"
                    disabled={isLocked}
                    value={document.client.email}
                    onChange={(e) => updateClient({ email: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1]">
                    Teléfono
                  </label>
                  <input
                    type="text"
                    disabled={isLocked}
                    value={document.client.phone}
                    onChange={(e) => updateClient({ phone: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1]">
                    Sector / Horizonte
                  </label>
                  <div className="mt-1 grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      disabled={isLocked}
                      placeholder="Sector"
                      value={document.client.sector}
                      onChange={(e) => updateClient({ sector: e.target.value })}
                      className="h-9 rounded-md border border-[#26405D] bg-[#07111C] px-2 text-xs text-[#F1F5F9] placeholder:text-[#64748B] disabled:opacity-50"
                    />
                    <input
                      type="text"
                      disabled={isLocked}
                      placeholder="Horizonte"
                      value={document.client.urgency}
                      onChange={(e) => updateClient({ urgency: e.target.value })}
                      className="h-9 rounded-md border border-[#26405D] bg-[#07111C] px-2 text-xs text-[#F1F5F9] placeholder:text-[#64748B] disabled:opacity-50"
                    />
                  </div>
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-xs font-medium text-[#CBD5E1]">
                    Requerimientos técnicos recibidos
                  </label>
                  <textarea
                    rows={2}
                    disabled={isLocked}
                    value={document.client.notes ?? ''}
                    onChange={(e) => updateClient({ notes: e.target.value })}
                    className="mt-1 w-full rounded-md border border-[#26405D] bg-[#07111C] p-2.5 text-xs text-[#F1F5F9] disabled:opacity-50"
                  />
                </div>
              </div>
            </div>

            <div>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                  Partidas del documento ({document.lines.length})
                </h3>
                {!isLocked && (
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1">
                      <select
                        value={selectedCatalogId}
                        onChange={(e) => setSelectedCatalogId(e.target.value)}
                        className="h-8 max-w-[180px] rounded border border-[#26405D] bg-[#07111C] px-2 text-[11px] text-[#F1F5F9]"
                      >
                        <option value="">+ Equipo de catálogo...</option>
                        {catalog.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.sku} — {c.name}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={!selectedCatalogId}
                        onClick={addCatalogLine}
                        className="h-8 cursor-pointer rounded border border-[#2A425E] px-2 text-[11px] text-[#CBD5E1] hover:border-[#38BDF8] disabled:opacity-40"
                      >
                        Agregar
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <select
                        value={selectedServiceId}
                        onChange={(e) => setSelectedServiceId(e.target.value)}
                        className="h-8 max-w-[180px] rounded border border-[#26405D] bg-[#07111C] px-2 text-[11px] text-[#F1F5F9]"
                      >
                        <option value="">+ Servicio...</option>
                        {services.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.title}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={!selectedServiceId}
                        onClick={addServiceLine}
                        className="h-8 cursor-pointer rounded border border-[#2A425E] px-2 text-[11px] text-[#CBD5E1] hover:border-[#38BDF8] disabled:opacity-40"
                      >
                        Agregar
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={addManualLine}
                      className="inline-flex h-8 cursor-pointer items-center gap-1 rounded border border-[#2A425E] px-2.5 text-[11px] font-medium text-[#CBD5E1] hover:border-[#38BDF8]"
                    >
                      <Plus className="h-3 w-3" aria-hidden="true" />
                      Partida manual
                    </button>
                  </div>
                )}
              </div>

              {document.lines.length === 0 ? (
                <p className="rounded-md border border-[#1E3249] bg-[#07111C] p-6 text-center text-xs text-[#94A3B8]">
                  Aún no hay partidas en esta cotización. Agrega equipos, servicios o partidas manuales.
                </p>
              ) : (
                <div className="space-y-3">
                  {document.lines.map((line) => (
                    <div
                      key={line.id}
                      className="rounded-md border border-[#1E3249] bg-[#07111C] p-3.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-[220px] flex-1 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded bg-[#112236] px-1.5 py-0.5 font-['IBM_Plex_Mono'] text-[10px] uppercase text-[#38BDF8]">
                              {line.kind}
                            </span>
                            {line.sku && (
                              <span className="font-['IBM_Plex_Mono'] text-[10px] text-[#94A3B8]">
                                {line.sku}
                              </span>
                            )}
                            {line.requiresEngineeringReview && (
                              <span className="rounded bg-amber-950/60 px-1.5 py-0.5 text-[10px] text-amber-300">
                                Revisión de ingeniería
                              </span>
                            )}
                          </div>
                          <input
                            type="text"
                            disabled={isLocked}
                            value={line.title}
                            onChange={(e) =>
                              updateLine(line.id, { title: e.target.value })
                            }
                            className="h-8 w-full rounded border border-[#26405D] bg-[#0D1B2A] px-2.5 text-xs font-medium text-[#F1F5F9] disabled:opacity-60"
                          />
                          <textarea
                            rows={2}
                            disabled={isLocked}
                            placeholder="Descripción técnica opcional"
                            value={line.technicalDescription ?? ''}
                            onChange={(e) =>
                              updateLine(line.id, {
                                technicalDescription: e.target.value,
                              })
                            }
                            className="w-full rounded border border-[#26405D] bg-[#0D1B2A] px-2.5 py-1.5 text-[11px] text-[#CBD5E1] placeholder:text-[#64748B] disabled:opacity-60"
                          />
                          {line.configurationSummary &&
                            line.configurationSummary.length > 0 && (
                              <div className="flex flex-wrap gap-1.5">
                                {line.configurationSummary.map((p, idx) => (
                                  <span
                                    key={idx}
                                    className="rounded border border-[#1E3249] bg-[#0D1B2A] px-2 py-0.5 text-[10px] text-[#CBD5E1]"
                                  >
                                    <strong className="text-[#94A3B8]">
                                      {p.label}:
                                    </strong>{' '}
                                    {p.value}
                                  </span>
                                ))}
                              </div>
                            )}
                        </div>

                        {!isLocked && (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDuplicateLine(line)}
                              title="Duplicar partida para variante alternativa"
                              aria-label={`Duplicar ${line.title}`}
                              className="cursor-pointer rounded border border-[#1E3249] p-1.5 text-[#94A3B8] hover:border-[#38BDF8] hover:text-[#38BDF8]"
                            >
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeLine(line.id)}
                              aria-label={`Eliminar ${line.title}`}
                              className="cursor-pointer rounded border border-[#1E3249] p-1.5 text-[#94A3B8] hover:border-[#7F1D1D] hover:text-[#F87171]"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">
                Observaciones internas de administración
              </label>
              <textarea
                rows={2}
                disabled={isLocked}
                value={document.adminObservations ?? ''}
                onChange={(e) =>
                  applyEditablePatch({ adminObservations: e.target.value })
                }
                className="mt-1 w-full rounded-md border border-[#26405D] bg-[#07111C] p-2.5 text-xs text-[#F1F5F9] disabled:opacity-50"
              />
            </div>
          </div>
        )}

        {activeTab === 'precios' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <QuotePricingEditor
                currency={document.conditions.currency}
                lines={document.lines}
                additionalCosts={document.additionalCosts}
                globalDiscount={document.globalDiscount}
                disabled={isLocked}
                onChangeLines={(lines: QuoteLineItem[]) =>
                  applyEditablePatch({ lines })
                }
                onChangeAdditionalCosts={(
                  additionalCosts: QuoteAdditionalCost[]
                ) => applyEditablePatch({ additionalCosts })}
                onChangeGlobalDiscount={(
                  globalDiscount?: QuoteDiscountSpec
                ) => applyEditablePatch({ globalDiscount })}
              />
            </div>
            <div>
              <QuoteCommercialSummary
                totals={document.totals}
                title="Totales calculados (centavos exactos)"
              />
            </div>
          </div>
        )}

        {activeTab === 'condiciones' && (
          <QuoteConditionsEditor
            value={document.conditions}
            disabled={isLocked}
            onChange={(conditions: QuoteCommercialConditions) =>
              applyEditablePatch({ conditions })
            }
          />
        )}

        {activeTab === 'revisiones' && (
          <QuoteRevisionManager
            document={document}
            canIssue={readiness.canIssue}
            issueErrors={readiness.errors}
            onIssue={onIssue}
            onCreateRevision={onCreateRevision}
          />
        )}
      </div>
    </div>
  );
}
