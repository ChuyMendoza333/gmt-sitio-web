import { Plus, Trash2 } from 'lucide-react';
import {
  createInternalDocumentId,
  type ProductCurrency,
  type QuoteAdditionalCost,
  type QuoteDiscountMode,
  type QuoteDiscountSpec,
  type QuoteLineItem,
} from '@gmt/core';

interface QuotePricingEditorProps {
  currency: ProductCurrency;
  lines: QuoteLineItem[];
  additionalCosts: QuoteAdditionalCost[];
  globalDiscount?: QuoteDiscountSpec;
  disabled?: boolean;
  onChangeLines: (next: QuoteLineItem[]) => void;
  onChangeAdditionalCosts: (next: QuoteAdditionalCost[]) => void;
  onChangeGlobalDiscount: (next?: QuoteDiscountSpec) => void;
}

export function QuotePricingEditor({
  currency,
  lines,
  additionalCosts,
  globalDiscount,
  disabled = false,
  onChangeLines,
  onChangeAdditionalCosts,
  onChangeGlobalDiscount,
}: QuotePricingEditorProps) {
  const inputClass =
    'h-8 rounded border border-[#26405D] bg-[#07111C] px-2 text-xs text-[#F1F5F9] focus:border-[#38BDF8] disabled:opacity-50';

  const updateLine = (id: string, patch: Partial<QuoteLineItem>) => {
    onChangeLines(lines.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="mb-2 text-xs font-semibold text-[#F8FAFC]">
          Autorización de precios y descuentos por partida ({currency})
        </p>
        <p className="mb-3 text-[11px] text-[#94A3B8]">
          Deja el precio vacío para mantener la partida como <strong className="text-[#CBD5E1]">pendiente</strong>. Escribe <code className="font-['IBM_Plex_Mono']">0</code> únicamente si el precio cero está autorizado.
        </p>

        <div className="overflow-x-auto rounded-md border border-[#1E3249]">
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead className="border-b border-[#1E3249] bg-[#07111C] text-[11px] text-[#94A3B8]">
              <tr>
                <th className="px-3 py-2 font-medium">Partida</th>
                <th className="px-3 py-2 font-medium">Cant.</th>
                <th className="px-3 py-2 font-medium">Precio unit. ({currency})</th>
                <th className="px-3 py-2 font-medium">Descuento</th>
                <th className="px-3 py-2 font-medium">Origen</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E3249] bg-[#0D1B2A]">
              {lines.map((line) => (
                <tr key={line.id}>
                  <td className="px-3 py-2.5">
                    <p className="font-medium text-[#F1F5F9]">{line.title}</p>
                    {line.sku && (
                      <p className="font-['IBM_Plex_Mono'] text-[10px] text-[#94A3B8]">
                        {line.sku}
                      </p>
                    )}
                  </td>
                  <td className="px-3 py-2.5">
                    <input
                      type="number"
                      min={1}
                      step={1}
                      disabled={disabled}
                      value={line.quantity}
                      onChange={(e) =>
                        updateLine(line.id, {
                          quantity: Math.max(1, Math.floor(Number(e.target.value) || 1)),
                        })
                      }
                      className={`${inputClass} w-16 tabular-nums`}
                    />
                  </td>
                  <td className="px-3 py-2.5">
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      disabled={disabled}
                      placeholder="Pendiente"
                      value={line.unitPrice === null ? '' : String(line.unitPrice)}
                      onChange={(e) => {
                        const raw = e.target.value.trim();
                        if (raw === '') {
                          updateLine(line.id, { unitPrice: null, priceSource: 'pending' });
                        } else {
                          const num = Number(raw);
                          if (Number.isFinite(num) && num >= 0) {
                            updateLine(line.id, {
                              unitPrice: num,
                              priceSource: 'manual_authorized',
                            });
                          }
                        }
                      }}
                      className={`${inputClass} w-28 tabular-nums`}
                    />
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-1.5">
                      <select
                        disabled={disabled}
                        value={line.discount?.mode ?? 'percent'}
                        onChange={(e) =>
                          updateLine(line.id, {
                            discount: {
                              mode: e.target.value as QuoteDiscountMode,
                              value: line.discount?.value ?? 0,
                            },
                          })
                        }
                        className={`${inputClass} w-16`}
                      >
                        <option value="percent">%</option>
                        <option value="fixed">{currency}</option>
                      </select>
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        disabled={disabled}
                        value={line.discount?.value ? String(line.discount.value) : ''}
                        placeholder="0"
                        onChange={(e) => {
                          const raw = e.target.value.trim();
                          const val = raw === '' ? 0 : Number(raw);
                          if (Number.isFinite(val) && val >= 0) {
                            updateLine(line.id, {
                              discount:
                                val === 0
                                  ? undefined
                                  : {
                                      mode: line.discount?.mode ?? 'percent',
                                      value: val,
                                    },
                            });
                          }
                        }}
                        className={`${inputClass} w-20 tabular-nums`}
                      />
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-[11px] text-[#94A3B8]">
                    {line.priceSource === 'manual_authorized'
                      ? 'Autorizado'
                      : line.priceSource === 'pending'
                        ? 'Pendiente'
                        : line.priceSource === 'configured'
                          ? 'Configurado'
                          : line.priceSource === 'service'
                            ? 'Servicio'
                            : 'Catálogo'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-md border border-[#1E3249] bg-[#07111C] p-4">
        <p className="text-xs font-semibold text-[#F8FAFC]">Descuento global autorizado</p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <select
            disabled={disabled}
            value={globalDiscount?.mode ?? 'percent'}
            onChange={(e) =>
              onChangeGlobalDiscount({
                mode: e.target.value as QuoteDiscountMode,
                value: globalDiscount?.value ?? 0,
                label: globalDiscount?.label,
              })
            }
            className={inputClass}
          >
            <option value="percent">Porcentaje (%)</option>
            <option value="fixed">Monto fijo ({currency})</option>
          </select>
          <input
            type="number"
            min={0}
            step="0.01"
            disabled={disabled}
            placeholder="0"
            value={globalDiscount?.value ? String(globalDiscount.value) : ''}
            onChange={(e) => {
              const raw = e.target.value.trim();
              const val = raw === '' ? 0 : Number(raw);
              if (val === 0) {
                onChangeGlobalDiscount(undefined);
              } else if (Number.isFinite(val) && val > 0) {
                onChangeGlobalDiscount({
                  mode: globalDiscount?.mode ?? 'percent',
                  value: val,
                  label: globalDiscount?.label,
                });
              }
            }}
            className={`${inputClass} w-28 tabular-nums`}
          />
          <input
            type="text"
            disabled={disabled}
            placeholder="Motivo / etiqueta opcional"
            value={globalDiscount?.label ?? ''}
            onChange={(e) => {
              if (!globalDiscount) return;
              onChangeGlobalDiscount({ ...globalDiscount, label: e.target.value });
            }}
            className={`${inputClass} min-w-[200px] flex-1`}
          />
        </div>
      </div>

      <div className="rounded-md border border-[#1E3249] bg-[#07111C] p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-[#F8FAFC]">Costos adicionales</p>
          <button
            type="button"
            disabled={disabled}
            onClick={() =>
              onChangeAdditionalCosts([
                ...additionalCosts,
                {
                  id: createInternalDocumentId('cost'),
                  label: 'Flete / maniobras / puesta en marcha',
                  amount: null,
                  isTaxable: true,
                },
              ])
            }
            className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#2A425E] px-2.5 py-1 text-[11px] font-medium text-[#CBD5E1] hover:border-[#38BDF8] disabled:opacity-50"
          >
            <Plus className="h-3 w-3" aria-hidden="true" />
            Agregar costo
          </button>
        </div>

        {additionalCosts.length === 0 ? (
          <p className="mt-2 text-[11px] text-[#94A3B8]">Sin costos adicionales registrados.</p>
        ) : (
          <div className="mt-3 space-y-2">
            {additionalCosts.map((cost) => (
              <div key={cost.id} className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  disabled={disabled}
                  value={cost.label}
                  onChange={(e) =>
                    onChangeAdditionalCosts(
                      additionalCosts.map((c) =>
                        c.id === cost.id ? { ...c, label: e.target.value } : c
                      )
                    )
                  }
                  className={`${inputClass} min-w-[200px] flex-1`}
                />
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  disabled={disabled}
                  placeholder="Pendiente"
                  value={cost.amount === null ? '' : String(cost.amount)}
                  onChange={(e) => {
                    const raw = e.target.value.trim();
                    onChangeAdditionalCosts(
                      additionalCosts.map((c) =>
                        c.id === cost.id
                          ? {
                              ...c,
                              amount:
                                raw === ''
                                  ? null
                                  : Number.isFinite(Number(raw)) && Number(raw) >= 0
                                    ? Number(raw)
                                    : c.amount,
                            }
                          : c
                      )
                    );
                  }}
                  className={`${inputClass} w-28 tabular-nums`}
                />
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() =>
                    onChangeAdditionalCosts(additionalCosts.filter((c) => c.id !== cost.id))
                  }
                  aria-label="Eliminar costo adicional"
                  className="cursor-pointer rounded p-1 text-[#94A3B8] hover:text-[#F87171] disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
