import { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Info,
  Minus,
  Plus,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import {
  calculateCommercialEstimate,
  evaluateConfiguration,
  formatMXN,
  serializeConfigurationValues,
  type CatalogItem,
  type ConfigParameterDefinition,
  type ConfigParameterValue,
  type ProductConfigurationValues,
  type ProductVariant,
  type QuantityWithUnitValue,
  type ServiceItem,
} from '@gmt/core';

export interface ProductConfiguratorViewProps {
  product: CatalogItem;
  variant?: ProductVariant | null;
  catalog: CatalogItem[];
  services: ServiceItem[];
  onAddConfiguredToQuote?: (payload: {
    quantity: number;
    values: ProductConfigurationValues;
    selectedAccessoryIds: string[];
    selectedServiceIds: string[];
    estimatedUnitPrice: number | null;
    requiresEngineeringReview: boolean;
  }) => void;
}

export function ProductConfiguratorView({
  product,
  variant,
  catalog,
  services,
  onAddConfiguredToQuote,
}: ProductConfiguratorViewProps) {
  const schema = product.configuration;
  const [values, setValues] = useState<ProductConfigurationValues>({});
  const [quantity, setQuantity] = useState<number>(product.minOrderQty && product.minOrderQty > 1 ? product.minOrderQty : 1);
  const [selectedAccessories, setSelectedAccessories] = useState<string[]>([]);
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [discountCode, setDiscountCode] = useState('');
  const [showErrors, setShowErrors] = useState(false);

  const evaluation = useMemo(() => {
    if (!schema) return null;
    return evaluateConfiguration(schema, values);
  }, [schema, values]);

  const estimate = useMemo(() => {
    if (!schema || !evaluation) return null;
    return calculateCommercialEstimate({
      product,
      variant,
      schema,
      values,
      quantity,
      selectedAccessoryIds: selectedAccessories,
      selectedServiceIds: selectedServices,
      discountCode,
      catalog,
      services,
      evaluation,
    });
  }, [
    product,
    variant,
    schema,
    values,
    quantity,
    selectedAccessories,
    selectedServices,
    discountCode,
    catalog,
    services,
    evaluation,
  ]);

  const groupedParameters = useMemo(() => {
    if (!evaluation) return [];
    const groups = new Map<string, typeof evaluation.orderedParameters>();
    for (const pState of evaluation.orderedParameters) {
      if (!pState.visible) continue;
      const gName = pState.definition.group?.trim() || 'Parámetros generales';
      if (!groups.has(gName)) groups.set(gName, []);
      groups.get(gName)!.push(pState);
    }
    return Array.from(groups.entries());
  }, [evaluation]);

  if (!schema || !evaluation || !estimate) return null;

  const setValue = (id: string, nextVal: ConfigParameterValue) => {
    setValues((prev) => ({ ...prev, [id]: nextVal }));
  };

  const toggleMulti = (id: string, optionValue: string) => {
    const current = Array.isArray(values[id]) ? (values[id] as string[]) : [];
    const next = current.includes(optionValue)
      ? current.filter((v) => v !== optionValue)
      : [...current, optionValue];
    setValue(id, next);
  };

  const toggleList = (list: string[], id: string, setter: (next: string[]) => void) => {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const optionalAccessories = (schema.pricing?.optionalAccessoryIds ?? [])
    .map((id) => catalog.find((c) => c.id === id))
    .filter((c): c is CatalogItem => Boolean(c));

  const optionalServices = (schema.pricing?.optionalServiceIds ?? [])
    .map((id) => services.find((s) => s.id === id))
    .filter((s): s is ServiceItem => Boolean(s));

  const handleSubmit = () => {
    if (!evaluation.isValid) {
      setShowErrors(true);
      return;
    }
    onAddConfiguredToQuote?.({
      quantity,
      values: serializeConfigurationValues(values),
      selectedAccessoryIds: Array.from(
        new Set([...selectedAccessories, ...evaluation.requiredAccessoryIds])
      ),
      selectedServiceIds: selectedServices,
      estimatedUnitPrice: estimate.mode === 'priced' ? estimate.unitPrice : null,
      requiresEngineeringReview: evaluation.requiresEngineeringReview,
    });
  };

  const renderControl = (
    def: ConfigParameterDefinition,
    effectiveValue: ConfigParameterValue,
    enabled: boolean,
    disabledOptionValues: string[]
  ) => {
    const baseInput =
      'w-full rounded-md border border-[#1E3249] bg-[#07111C] px-3 py-2 text-sm text-[#F1F5F9] placeholder:text-[#64748B] focus:border-[#38BDF8] disabled:opacity-50';

    switch (def.type) {
      case 'text':
        return (
          <input
            type="text"
            disabled={!enabled}
            value={typeof effectiveValue === 'string' ? effectiveValue : ''}
            onChange={(e) => setValue(def.id, e.target.value)}
            className={baseInput}
          />
        );
      case 'number':
      case 'quantity':
        return (
          <div className="flex items-center gap-2">
            <input
              type="number"
              disabled={!enabled}
              min={def.constraints?.min}
              max={def.constraints?.max}
              step={def.constraints?.step ?? (def.type === 'quantity' ? 1 : 'any')}
              value={effectiveValue === undefined ? '' : String(effectiveValue)}
              onChange={(e) => setValue(def.id, e.target.value === '' ? undefined : Number(e.target.value))}
              className={baseInput}
            />
            {def.unit && <span className="shrink-0 text-xs text-[#94A3B8]">{def.unit}</span>}
          </div>
        );
      case 'boolean': {
        const checked = effectiveValue === true;
        return (
          <div className="flex gap-2">
            <button
              type="button"
              disabled={!enabled}
              onClick={() => setValue(def.id, true)}
              className={`cursor-pointer rounded-md border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
                checked
                  ? 'border-[#38BDF8] bg-[#0284C7]/20 text-[#F8FAFC]'
                  : 'border-[#1E3249] bg-[#07111C] text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              Sí
            </button>
            <button
              type="button"
              disabled={!enabled}
              onClick={() => setValue(def.id, false)}
              className={`cursor-pointer rounded-md border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
                effectiveValue === false
                  ? 'border-[#38BDF8] bg-[#0284C7]/20 text-[#F8FAFC]'
                  : 'border-[#1E3249] bg-[#07111C] text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              No
            </button>
          </div>
        );
      }
      case 'single_select':
        return (
          <select
            disabled={!enabled}
            value={typeof effectiveValue === 'string' ? effectiveValue : ''}
            onChange={(e) => setValue(def.id, e.target.value || undefined)}
            className={baseInput}
          >
            <option value="">Selecciona una opción…</option>
            {(def.options ?? []).map((opt) => {
              const isDisabled = disabledOptionValues.includes(opt.value);
              return (
                <option key={opt.id} value={opt.value} disabled={isDisabled}>
                  {opt.label}
                  {opt.requiresEngineeringReview ? ' (requiere revisión de ingeniería)' : ''}
                  {opt.fixedAdjustment ? ` (+${formatMXN(opt.fixedAdjustment)})` : ''}
                  {opt.percentAdjustment ? ` (${opt.percentAdjustment > 0 ? '+' : ''}${opt.percentAdjustment}%)` : ''}
                  {isDisabled ? ' — no disponible' : ''}
                </option>
              );
            })}
          </select>
        );
      case 'multi_select': {
        const selectedArr = Array.isArray(effectiveValue) ? effectiveValue : [];
        return (
          <div className="space-y-1.5">
            {(def.options ?? []).map((opt) => {
              const isDisabled = !enabled || disabledOptionValues.includes(opt.value);
              const isChecked = selectedArr.includes(opt.value);
              return (
                <label
                  key={opt.id}
                  className={`flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-xs transition-colors ${
                    isChecked
                      ? 'border-[#38BDF8] bg-[#0284C7]/15 text-[#F8FAFC]'
                      : 'border-[#1E3249] bg-[#07111C] text-[#CBD5E1]'
                  } ${isDisabled ? 'cursor-not-allowed opacity-50' : ''}`}
                >
                  <input
                    type="checkbox"
                    disabled={isDisabled}
                    checked={isChecked}
                    onChange={() => toggleMulti(def.id, opt.value)}
                    className="h-3.5 w-3.5 accent-[#0284C7]"
                  />
                  <span>{opt.label}</span>
                  {opt.fixedAdjustment ? (
                    <span className="ml-auto font-['IBM_Plex_Mono'] text-[11px] text-[#38BDF8]">
                      +{formatMXN(opt.fixedAdjustment)}
                    </span>
                  ) : null}
                </label>
              );
            })}
          </div>
        );
      }
      case 'quantity_unit': {
        const qVal: QuantityWithUnitValue =
          effectiveValue && typeof effectiveValue === 'object' && 'value' in effectiveValue
            ? effectiveValue
            : { value: '', unit: def.unit || def.unitOptions?.[0] || '' };
        const unitChoices = def.unitOptions?.length ? def.unitOptions : def.unit ? [def.unit] : [];
        return (
          <div className="flex gap-2">
            <input
              type="text"
              inputMode="decimal"
              disabled={!enabled}
              value={qVal.value}
              onChange={(e) => setValue(def.id, { value: e.target.value, unit: qVal.unit })}
              placeholder="Ej. 15"
              className={baseInput}
            />
            {unitChoices.length > 1 ? (
              <select
                disabled={!enabled}
                value={qVal.unit}
                onChange={(e) => setValue(def.id, { value: qVal.value, unit: e.target.value })}
                className="w-24 shrink-0 rounded-md border border-[#1E3249] bg-[#07111C] px-2 py-2 text-xs text-[#F1F5F9] focus:border-[#38BDF8]"
              >
                {unitChoices.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            ) : (
              unitChoices[0] && (
                <span className="flex shrink-0 items-center rounded-md border border-[#1E3249] bg-[#07111C] px-3 text-xs text-[#94A3B8]">
                  {unitChoices[0]}
                </span>
              )
            )}
          </div>
        );
      }
      case 'product_ref': {
        const choices = def.referenceCategoryId
          ? catalog.filter((c) => c.categoryId === def.referenceCategoryId)
          : catalog;
        return (
          <select
            disabled={!enabled}
            value={typeof effectiveValue === 'string' ? effectiveValue : ''}
            onChange={(e) => setValue(def.id, e.target.value || undefined)}
            className={baseInput}
          >
            <option value="">Selecciona un producto…</option>
            {choices.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.sku})
              </option>
            ))}
          </select>
        );
      }
      case 'variant_ref': {
        const owner = def.referenceProductId
          ? catalog.find((c) => c.id === def.referenceProductId)
          : product;
        const vars = owner?.variants ?? [];
        return (
          <select
            disabled={!enabled}
            value={typeof effectiveValue === 'string' ? effectiveValue : ''}
            onChange={(e) => setValue(def.id, e.target.value || undefined)}
            className={baseInput}
          >
            <option value="">Selecciona una variante…</option>
            {vars.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name} ({v.sku})
              </option>
            ))}
          </select>
        );
      }
      default:
        return null;
    }
  };

  return (
    <section
      id="configurador"
      className="mt-12 rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-6 sm:p-8"
    >
      <div className="flex flex-col gap-2 border-b border-[#1E3249] pb-5">
        <div className="flex flex-wrap items-center gap-2">
          <ClipboardList className="h-5 w-5 text-[#38BDF8]" aria-hidden="true" />
          <h2 className="font-['Manrope'] text-xl font-bold text-[#F8FAFC]">
            Configurador de requisitos
          </h2>
          {evaluation.requiresEngineeringReview && (
            <span className="inline-flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-300">
              <Wrench className="h-3 w-3" aria-hidden="true" />
              Revisión de ingeniería requerida
            </span>
          )}
        </div>
        {schema.disclaimer && (
          <p className="rounded-md border border-[#1E3249] bg-[#07111C] p-3 text-xs leading-relaxed text-[#CBD5E1]">
            {schema.disclaimer}
          </p>
        )}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-8">
          {groupedParameters.map(([groupName, params]) => (
            <div key={groupName} className="space-y-4">
              <h3 className="border-b border-[#1E3249] pb-2 font-['Manrope'] text-sm font-semibold text-[#38BDF8]">
                {groupName}
              </h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {params.map((pState) => (
                  <div
                    key={pState.definition.id}
                    className={
                      pState.definition.type === 'multi_select' || pState.definition.isSafetyParameter
                        ? 'sm:col-span-2'
                        : ''
                    }
                  >
                    <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-[#E2E8F0]">
                      {pState.definition.isSafetyParameter && (
                        <ShieldAlert className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                      )}
                      <span>{pState.definition.name}</span>
                      {pState.required && <span className="text-[#38BDF8]">*</span>}
                    </label>
                    {pState.definition.description && (
                      <p className="mb-1.5 text-[11px] leading-relaxed text-[#94A3B8]">
                        {pState.definition.description}
                      </p>
                    )}
                    {renderControl(
                      pState.definition,
                      pState.effectiveValue,
                      pState.enabled,
                      pState.disabledOptionValues
                    )}
                    {(showErrors || pState.effectiveValue !== undefined) && pState.error && (
                      <p className="mt-1 text-[11px] text-rose-300">{pState.error}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}

          {(optionalAccessories.length > 0 || optionalServices.length > 0) && (
            <div className="space-y-4 border-t border-[#1E3249] pt-6">
              {optionalAccessories.length > 0 && (
                <div>
                  <h3 className="font-['Manrope'] text-sm font-semibold text-[#F8FAFC]">
                    Accesorios opcionales
                  </h3>
                  <div className="mt-2 space-y-2">
                    {optionalAccessories.map((acc) => {
                      const isRequired = evaluation.requiredAccessoryIds.includes(acc.id);
                      const checked = isRequired || selectedAccessories.includes(acc.id);
                      return (
                        <label
                          key={acc.id}
                          className="flex cursor-pointer items-center justify-between gap-3 rounded-md border border-[#1E3249] bg-[#07111C] p-3 text-xs text-[#CBD5E1]"
                        >
                          <span className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={isRequired}
                              onChange={() =>
                                toggleList(selectedAccessories, acc.id, setSelectedAccessories)
                              }
                              className="h-3.5 w-3.5 accent-[#0284C7]"
                            />
                            <span>
                              {acc.name}
                              {isRequired ? ' (requerido por regla)' : ''}
                            </span>
                          </span>
                          <span className="font-['IBM_Plex_Mono'] text-[#F1F5F9]">
                            {acc.basePriceMXN !== null ? formatMXN(acc.basePriceMXN) : 'Bajo cotización'}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              {optionalServices.length > 0 && (
                <div>
                  <h3 className="font-['Manrope'] text-sm font-semibold text-[#F8FAFC]">
                    Servicios adicionales opcionales
                  </h3>
                  <div className="mt-2 space-y-2">
                    {optionalServices.map((srv) => (
                      <label
                        key={srv.id}
                        className="flex cursor-pointer items-center justify-between gap-3 rounded-md border border-[#1E3249] bg-[#07111C] p-3 text-xs text-[#CBD5E1]"
                      >
                        <span className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={selectedServices.includes(srv.id)}
                            onChange={() =>
                              toggleList(selectedServices, srv.id, setSelectedServices)
                            }
                            className="h-3.5 w-3.5 accent-[#0284C7]"
                          />
                          <span>{srv.title}</span>
                        </span>
                        <span className="font-['IBM_Plex_Mono'] text-[#F1F5F9]">
                          {srv.indicativeRateMXN > 0 ? formatMXN(srv.indicativeRateMXN) : 'A medida'}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {(evaluation.errors.length > 0 && showErrors) ||
          evaluation.warnings.length > 0 ||
          evaluation.infos.length > 0 ||
          evaluation.engineeringReviews.length > 0 ? (
            <div className="space-y-2 border-t border-[#1E3249] pt-5">
              {showErrors &&
                evaluation.errors.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-start gap-2 rounded-md border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      <strong>Error de configuración:</strong> {m.message}
                    </span>
                  </div>
                ))}
              {evaluation.engineeringReviews.map((m) => (
                <div
                  key={m.id}
                  className="flex items-start gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200"
                >
                  <Wrench className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    <strong>Revisión de ingeniería requerida:</strong> {m.message}
                  </span>
                </div>
              ))}
              {evaluation.warnings.map((m) => (
                <div
                  key={m.id}
                  className="flex items-start gap-2 rounded-md border border-orange-500/40 bg-orange-500/10 p-3 text-xs text-orange-200"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    <strong>Advertencia técnica:</strong> {m.message}
                  </span>
                </div>
              ))}
              {evaluation.infos.map((m) => (
                <div
                  key={m.id}
                  className="flex items-start gap-2 rounded-md border border-sky-500/30 bg-sky-500/10 p-3 text-xs text-sky-200"
                >
                  <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{m.message}</span>
                </div>
              ))}
            </div>
          ) : null}
        </div>

        <div className="lg:col-span-4">
          <div className="sticky top-24 space-y-4 rounded-lg border border-[#1E3249] bg-[#07111C] p-5">
            <div className="border-b border-[#1E3249] pb-3">
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#94A3B8]">
                Estimación comercial
              </p>
              <p className="mt-1 font-['Manrope'] text-lg font-bold text-[#F8FAFC]">
                {estimate.mode === 'request_quote'
                  ? 'Solicitar cotización'
                  : `${formatMXN(estimate.total ?? 0)} ${estimate.currency}`}
              </p>
              <p className="mt-1 text-[11px] text-[#94A3B8]">{estimate.displayLabel}</p>
            </div>

            <div>
              <span className="text-xs text-[#CBD5E1]">Cantidad ({product.unit})</span>
              <div className="mt-1.5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(product.minOrderQty ?? 1, q - 1))}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded border border-[#2A425E] text-[#F1F5F9] hover:border-[#38BDF8]"
                  aria-label="Reducir cantidad"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-10 text-center font-['IBM_Plex_Mono'] text-sm text-[#F8FAFC] tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded border border-[#2A425E] text-[#F1F5F9] hover:border-[#38BDF8]"
                  aria-label="Aumentar cantidad"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {(schema.pricing?.authorizedDiscounts?.length ?? 0) > 0 && (
              <div>
                <label className="text-[11px] text-[#94A3B8]">Código de descuento autorizado</label>
                <input
                  type="text"
                  value={discountCode}
                  onChange={(e) => setDiscountCode(e.target.value)}
                  placeholder="Opcional"
                  className="mt-1 w-full rounded-md border border-[#1E3249] bg-[#0D1B2A] px-3 py-1.5 text-xs text-[#F1F5F9]"
                />
              </div>
            )}

            {estimate.lines.length > 0 && (
              <ul className="space-y-1.5 border-t border-[#1E3249] pt-3 text-xs">
                {estimate.lines.map((line) => (
                  <li key={line.id} className="flex justify-between gap-2 text-[#CBD5E1]">
                    <span className="truncate">{line.label}</span>
                    <span className="shrink-0 font-['IBM_Plex_Mono'] tabular-nums text-[#F1F5F9]">
                      {line.subtotal !== null ? formatMXN(line.subtotal) : 'Cotizar'}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <div className="rounded-md border border-[#1E3249] bg-[#0D1B2A] p-3 text-[11px] text-[#94A3B8]">
              {evaluation.isValid ? (
                <p className="flex items-center gap-1.5 text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Requisitos mínimos completos (no implica certificación eléctrica automática).
                </p>
              ) : (
                <p className="flex items-center gap-1.5 text-[#CBD5E1]">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#38BDF8]" aria-hidden="true" />
                  Completa los parámetros obligatorios ({evaluation.errors.length} pendiente(s)).
                </p>
              )}
            </div>

            {onAddConfiguredToQuote && (
              <button
                type="button"
                onClick={handleSubmit}
                className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-[#0284C7] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0369A1]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                {estimate.mode === 'request_quote'
                  ? 'Agregar solicitud al cotizador'
                  : 'Agregar configuración al cotizador'}
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
