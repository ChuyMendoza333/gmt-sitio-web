import {
  DEFAULT_UNITS_BY_TYPE,
  getEffectiveFieldValue,
  isFieldVisible,
  sortFields,
  type QuantityWithUnitValue,
  type ServiceTechnicalResponses,
  type TechnicalFieldDefinition,
  type TechnicalFieldValue,
} from '@gmt/core';

export interface DynamicTechnicalFormProps {
  fields: TechnicalFieldDefinition[];
  values: ServiceTechnicalResponses;
  onChange: (nextValues: ServiceTechnicalResponses) => void;
  errors?: Record<string, string>;
  idPrefix: string;
}

export function DynamicTechnicalForm({
  fields,
  values,
  onChange,
  errors = {},
  idPrefix,
}: DynamicTechnicalFormProps) {
  const ordered = sortFields(fields);

  const setFieldValue = (fieldId: string, nextValue: TechnicalFieldValue) => {
    onChange({ ...values, [fieldId]: nextValue });
  };

  if (ordered.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4">
      {ordered.map((field) => {
        if (!isFieldVisible(field, values)) return null;
        const inputId = `${idPrefix}-${field.id}`;
        const currentValue = getEffectiveFieldValue(field, values);
        const errorMsg = errors[field.id];

        return (
          <div key={field.id} className="space-y-1.5">
            {field.type !== 'boolean' && (
              <label htmlFor={inputId} className="block text-xs font-medium text-[#CBD5E1]">
                {field.label}
                {field.required && <span className="ml-1 text-[#38BDF8]">*</span>}
                {field.unit && field.type === 'number' && (
                  <span className="ml-1.5 font-['IBM_Plex_Mono'] text-[11px] text-[#94A3B8]">
                    ({field.unit})
                  </span>
                )}
              </label>
            )}

            {field.description && field.type !== 'boolean' && (
              <p className="text-[11px] leading-snug text-[#94A3B8]">{field.description}</p>
            )}

            {field.type === 'text' && (
              <input
                id={inputId}
                type="text"
                value={String(currentValue ?? '')}
                onChange={(e) => setFieldValue(field.id, e.target.value)}
                required={field.required}
                className="h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 text-sm text-[#F1F5F9] placeholder:text-[#64748B] focus:border-[#38BDF8]"
              />
            )}

            {field.type === 'textarea' && (
              <textarea
                id={inputId}
                rows={3}
                value={String(currentValue ?? '')}
                onChange={(e) => setFieldValue(field.id, e.target.value)}
                required={field.required}
                className="w-full rounded-md border border-[#26405D] bg-[#07111C] p-3 text-sm text-[#F1F5F9] placeholder:text-[#64748B] focus:border-[#38BDF8]"
              />
            )}

            {field.type === 'number' && (
              <div className="flex items-center gap-2">
                <input
                  id={inputId}
                  type="number"
                  step="any"
                  min={field.validations?.min}
                  max={field.validations?.max}
                  value={currentValue === undefined || currentValue === '' ? '' : String(currentValue)}
                  onChange={(e) =>
                    setFieldValue(
                      field.id,
                      e.target.value === '' ? '' : Number(e.target.value)
                    )
                  }
                  required={field.required}
                  className="h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 font-['IBM_Plex_Mono'] text-sm text-[#F1F5F9] tabular-nums focus:border-[#38BDF8]"
                />
                {field.unit && (
                  <span className="shrink-0 font-['IBM_Plex_Mono'] text-xs text-[#94A3B8]">
                    {field.unit}
                  </span>
                )}
              </div>
            )}

            {field.type === 'select' && (
              <select
                id={inputId}
                value={String(currentValue ?? '')}
                onChange={(e) => setFieldValue(field.id, e.target.value)}
                required={field.required}
                className="h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 text-sm text-[#F1F5F9] focus:border-[#38BDF8]"
              >
                <option value="">Selecciona una opción...</option>
                {(field.options ?? []).map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            )}

            {field.type === 'multiselect' && (
              <div className="flex flex-wrap gap-2 pt-0.5">
                {(field.options ?? []).map((opt) => {
                  const selectedArr = Array.isArray(currentValue) ? currentValue : [];
                  const checked = selectedArr.includes(opt);
                  return (
                    <label
                      key={opt}
                      className={`inline-flex cursor-pointer items-center gap-2 rounded-md border px-3 py-1.5 text-xs transition-colors ${
                        checked
                          ? 'border-[#38BDF8] bg-[#0284C7]/20 text-[#F8FAFC]'
                          : 'border-[#1E3249] bg-[#07111C] text-[#CBD5E1] hover:border-[#38BDF8]/60'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {
                          const next = checked
                            ? selectedArr.filter((v) => v !== opt)
                            : [...selectedArr, opt];
                          setFieldValue(field.id, next);
                        }}
                        className="h-3.5 w-3.5 accent-[#0284C7]"
                      />
                      <span>{opt}</span>
                    </label>
                  );
                })}
              </div>
            )}

            {field.type === 'boolean' && (
              <label
                htmlFor={inputId}
                className="flex cursor-pointer items-start gap-2.5 rounded-md border border-[#1E3249] bg-[#07111C] px-3 py-2.5 text-xs text-[#CBD5E1]"
              >
                <input
                  id={inputId}
                  type="checkbox"
                  checked={Boolean(currentValue)}
                  onChange={(e) => setFieldValue(field.id, e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#0284C7]"
                />
                <span>
                  <span className="font-medium text-[#F1F5F9]">
                    {field.label}
                    {field.required && <span className="ml-1 text-[#38BDF8]">*</span>}
                  </span>
                  {field.description && (
                    <span className="mt-0.5 block text-[11px] text-[#94A3B8]">
                      {field.description}
                    </span>
                  )}
                </span>
              </label>
            )}

            {(field.type === 'dimension' || field.type === 'electrical') && (() => {
              const qVal = (
                typeof currentValue === 'object' &&
                currentValue !== null &&
                !Array.isArray(currentValue)
                  ? currentValue
                  : {
                      value: String(currentValue ?? ''),
                      unit: field.unit || DEFAULT_UNITS_BY_TYPE[field.type]?.[0] || '',
                    }
              ) as QuantityWithUnitValue;
              const unitList =
                field.unitOptions && field.unitOptions.length > 0
                  ? field.unitOptions
                  : DEFAULT_UNITS_BY_TYPE[field.type] ?? (field.unit ? [field.unit] : []);

              return (
                <div className="flex gap-2">
                  <input
                    id={inputId}
                    type="text"
                    inputMode="decimal"
                    value={qVal.value}
                    onChange={(e) =>
                      setFieldValue(field.id, { value: e.target.value, unit: qVal.unit })
                    }
                    placeholder={field.type === 'dimension' ? 'Ej. 1200 x 800' : 'Ej. 220'}
                    className="h-10 flex-1 rounded-md border border-[#26405D] bg-[#07111C] px-3 font-['IBM_Plex_Mono'] text-sm text-[#F1F5F9] placeholder:text-[#64748B] focus:border-[#38BDF8]"
                  />
                  {unitList.length > 0 && (
                    <select
                      aria-label={`Unidad para ${field.label}`}
                      value={qVal.unit}
                      onChange={(e) =>
                        setFieldValue(field.id, { value: qVal.value, unit: e.target.value })
                      }
                      className="h-10 w-24 shrink-0 rounded-md border border-[#26405D] bg-[#07111C] px-2 font-['IBM_Plex_Mono'] text-xs text-[#F1F5F9] focus:border-[#38BDF8]"
                    >
                      {unitList.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              );
            })()}

            {field.type === 'date' && (
              <input
                id={inputId}
                type="date"
                value={String(currentValue ?? '')}
                onChange={(e) => setFieldValue(field.id, e.target.value)}
                required={field.required}
                className="h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 font-['IBM_Plex_Mono'] text-sm text-[#F1F5F9] focus:border-[#38BDF8]"
              />
            )}

            {field.type === 'document' && (
              <input
                id={inputId}
                type="text"
                value={String(currentValue ?? '')}
                onChange={(e) => setFieldValue(field.id, e.target.value)}
                placeholder="Ej. Plano STEP v2, diagrama eléctrico PDF o enlace interno"
                className="h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 text-sm text-[#F1F5F9] placeholder:text-[#64748B] focus:border-[#38BDF8]"
              />
            )}

            {errorMsg && (
              <p role="alert" className="text-[11px] font-medium text-[#FCA5A5]">
                {errorMsg}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
