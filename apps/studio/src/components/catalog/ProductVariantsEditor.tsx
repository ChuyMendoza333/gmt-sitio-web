import { useState } from 'react';
import { AlertCircle, Plus, Trash2 } from 'lucide-react';
import {
  PRODUCT_COMMERCIAL_STATUS_LABELS,
  PRODUCT_COMMERCIAL_STATUSES,
  VARIANT_ATTRIBUTE_PRESETS,
} from '@gmt/content';
import {
  createId,
  findDuplicateVariantCombinations,
  type ProductCommercialStatus,
  type ProductVariant,
  type ProductVariantAttributeDef,
} from '@gmt/core';

interface ProductVariantsEditorProps {
  attributes: ProductVariantAttributeDef[];
  variants: ProductVariant[];
  parentSku: string;
  onChangeAttributes: (next: ProductVariantAttributeDef[]) => void;
  onChangeVariants: (next: ProductVariant[]) => void;
}

export function ProductVariantsEditor({
  attributes,
  variants,
  parentSku,
  onChangeAttributes,
  onChangeVariants,
}: ProductVariantsEditorProps) {
  const [newAttrName, setNewAttrName] = useState('');
  const [newAttrUnit, setNewAttrUnit] = useState('');
  const [newValueByAttr, setNewValueByAttr] = useState<Record<string, string>>({});

  const dupCombos = findDuplicateVariantCombinations(variants);

  const addAttribute = (name?: string, unit?: string) => {
    const cleanName = (name ?? newAttrName).trim();
    if (!cleanName) return;
    if (attributes.some((a) => a.name.toLowerCase() === cleanName.toLowerCase())) return;
    onChangeAttributes([
      ...attributes,
      {
        id: createId('attr'),
        name: cleanName,
        unit: (unit ?? newAttrUnit).trim() || undefined,
        values: [],
        order: attributes.length + 1,
      },
    ]);
    setNewAttrName('');
    setNewAttrUnit('');
  };

  const addAttributeValue = (attrId: string) => {
    const raw = (newValueByAttr[attrId] ?? '').trim();
    if (!raw) return;
    onChangeAttributes(
      attributes.map((a) =>
        a.id === attrId && !a.values.includes(raw)
          ? { ...a, values: [...a.values, raw] }
          : a
      )
    );
    setNewValueByAttr((prev) => ({ ...prev, [attrId]: '' }));
  };

  const removeAttributeValue = (attrId: string, val: string) => {
    onChangeAttributes(
      attributes.map((a) =>
        a.id === attrId ? { ...a, values: a.values.filter((v) => v !== val) } : a
      )
    );
  };

  const addVariant = () => {
    const nextIdx = variants.length + 1;
    const defaultAttrs: Record<string, string> = {};
    for (const a of attributes) {
      if (a.values.length > 0) defaultAttrs[a.id] = a.values[0];
    }
    onChangeVariants([
      ...variants,
      {
        id: createId('var'),
        sku: `${parentSku || 'VAR'}-${String(nextIdx).padStart(2, '0')}`,
        name: `Variante ${nextIdx}`,
        attributes: defaultAttrs,
        order: nextIdx,
      },
    ]);
  };

  const updateVariant = (id: string, patch: Partial<ProductVariant>) => {
    onChangeVariants(variants.map((v) => (v.id === id ? { ...v, ...patch } : v)));
  };

  const updateVariantAttr = (id: string, attrId: string, val: string) => {
    onChangeVariants(
      variants.map((v) =>
        v.id === id ? { ...v, attributes: { ...v.attributes, [attrId]: val } } : v
      )
    );
  };

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-[#1E3249] bg-[#07111C] p-4">
        <h3 className="font-['Manrope'] text-sm font-semibold text-[#F8FAFC]">
          Atributos de variación
        </h3>
        <p className="mt-1 text-xs text-[#94A3B8]">
          Define los ejes de variación (potencia, tensión, fases, gabinete, grado de protección, etc.).
        </p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {VARIANT_ATTRIBUTE_PRESETS.map((preset) => (
            <button
              key={preset.name}
              type="button"
              onClick={() => addAttribute(preset.name, preset.unit)}
              className="cursor-pointer rounded border border-[#1E3249] bg-[#0D1B2A] px-2 py-1 text-[11px] text-[#CBD5E1] hover:border-[#38BDF8]"
            >
              + {preset.name}
            </button>
          ))}
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <input
            type="text"
            value={newAttrName}
            onChange={(e) => setNewAttrName(e.target.value)}
            placeholder="Atributo personalizado"
            className="flex-1 rounded-md border border-[#1E3249] bg-[#0D1B2A] px-3 py-1.5 text-xs text-[#F1F5F9]"
          />
          <input
            type="text"
            value={newAttrUnit}
            onChange={(e) => setNewAttrUnit(e.target.value)}
            placeholder="Unidad (opcional)"
            className="w-36 rounded-md border border-[#1E3249] bg-[#0D1B2A] px-3 py-1.5 text-xs text-[#F1F5F9]"
          />
          <button
            type="button"
            onClick={() => addAttribute()}
            className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-[#0284C7] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0369A1]"
          >
            <Plus className="h-3.5 w-3.5" /> Agregar
          </button>
        </div>

        {attributes.length > 0 && (
          <div className="mt-4 space-y-3">
            {attributes.map((attr) => (
              <div key={attr.id} className="rounded-md border border-[#1E3249] bg-[#0D1B2A] p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#F1F5F9]">
                    {attr.name}
                    {attr.unit ? ` (${attr.unit})` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => onChangeAttributes(attributes.filter((a) => a.id !== attr.id))}
                    className="cursor-pointer text-[#94A3B8] hover:text-rose-400"
                    aria-label={`Eliminar atributo ${attr.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {attr.values.map((val) => (
                    <span
                      key={val}
                      className="inline-flex items-center gap-1 rounded border border-[#2A425E] bg-[#07111C] px-2 py-0.5 text-[11px] text-[#CBD5E1]"
                    >
                      {val}
                      <button
                        type="button"
                        onClick={() => removeAttributeValue(attr.id, val)}
                        className="cursor-pointer text-[#94A3B8] hover:text-rose-400"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
                <div className="mt-2 flex gap-2">
                  <input
                    type="text"
                    value={newValueByAttr[attr.id] ?? ''}
                    onChange={(e) =>
                      setNewValueByAttr((prev) => ({ ...prev, [attr.id]: e.target.value }))
                    }
                    placeholder="Nuevo valor (ej. 220 VCA)"
                    className="flex-1 rounded border border-[#1E3249] bg-[#07111C] px-2.5 py-1 text-xs text-[#F1F5F9]"
                  />
                  <button
                    type="button"
                    onClick={() => addAttributeValue(attr.id)}
                    className="cursor-pointer rounded border border-[#2A425E] px-2.5 py-1 text-xs text-[#38BDF8] hover:border-[#38BDF8]"
                  >
                    Añadir valor
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {dupCombos.length > 0 && (
        <div className="flex items-start gap-2 rounded-md border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Existen combinaciones de atributos duplicadas: {dupCombos.join('; ')}. Ajusta los valores para evitar ambigüedad.
          </span>
        </div>
      )}

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-['Manrope'] text-sm font-semibold text-[#F8FAFC]">
            Variantes ({variants.length})
          </h3>
          <button
            type="button"
            onClick={addVariant}
            className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-[#0284C7] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0369A1]"
          >
            <Plus className="h-3.5 w-3.5" /> Nueva variante
          </button>
        </div>

        {variants.map((variant) => (
          <div key={variant.id} className="space-y-3 rounded-lg border border-[#1E3249] bg-[#07111C] p-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <div>
                <label className="text-[11px] text-[#94A3B8]">SKU</label>
                <input
                  type="text"
                  value={variant.sku}
                  onChange={(e) => updateVariant(variant.id, { sku: e.target.value.toUpperCase() })}
                  className="mt-1 w-full rounded border border-[#1E3249] bg-[#0D1B2A] px-2.5 py-1.5 font-['IBM_Plex_Mono'] text-xs text-[#F1F5F9]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] text-[#94A3B8]">Nombre de variante</label>
                <input
                  type="text"
                  value={variant.name}
                  onChange={(e) => updateVariant(variant.id, { name: e.target.value })}
                  className="mt-1 w-full rounded border border-[#1E3249] bg-[#0D1B2A] px-2.5 py-1.5 text-xs text-[#F1F5F9]"
                />
              </div>
              <div className="flex items-end justify-end">
                <button
                  type="button"
                  onClick={() => onChangeVariants(variants.filter((v) => v.id !== variant.id))}
                  className="inline-flex cursor-pointer items-center gap-1 rounded border border-rose-500/30 px-2.5 py-1.5 text-xs text-rose-300 hover:bg-rose-500/10"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Quitar
                </button>
              </div>
            </div>

            {attributes.length > 0 && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {attributes.map((attr) => (
                  <div key={attr.id}>
                    <label className="text-[11px] text-[#94A3B8]">{attr.name}</label>
                    {attr.values.length > 0 ? (
                      <select
                        value={variant.attributes[attr.id] ?? ''}
                        onChange={(e) => updateVariantAttr(variant.id, attr.id, e.target.value)}
                        className="mt-1 w-full rounded border border-[#1E3249] bg-[#0D1B2A] px-2.5 py-1.5 text-xs text-[#F1F5F9]"
                      >
                        <option value="">Sin definir</option>
                        {attr.values.map((val) => (
                          <option key={val} value={val}>
                            {val}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={variant.attributes[attr.id] ?? ''}
                        onChange={(e) => updateVariantAttr(variant.id, attr.id, e.target.value)}
                        className="mt-1 w-full rounded border border-[#1E3249] bg-[#0D1B2A] px-2.5 py-1.5 text-xs text-[#F1F5F9]"
                      />
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 border-t border-[#1E3249] pt-3 sm:grid-cols-4">
              <div>
                <label className="text-[11px] text-[#94A3B8]">Precio (vacío = hereda)</label>
                <input
                  type="number"
                  min={0}
                  value={variant.priceMXN === undefined ? '' : (variant.priceMXN ?? '')}
                  onChange={(e) => {
                    const raw = e.target.value;
                    updateVariant(variant.id, {
                      priceMXN: raw === '' ? undefined : Number(raw),
                    });
                  }}
                  placeholder="Heredado"
                  className="mt-1 w-full rounded border border-[#1E3249] bg-[#0D1B2A] px-2.5 py-1.5 text-xs text-[#F1F5F9]"
                />
              </div>
              <div>
                <label className="text-[11px] text-[#94A3B8]">Estado comercial</label>
                <select
                  value={variant.commercialStatus ?? ''}
                  onChange={(e) =>
                    updateVariant(variant.id, {
                      commercialStatus: (e.target.value || undefined) as ProductCommercialStatus | undefined,
                    })
                  }
                  className="mt-1 w-full rounded border border-[#1E3249] bg-[#0D1B2A] px-2.5 py-1.5 text-xs text-[#F1F5F9]"
                >
                  <option value="">Heredar del producto</option>
                  {PRODUCT_COMMERCIAL_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {PRODUCT_COMMERCIAL_STATUS_LABELS[st]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] text-[#94A3B8]">Entrega (sem., opcional)</label>
                <input
                  type="number"
                  min={0}
                  value={variant.leadTimeWeeks ?? ''}
                  onChange={(e) =>
                    updateVariant(variant.id, {
                      leadTimeWeeks: e.target.value === '' ? undefined : Number(e.target.value),
                    })
                  }
                  placeholder="Heredado"
                  className="mt-1 w-full rounded border border-[#1E3249] bg-[#0D1B2A] px-2.5 py-1.5 text-xs text-[#F1F5F9]"
                />
              </div>
              <label className="flex items-end gap-2 pb-1.5 text-xs text-[#CBD5E1]">
                <input
                  type="checkbox"
                  checked={variant.available ?? true}
                  onChange={(e) => updateVariant(variant.id, { available: e.target.checked })}
                  className="h-3.5 w-3.5 accent-[#0284C7]"
                />
                Disponible
              </label>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
