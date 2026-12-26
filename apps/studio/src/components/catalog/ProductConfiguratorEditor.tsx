import { useMemo, useState } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Plus, Trash2, Wrench } from 'lucide-react';
import {
  CONFIG_CONDITION_OPERATOR_LABELS,
  CONFIG_PARAMETER_TYPE_LABELS,
  CONFIG_RULE_SEVERITY_LABELS,
  CONFIG_RULE_TYPE_LABELS,
  createMotorControlPanelTemplate,
} from '@gmt/content';
import {
  createId,
  validateConfigurationSchema,
  type AuthorizedDiscount,
  type CatalogItem,
  type ConfigConditionLeaf,
  type ConfigConditionOperator,
  type ConfigParameterDefinition,
  type ConfigParameterType,
  type ConfigRuleDefinition,
  type ConfigRuleSeverity,
  type ConfigRuleType,
  type ProductConfigurationSchema,
  type QuantityPriceTier,
  type ServiceItem,
} from '@gmt/core';

interface ProductConfiguratorEditorProps {
  schema?: ProductConfigurationSchema;
  catalog: CatalogItem[];
  services: ServiceItem[];
  onChange: (next: ProductConfigurationSchema | undefined) => void;
}

export function ProductConfiguratorEditor({
  schema,
  catalog,
  services,
  onChange,
}: ProductConfiguratorEditorProps) {
  const [section, setSection] = useState<'params' | 'rules' | 'pricing'>('params');

  const report = useMemo(() => {
    if (!schema) return null;
    return validateConfigurationSchema(schema, catalog);
  }, [schema, catalog]);

  if (!schema) {
    return (
      <div className="space-y-4 rounded-lg border border-[#1E3249] bg-[#07111C] p-6 text-center">
        <p className="text-sm text-[#CBD5E1]">
          Este producto aún no tiene un esquema de configuración activo.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => onChange(createMotorControlPanelTemplate())}
            className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-[#0284C7] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0369A1]"
          >
            <Wrench className="h-4 w-4" />
            Cargar plantilla: Tablero de control de motores
          </button>
          <button
            type="button"
            onClick={() =>
              onChange({
                version: 1,
                parameters: [],
                rules: [],
                pricing: {
                  useBasePrice: true,
                  quantityTiers: [],
                  authorizedDiscounts: [],
                  optionalAccessoryIds: [],
                  optionalServiceIds: [],
                },
              })
            }
            className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-[#2A425E] px-4 py-2 text-xs font-semibold text-[#F1F5F9] hover:border-[#38BDF8]"
          >
            <Plus className="h-4 w-4" />
            Crear configurador en blanco
          </button>
        </div>
      </div>
    );
  }

  const updateParam = (id: string, patch: Partial<ConfigParameterDefinition>) => {
    onChange({
      ...schema,
      parameters: schema.parameters.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    });
  };

  const addParam = () => {
    const idx = schema.parameters.length + 1;
    onChange({
      ...schema,
      parameters: [
        ...schema.parameters,
        {
          id: createId('param'),
          name: `Parámetro ${idx}`,
          type: 'text',
          required: false,
          group: 'General',
          order: idx,
        },
      ],
    });
  };

  const addRule = () => {
    const firstParam = schema.parameters[0]?.id ?? '';
    const newRule: ConfigRuleDefinition = {
      id: createId('rule'),
      name: `Regla ${schema.rules.length + 1}`,
      type: 'show_warning',
      severity: 'warning',
      enabled: true,
      order: schema.rules.length + 1,
      condition: {
        kind: 'leaf',
        parameterId: firstParam,
        operator: 'exists',
      },
      message: '',
    };
    onChange({ ...schema, rules: [...schema.rules, newRule] });
  };

  const updateRule = (id: string, patch: Partial<ConfigRuleDefinition>) => {
    onChange({
      ...schema,
      rules: schema.rules.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    });
  };

  const updateRuleLeafCondition = (rule: ConfigRuleDefinition, patch: Partial<ConfigConditionLeaf>) => {
    if (rule.condition.kind === 'leaf') {
      updateRule(rule.id, { condition: { ...rule.condition, ...patch } });
    }
  };

  const pricing = schema.pricing ?? {
    useBasePrice: true,
    quantityTiers: [],
    authorizedDiscounts: [],
    optionalAccessoryIds: [],
    optionalServiceIds: [],
  };

  const updatePricing = (patch: Partial<NonNullable<ProductConfigurationSchema['pricing']>>) => {
    onChange({ ...schema, pricing: { ...pricing, ...patch } });
  };

  const toggleId = (list: string[] | undefined, id: string) => {
    const arr = list ?? [];
    return arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id];
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#1E3249] bg-[#07111C] p-4">
        <div className="flex flex-wrap gap-2">
          {(['params', 'rules', 'pricing'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setSection(tab)}
              className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                section === tab ? 'bg-[#0284C7] text-white' : 'text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              {tab === 'params'
                ? `Parámetros (${schema.parameters.length})`
                : tab === 'rules'
                  ? `Reglas (${schema.rules.length})`
                  : 'Motor comercial'}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => onChange(undefined)}
          className="cursor-pointer text-xs text-rose-300 hover:underline"
        >
          Desactivar configurador
        </button>
      </div>

      {report && (
        <div className="space-y-2">
          {report.errors.length === 0 && report.warnings.length === 0 ? (
            <p className="flex items-center gap-2 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              Esquema válido: sin dependencias circulares ni referencias rotas.
            </p>
          ) : (
            <>
              {report.errors.map((err, i) => (
                <p
                  key={`cfg-e-${i}`}
                  className="flex items-start gap-2 rounded-md border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200"
                >
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  {err}
                </p>
              ))}
              {report.warnings.map((w, i) => (
                <p
                  key={`cfg-w-${i}`}
                  className="flex items-start gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200"
                >
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  {w}
                </p>
              ))}
            </>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 rounded-lg border border-[#1E3249] bg-[#07111C] p-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="text-[11px] text-[#94A3B8]">Aviso técnico del configurador</label>
          <textarea
            rows={2}
            value={schema.disclaimer ?? ''}
            onChange={(e) => onChange({ ...schema, disclaimer: e.target.value })}
            className="mt-1 w-full rounded border border-[#1E3249] bg-[#0D1B2A] px-3 py-1.5 text-xs text-[#F1F5F9]"
          />
        </div>
        <label className="flex items-center gap-2 text-xs text-[#CBD5E1]">
          <input
            type="checkbox"
            checked={Boolean(schema.alwaysRequiresEngineeringReview)}
            onChange={(e) =>
              onChange({ ...schema, alwaysRequiresEngineeringReview: e.target.checked })
            }
            className="h-3.5 w-3.5 accent-[#0284C7]"
          />
          Toda configuración requiere revisión de ingeniería
        </label>
      </div>

      {section === 'params' && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={addParam}
              className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-[#0284C7] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0369A1]"
            >
              <Plus className="h-3.5 w-3.5" /> Nuevo parámetro
            </button>
          </div>
          {schema.parameters.map((p) => (
            <div key={p.id} className="space-y-3 rounded-lg border border-[#1E3249] bg-[#07111C] p-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <div>
                  <label className="text-[11px] text-[#94A3B8]">ID estable</label>
                  <input
                    type="text"
                    value={p.id}
                    onChange={(e) => updateParam(p.id, { id: e.target.value.trim() })}
                    className="mt-1 w-full rounded border border-[#1E3249] bg-[#0D1B2A] px-2.5 py-1.5 font-['IBM_Plex_Mono'] text-xs text-[#F1F5F9]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-[11px] text-[#94A3B8]">Nombre</label>
                  <input
                    type="text"
                    value={p.name}
                    onChange={(e) => updateParam(p.id, { name: e.target.value })}
                    className="mt-1 w-full rounded border border-[#1E3249] bg-[#0D1B2A] px-2.5 py-1.5 text-xs text-[#F1F5F9]"
                  />
                </div>
                <div className="flex items-end justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...schema,
                        parameters: schema.parameters.filter((x) => x.id !== p.id),
                      })
                    }
                    className="inline-flex cursor-pointer items-center gap-1 rounded border border-rose-500/30 px-2.5 py-1.5 text-xs text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Quitar
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <div>
                  <label className="text-[11px] text-[#94A3B8]">Tipo</label>
                  <select
                    value={p.type}
                    onChange={(e) =>
                      updateParam(p.id, { type: e.target.value as ConfigParameterType })
                    }
                    className="mt-1 w-full rounded border border-[#1E3249] bg-[#0D1B2A] px-2.5 py-1.5 text-xs text-[#F1F5F9]"
                  >
                    {(Object.keys(CONFIG_PARAMETER_TYPE_LABELS) as ConfigParameterType[]).map(
                      (t) => (
                        <option key={t} value={t}>
                          {CONFIG_PARAMETER_TYPE_LABELS[t]}
                        </option>
                      )
                    )}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] text-[#94A3B8]">Grupo / sección</label>
                  <input
                    type="text"
                    value={p.group}
                    onChange={(e) => updateParam(p.id, { group: e.target.value })}
                    className="mt-1 w-full rounded border border-[#1E3249] bg-[#0D1B2A] px-2.5 py-1.5 text-xs text-[#F1F5F9]"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-[#94A3B8]">Unidad (opcional)</label>
                  <input
                    type="text"
                    value={p.unit ?? ''}
                    onChange={(e) => updateParam(p.id, { unit: e.target.value || undefined })}
                    className="mt-1 w-full rounded border border-[#1E3249] bg-[#0D1B2A] px-2.5 py-1.5 text-xs text-[#F1F5F9]"
                  />
                </div>
                <div className="flex flex-col justify-end gap-1 pb-1 text-xs text-[#CBD5E1]">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={p.required}
                      onChange={(e) => updateParam(p.id, { required: e.target.checked })}
                      className="h-3.5 w-3.5 accent-[#0284C7]"
                    />
                    Obligatorio
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={Boolean(p.isSafetyParameter)}
                      onChange={(e) => updateParam(p.id, { isSafetyParameter: e.target.checked })}
                      className="h-3.5 w-3.5 accent-amber-500"
                    />
                    Parámetro de seguridad
                  </label>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {section === 'rules' && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={addRule}
              className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-[#0284C7] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0369A1]"
            >
              <Plus className="h-3.5 w-3.5" /> Nueva regla declarativa
            </button>
          </div>
          {schema.rules.map((r) => (
            <div key={r.id} className="space-y-3 rounded-lg border border-[#1E3249] bg-[#07111C] p-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <div className="sm:col-span-2">
                  <label className="text-[11px] text-[#94A3B8]">Nombre de regla</label>
                  <input
                    type="text"
                    value={r.name}
                    onChange={(e) => updateRule(r.id, { name: e.target.value })}
                    className="mt-1 w-full rounded border border-[#1E3249] bg-[#0D1B2A] px-2.5 py-1.5 text-xs text-[#F1F5F9]"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-[#94A3B8]">Tipo de regla</label>
                  <select
                    value={r.type}
                    onChange={(e) => updateRule(r.id, { type: e.target.value as ConfigRuleType })}
                    className="mt-1 w-full rounded border border-[#1E3249] bg-[#0D1B2A] px-2.5 py-1.5 text-xs text-[#F1F5F9]"
                  >
                    {(Object.keys(CONFIG_RULE_TYPE_LABELS) as ConfigRuleType[]).map((rt) => (
                      <option key={rt} value={rt}>
                        {CONFIG_RULE_TYPE_LABELS[rt]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-end justify-between gap-2">
                  <label className="flex items-center gap-1.5 pb-1.5 text-xs text-[#CBD5E1]">
                    <input
                      type="checkbox"
                      checked={r.enabled}
                      onChange={(e) => updateRule(r.id, { enabled: e.target.checked })}
                      className="h-3.5 w-3.5 accent-[#0284C7]"
                    />
                    Activa
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({ ...schema, rules: schema.rules.filter((x) => x.id !== r.id) })
                    }
                    className="cursor-pointer rounded border border-rose-500/30 p-1.5 text-rose-300"
                    aria-label="Eliminar regla"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {r.condition.kind === 'leaf' ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="text-[11px] text-[#94A3B8]">Si el parámetro</label>
                    <select
                      value={r.condition.parameterId}
                      onChange={(e) => updateRuleLeafCondition(r, { parameterId: e.target.value })}
                      className="mt-1 w-full rounded border border-[#1E3249] bg-[#0D1B2A] px-2.5 py-1.5 text-xs text-[#F1F5F9]"
                    >
                      <option value="">Selecciona…</option>
                      {schema.parameters.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] text-[#94A3B8]">Operador</label>
                    <select
                      value={r.condition.operator}
                      onChange={(e) =>
                        updateRuleLeafCondition(r, {
                          operator: e.target.value as ConfigConditionOperator,
                        })
                      }
                      className="mt-1 w-full rounded border border-[#1E3249] bg-[#0D1B2A] px-2.5 py-1.5 text-xs text-[#F1F5F9]"
                    >
                      {(
                        Object.keys(CONFIG_CONDITION_OPERATOR_LABELS) as ConfigConditionOperator[]
                      ).map((op) => (
                        <option key={op} value={op}>
                          {CONFIG_CONDITION_OPERATOR_LABELS[op]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] text-[#94A3B8]">Valor esperado</label>
                    <input
                      type="text"
                      value={
                        r.condition.value === undefined
                          ? ''
                          : Array.isArray(r.condition.value)
                            ? r.condition.value.join(', ')
                            : String(r.condition.value)
                      }
                      onChange={(e) => {
                        const raw = e.target.value;
                        const isSetOp =
                          r.condition.kind === 'leaf' &&
                          (r.condition.operator === 'in' || r.condition.operator === 'not_in');
                        updateRuleLeafCondition(r, {
                          value: isSetOp ? raw.split(',').map((s) => s.trim()).filter(Boolean) : raw,
                        });
                      }}
                      className="mt-1 w-full rounded border border-[#1E3249] bg-[#0D1B2A] px-2.5 py-1.5 text-xs text-[#F1F5F9]"
                    />
                  </div>
                </div>
              ) : (
                <p className="rounded border border-[#1E3249] bg-[#0D1B2A] px-3 py-2 text-[11px] text-[#94A3B8]">
                  Condición compuesta ({r.condition.combinator}) con {r.condition.conditions.length} subcondiciones declarativas.
                </p>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="text-[11px] text-[#94A3B8]">Severidad</label>
                  <select
                    value={r.severity ?? 'warning'}
                    onChange={(e) =>
                      updateRule(r.id, { severity: e.target.value as ConfigRuleSeverity })
                    }
                    className="mt-1 w-full rounded border border-[#1E3249] bg-[#0D1B2A] px-2.5 py-1.5 text-xs text-[#F1F5F9]"
                  >
                    {(Object.keys(CONFIG_RULE_SEVERITY_LABELS) as ConfigRuleSeverity[]).map(
                      (sev) => (
                        <option key={sev} value={sev}>
                          {CONFIG_RULE_SEVERITY_LABELS[sev]}
                        </option>
                      )
                    )}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="text-[11px] text-[#94A3B8]">Mensaje al usuario</label>
                  <input
                    type="text"
                    value={r.message ?? ''}
                    onChange={(e) => updateRule(r.id, { message: e.target.value })}
                    className="mt-1 w-full rounded border border-[#1E3249] bg-[#0D1B2A] px-2.5 py-1.5 text-xs text-[#F1F5F9]"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {section === 'pricing' && (
        <div className="space-y-5 rounded-lg border border-[#1E3249] bg-[#07111C] p-4">
          <label className="flex items-center gap-2 text-xs text-[#CBD5E1]">
            <input
              type="checkbox"
              checked={pricing.useBasePrice}
              onChange={(e) => updatePricing({ useBasePrice: e.target.checked })}
              className="h-3.5 w-3.5 accent-[#0284C7]"
            />
            Usar precio base del producto o variante seleccionada
          </label>

          <div>
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold text-[#F1F5F9]">Precios por cantidad</h4>
              <button
                type="button"
                onClick={() => {
                  const next: QuantityPriceTier[] = [
                    ...(pricing.quantityTiers ?? []),
                    { minQty: 5, unitPrice: 0 },
                  ];
                  updatePricing({ quantityTiers: next });
                }}
                className="cursor-pointer text-xs text-[#38BDF8] hover:underline"
              >
                + Agregar escalón
              </button>
            </div>
            <div className="mt-2 space-y-2">
              {(pricing.quantityTiers ?? []).map((tier, idx) => (
                <div key={idx} className="flex flex-wrap items-center gap-2 text-xs">
                  <input
                    type="number"
                    min={1}
                    value={tier.minQty}
                    onChange={(e) => {
                      const next = [...(pricing.quantityTiers ?? [])];
                      next[idx] = { ...tier, minQty: Number(e.target.value) };
                      updatePricing({ quantityTiers: next });
                    }}
                    placeholder="Mín."
                    className="w-24 rounded border border-[#1E3249] bg-[#0D1B2A] px-2 py-1 text-[#F1F5F9]"
                  />
                  <input
                    type="number"
                    min={0}
                    value={tier.unitPrice}
                    onChange={(e) => {
                      const next = [...(pricing.quantityTiers ?? [])];
                      next[idx] = { ...tier, unitPrice: Number(e.target.value) };
                      updatePricing({ quantityTiers: next });
                    }}
                    placeholder="Precio unitario"
                    className="w-36 rounded border border-[#1E3249] bg-[#0D1B2A] px-2 py-1 text-[#F1F5F9]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updatePricing({
                        quantityTiers: (pricing.quantityTiers ?? []).filter((_, i) => i !== idx),
                      })
                    }
                    className="cursor-pointer text-rose-300"
                  >
                    Quitar
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold text-[#F1F5F9]">Descuentos autorizados</h4>
              <button
                type="button"
                onClick={() => {
                  const next: AuthorizedDiscount[] = [
                    ...(pricing.authorizedDiscounts ?? []),
                    {
                      id: createId('disc'),
                      code: 'PROMO',
                      label: 'Descuento autorizado',
                      mode: 'percent',
                      amount: 5,
                      active: true,
                    },
                  ];
                  updatePricing({ authorizedDiscounts: next });
                }}
                className="cursor-pointer text-xs text-[#38BDF8] hover:underline"
              >
                + Agregar descuento
              </button>
            </div>
            <div className="mt-2 space-y-2">
              {(pricing.authorizedDiscounts ?? []).map((disc) => (
                <div key={disc.id} className="flex flex-wrap items-center gap-2 text-xs">
                  <input
                    type="text"
                    value={disc.code}
                    onChange={(e) =>
                      updatePricing({
                        authorizedDiscounts: (pricing.authorizedDiscounts ?? []).map((d) =>
                          d.id === disc.id ? { ...d, code: e.target.value } : d
                        ),
                      })
                    }
                    className="w-28 rounded border border-[#1E3249] bg-[#0D1B2A] px-2 py-1 font-['IBM_Plex_Mono'] text-[#F1F5F9]"
                  />
                  <input
                    type="text"
                    value={disc.label}
                    onChange={(e) =>
                      updatePricing({
                        authorizedDiscounts: (pricing.authorizedDiscounts ?? []).map((d) =>
                          d.id === disc.id ? { ...d, label: e.target.value } : d
                        ),
                      })
                    }
                    className="flex-1 rounded border border-[#1E3249] bg-[#0D1B2A] px-2 py-1 text-[#F1F5F9]"
                  />
                  <input
                    type="number"
                    min={0}
                    value={disc.amount}
                    onChange={(e) =>
                      updatePricing({
                        authorizedDiscounts: (pricing.authorizedDiscounts ?? []).map((d) =>
                          d.id === disc.id ? { ...d, amount: Number(e.target.value) } : d
                        ),
                      })
                    }
                    className="w-20 rounded border border-[#1E3249] bg-[#0D1B2A] px-2 py-1 text-[#F1F5F9]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updatePricing({
                        authorizedDiscounts: (pricing.authorizedDiscounts ?? []).filter(
                          (d) => d.id !== disc.id
                        ),
                      })
                    }
                    className="cursor-pointer text-rose-300"
                  >
                    Quitar
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <h4 className="mb-2 text-xs font-semibold text-[#F1F5F9]">Accesorios opcionales</h4>
              <div className="max-h-40 space-y-1 overflow-y-auto rounded border border-[#1E3249] bg-[#0D1B2A] p-2">
                {catalog.map((c) => (
                  <label key={c.id} className="flex cursor-pointer items-center gap-2 text-xs text-[#CBD5E1]">
                    <input
                      type="checkbox"
                      checked={(pricing.optionalAccessoryIds ?? []).includes(c.id)}
                      onChange={() =>
                        updatePricing({
                          optionalAccessoryIds: toggleId(pricing.optionalAccessoryIds, c.id),
                        })
                      }
                      className="h-3.5 w-3.5 accent-[#0284C7]"
                    />
                    <span className="truncate">{c.name}</span>
                  </label>
                ))}
              </div>
            </div>
            <div>
              <h4 className="mb-2 text-xs font-semibold text-[#F1F5F9]">Servicios adicionales</h4>
              <div className="max-h-40 space-y-1 overflow-y-auto rounded border border-[#1E3249] bg-[#0D1B2A] p-2">
                {services.map((s) => (
                  <label key={s.id} className="flex cursor-pointer items-center gap-2 text-xs text-[#CBD5E1]">
                    <input
                      type="checkbox"
                      checked={(pricing.optionalServiceIds ?? []).includes(s.id)}
                      onChange={() =>
                        updatePricing({
                          optionalServiceIds: toggleId(pricing.optionalServiceIds, s.id),
                        })
                      }
                      className="h-3.5 w-3.5 accent-[#0284C7]"
                    />
                    <span className="truncate">{s.title}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
