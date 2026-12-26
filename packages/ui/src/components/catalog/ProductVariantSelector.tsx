import { useMemo } from 'react';
import { Check } from 'lucide-react';
import { PRODUCT_COMMERCIAL_STATUS_LABELS } from '@gmt/content';
import {
  formatMXN,
  getEffectiveVariantView,
  type CatalogItem,
  type ProductVariant,
} from '@gmt/core';

export interface ProductVariantSelectorProps {
  product: CatalogItem;
  selectedVariantId?: string;
  onSelectVariant: (variant: ProductVariant) => void;
}

export function ProductVariantSelector({
  product,
  selectedVariantId,
  onSelectVariant,
}: ProductVariantSelectorProps) {
  const variants = useMemo(
    () => [...(product.variants ?? [])].sort((a, b) => a.order - b.order),
    [product.variants]
  );
  const attributes = useMemo(
    () => [...(product.variantAttributes ?? [])].sort((a, b) => a.order - b.order),
    [product.variantAttributes]
  );

  if (variants.length === 0) return null;

  const selected = variants.find((v) => v.id === selectedVariantId) ?? variants[0];

  const handleAttributePick = (attrKey: string, value: string) => {
    const exactMatch = variants.find((v) => {
      if (v.attributes[attrKey] !== value) return false;
      return Object.entries(selected.attributes).every(
        ([k, existingVal]) => k === attrKey || v.attributes[k] === existingVal
      );
    });
    if (exactMatch) {
      onSelectVariant(exactMatch);
      return;
    }
    const fallback = variants.find((v) => v.attributes[attrKey] === value);
    if (fallback) onSelectVariant(fallback);
  };

  const currencyLabel = product.currency ?? 'MXN';

  return (
    <div className="space-y-4 border-t border-[#1E3249] pt-5">
      <div>
        <h3 className="font-['Manrope'] text-sm font-semibold text-[#F8FAFC]">
          Selección de variante
        </h3>
        <p className="mt-0.5 text-xs text-[#94A3B8]">
          Las propiedades no sobrescritas se heredan automáticamente del producto principal.
        </p>
      </div>

      {attributes.length > 0 && (
        <div className="space-y-3">
          {attributes.map((attr) => {
            const currentVal = selected.attributes[attr.id] ?? selected.attributes[attr.name];
            return (
              <div key={attr.id}>
                <p className="text-xs font-medium text-[#CBD5E1]">
                  {attr.name}
                  {attr.unit ? ` (${attr.unit})` : ''}
                </p>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {attr.values.map((val) => {
                    const isActive = currentVal === val;
                    const existsInAny = variants.some(
                      (v) => v.attributes[attr.id] === val || v.attributes[attr.name] === val
                    );
                    const keyToUse = variants.some((v) => attr.id in v.attributes)
                      ? attr.id
                      : attr.name;
                    return (
                      <button
                        key={val}
                        type="button"
                        disabled={!existsInAny}
                        onClick={() => handleAttributePick(keyToUse, val)}
                        className={`cursor-pointer rounded-md border px-3 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                          isActive
                            ? 'border-[#38BDF8] bg-[#0284C7]/20 text-[#F8FAFC]'
                            : 'border-[#1E3249] bg-[#07111C] text-[#CBD5E1] hover:border-[#38BDF8]/60'
                        }`}
                      >
                        {val}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="space-y-2">
        {variants.map((variant) => {
          const eff = getEffectiveVariantView(product, variant);
          const isSelected = variant.id === selected.id;
          return (
            <button
              key={variant.id}
              type="button"
              onClick={() => onSelectVariant(variant)}
              className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-md border p-3 text-left transition-colors ${
                isSelected
                  ? 'border-[#38BDF8] bg-[#0284C7]/15'
                  : 'border-[#1E3249] bg-[#07111C] hover:border-[#2A425E]'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-['IBM_Plex_Mono'] text-xs font-semibold text-[#38BDF8]">
                    {eff.sku}
                  </span>
                  {isSelected && <Check className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />}
                </div>
                <p className="mt-0.5 text-xs font-medium text-[#F1F5F9]">{variant.name}</p>
                <p className="mt-0.5 text-[11px] text-[#94A3B8]">
                  {PRODUCT_COMMERCIAL_STATUS_LABELS[eff.commercialStatus]}
                  {eff.inheritedPrice ? ' · Precio heredado' : ''}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-['IBM_Plex_Mono'] text-xs font-semibold text-[#F8FAFC] tabular-nums">
                  {eff.priceMXN !== null ? `${formatMXN(eff.priceMXN)} ${currencyLabel}` : 'Solicitar cotización'}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
