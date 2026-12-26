import type { ProductCurrency, QuoteCommercialConditions } from '@gmt/core';

interface QuoteConditionsEditorProps {
  value: QuoteCommercialConditions;
  disabled?: boolean;
  onChange: (next: QuoteCommercialConditions) => void;
}

export function QuoteConditionsEditor({
  value,
  disabled = false,
  onChange,
}: QuoteConditionsEditorProps) {
  const inputClass =
    'mt-1 h-9 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 text-xs text-[#F1F5F9] placeholder:text-[#64748B] focus:border-[#38BDF8] disabled:opacity-50';
  const textareaClass =
    'mt-1 w-full rounded-md border border-[#26405D] bg-[#07111C] p-2.5 text-xs text-[#F1F5F9] placeholder:text-[#64748B] focus:border-[#38BDF8] disabled:opacity-50';

  const parseNullableNumber = (raw: string, max?: number): number | null => {
    const t = raw.trim();
    if (t === '') return null;
    const n = Number(t);
    if (!Number.isFinite(n) || n < 0) return null;
    if (max !== undefined && n > max) return max;
    return n;
  };

  return (
    <div className="space-y-4">
      <p className="rounded-md border border-[#1E3249] bg-[#07111C] p-3 text-[11px] leading-relaxed text-[#94A3B8]">
        Ningún impuesto, anticipo o plazo se impone automáticamente como política autorizada. Configura explícitamente los valores aplicables a esta cotización.
      </p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label className="block text-xs font-medium text-[#CBD5E1]">Moneda</label>
          <select
            disabled={disabled}
            value={value.currency}
            onChange={(e) =>
              onChange({ ...value, currency: e.target.value as ProductCurrency })
            }
            className={inputClass}
          >
            <option value="MXN">MXN</option>
            <option value="USD">USD</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#CBD5E1]">
            Tasa de impuesto (%) — opcional
          </label>
          <input
            type="number"
            min={0}
            max={100}
            step="0.01"
            disabled={disabled}
            placeholder="Sin definir"
            value={value.taxRatePercent === null ? '' : String(value.taxRatePercent)}
            onChange={(e) =>
              onChange({ ...value, taxRatePercent: parseNullableNumber(e.target.value, 100) })
            }
            className={inputClass}
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#CBD5E1]">
            Anticipo (%) — opcional
          </label>
          <input
            type="number"
            min={0}
            max={100}
            step="0.01"
            disabled={disabled}
            placeholder="Sin definir"
            value={value.advancePercent === null ? '' : String(value.advancePercent)}
            onChange={(e) =>
              onChange({ ...value, advancePercent: parseNullableNumber(e.target.value, 100) })
            }
            className={inputClass}
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#CBD5E1]">
            Vigencia (días) — opcional
          </label>
          <input
            type="number"
            min={1}
            step={1}
            disabled={disabled}
            placeholder="Sin definir"
            value={value.validityDays === null ? '' : String(value.validityDays)}
            onChange={(e) =>
              onChange({ ...value, validityDays: parseNullableNumber(e.target.value) })
            }
            className={inputClass}
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#CBD5E1]">
            Fecha de vigencia explícita
          </label>
          <input
            type="date"
            disabled={disabled}
            value={value.validUntil ?? ''}
            onChange={(e) =>
              onChange({ ...value, validUntil: e.target.value || undefined })
            }
            className={inputClass}
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#CBD5E1]">Tiempo de entrega</label>
          <input
            type="text"
            disabled={disabled}
            placeholder="Ej. Según programa acordado"
            value={value.deliveryTime ?? ''}
            onChange={(e) => onChange({ ...value, deliveryTime: e.target.value })}
            className={inputClass}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-[#CBD5E1]">Condiciones de pago</label>
          <textarea
            rows={2}
            disabled={disabled}
            value={value.paymentTerms ?? ''}
            onChange={(e) => onChange({ ...value, paymentTerms: e.target.value })}
            className={textareaClass}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#CBD5E1]">Garantía</label>
          <textarea
            rows={2}
            disabled={disabled}
            value={value.warranty ?? ''}
            onChange={(e) => onChange({ ...value, warranty: e.target.value })}
            className={textareaClass}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#CBD5E1]">Alcance incluido</label>
          <textarea
            rows={3}
            disabled={disabled}
            value={value.scope ?? ''}
            onChange={(e) => onChange({ ...value, scope: e.target.value })}
            className={textareaClass}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#CBD5E1]">Exclusiones</label>
          <textarea
            rows={3}
            disabled={disabled}
            value={value.exclusions ?? ''}
            onChange={(e) => onChange({ ...value, exclusions: e.target.value })}
            className={textareaClass}
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-[#CBD5E1]">
            Observaciones y condiciones comerciales
          </label>
          <textarea
            rows={3}
            disabled={disabled}
            value={value.commercialTerms ?? ''}
            onChange={(e) => onChange({ ...value, commercialTerms: e.target.value })}
            className={textareaClass}
          />
        </div>
      </div>
    </div>
  );
}
