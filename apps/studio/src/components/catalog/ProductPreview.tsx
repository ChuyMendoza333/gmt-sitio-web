import { X } from 'lucide-react';
import { type CatalogItem, type SiteContent } from '@gmt/core';
import { ProductDetailView } from '@gmt/ui';

interface ProductPreviewProps {
  item: CatalogItem;
  content: SiteContent;
  onClose: () => void;
}

export function ProductPreview({ item, content, onClose }: ProductPreviewProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Vista previa de ${item.name}`}
    >
      <div className="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-lg border border-[#1E3249] bg-[#0A1624]">
        <div className="flex items-center justify-between border-b border-[#1E3249] bg-[#07111C] px-5 py-3">
          <div>
            <p className="font-['Manrope'] text-sm font-semibold text-[#F8FAFC]">
              Vista previa: {item.name}
            </p>
            <p className="text-[11px] text-[#94A3B8]">
              Simulación de la ficha pública (no modifica datos publicados).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded border border-[#1E3249] text-[#CBD5E1] hover:border-[#38BDF8]"
            aria-label="Cerrar vista previa"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto p-6">
          <ProductDetailView
            item={item}
            catalog={content.catalog}
            catalogCategories={content.catalogCategories ?? []}
            catalogFamilies={content.catalogFamilies ?? []}
            services={content.services}
            projects={content.projects}
            projectCategories={content.projectCategories ?? []}
            cartItems={[]}
            previewMode
          />
        </div>
      </div>
    </div>
  );
}
