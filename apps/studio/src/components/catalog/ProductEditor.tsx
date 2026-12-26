import { useState, type FormEvent } from 'react';
import { AlertCircle, Eye, Save, X } from 'lucide-react';
import {
  PRODUCT_COMMERCIAL_STATUS_LABELS,
  PRODUCT_COMMERCIAL_STATUSES,
  PRODUCT_MODALITIES,
  PRODUCT_MODALITY_LABELS,
  TAX_INCLUSION_LABELS,
} from '@gmt/content';
import {
  createId,
  slugify,
  validateCatalogProductFields,
  validateSlugForSave,
  type CatalogCategoryNode,
  type CatalogFamilyItem,
  type CatalogItem,
  type ProductCommercialStatus,
  type ProductCurrency,
  type ProductModality,
  type ProductPublicationStatus,
  type SiteContent,
  type TaxInclusionMode,
} from '@gmt/core';
import { ProjectSpecificationsEditor } from '../projects/ProjectSpecificationsEditor';
import { ProductConfiguratorEditor } from './ProductConfiguratorEditor';
import { ProductVariantsEditor } from './ProductVariantsEditor';

interface ProductEditorProps {
  initialItem: CatalogItem;
  content: SiteContent;
  presetImages: Array<{ label: string; url: string }>;
  onSave: (item: CatalogItem) => void;
  onCancel: () => void;
  onPreview: (item: CatalogItem) => void;
}

type EditorTab = 'general' | 'technical' | 'variants' | 'configurator' | 'relations';

function linesToArray(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

export function ProductEditor({
  initialItem,
  content,
  presetImages,
  onSave,
  onCancel,
  onPreview,
}: ProductEditorProps) {
  const [draft, setDraft] = useState<CatalogItem>(initialItem);
  const [tab, setTab] = useState<EditorTab>('general');
  const [errors, setErrors] = useState<string[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);

  const categories: CatalogCategoryNode[] = content.catalogCategories ?? [];
  const families: CatalogFamilyItem[] = content.catalogFamilies ?? [];

  const update = (patch: Partial<CatalogItem>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const toggleId = (list: string[] | undefined, id: string): string[] => {
    const arr = list ?? [];
    return arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id];
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const slugCheck = validateSlugForSave(
      content.catalog,
      draft.slug || draft.name,
      draft.id
    );
    const nextErrors: string[] = [];
    if (!slugCheck.ok) nextErrors.push(slugCheck.error);

    const candidate: CatalogItem = {
      ...draft,
      slug: slugCheck.ok ? slugCheck.slug : draft.slug,
      name: draft.name.trim(),
      sku: draft.sku.trim().toUpperCase(),
      specs: draft.specs.map((s) => s.trim()).filter(Boolean),
    };

    const check = validateCatalogProductFields(candidate, content);
    nextErrors.push(...check.errors);
    setErrors(nextErrors);
    setWarnings(check.warnings);
    if (nextErrors.length > 0) return;

    onSave(candidate);
  };

  const inputClass =
    'mt-1 w-full rounded-md border border-[#1E3249] bg-[#07111C] px-3 py-2 text-xs text-[#F1F5F9] placeholder:text-[#64748B] focus:border-[#38BDF8]';

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E3249] pb-4">
        <div>
          <h3 className="font-['Manrope'] text-lg font-semibold text-[#F8FAFC]">
            {content.catalog.some((c) => c.id === draft.id) ? 'Editar producto' : 'Nuevo producto'}
          </h3>
          <p className="text-xs text-[#94A3B8]">
            ID persistente: <span className="font-['IBM_Plex_Mono']">{draft.id}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onPreview(draft)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#2A425E] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] hover:border-[#38BDF8]"
          >
            <Eye className="h-3.5 w-3.5" /> Vista previa
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#1E3249] px-3 py-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#F1F5F9]"
          >
            <X className="h-3.5 w-3.5" /> Cancelar
          </button>
          <button
            type="submit"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#0284C7] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0369A1]"
          >
            <Save className="h-3.5 w-3.5" /> Guardar producto
          </button>
        </div>
      </div>

      {errors.length > 0 && (
        <div className="space-y-1 rounded-md border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
          {errors.map((err, i) => (
            <p key={i} className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {err}
            </p>
          ))}
        </div>
      )}
      {warnings.length > 0 && (
        <div className="space-y-1 rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">
          {warnings.map((w, i) => (
            <p key={i}>• {w}</p>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-1 rounded-lg border border-[#1E3249] bg-[#07111C] p-1">
        {(
          [
            ['general', 'Identificación y comercial'],
            ['technical', 'Ficha técnica'],
            ['variants', `Variantes (${draft.variants?.length ?? 0})`],
            ['configurator', 'Configurador y reglas'],
            ['relations', 'Relaciones'],
          ] as Array<[EditorTab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              tab === id ? 'bg-[#0284C7] text-white' : 'text-[#94A3B8] hover:text-[#F1F5F9]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'general' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="text-xs text-[#CBD5E1]">SKU *</label>
            <input
              type="text"
              value={draft.sku}
              onChange={(e) => update({ sku: e.target.value })}
              className={inputClass}
              required
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs text-[#CBD5E1]">Nombre comercial *</label>
            <input
              type="text"
              value={draft.name}
              onChange={(e) => update({ name: e.target.value })}
              className={inputClass}
              required
            />
          </div>
          <div>
            <label className="text-xs text-[#CBD5E1]">Nombre técnico (opcional)</label>
            <input
              type="text"
              value={draft.technicalName ?? ''}
              onChange={(e) => update({ technicalName: e.target.value || undefined })}
              className={inputClass}
            />
          </div>
          <div className="sm:col-span-2">
            <div className="flex items-center justify-between">
              <label className="text-xs text-[#CBD5E1]">Slug permanente *</label>
              <button
                type="button"
                onClick={() => update({ slug: slugify(draft.name) })}
                className="cursor-pointer text-[11px] text-[#38BDF8] hover:underline"
              >
                Regenerar desde nombre
              </button>
            </div>
            <input
              type="text"
              value={draft.slug}
              onChange={(e) => update({ slug: e.target.value })}
              className={`${inputClass} font-['IBM_Plex_Mono']`}
            />
          </div>

          <div>
            <label className="text-xs text-[#CBD5E1]">Modalidad comercial</label>
            <select
              value={draft.modality ?? 'standard'}
              onChange={(e) => update({ modality: e.target.value as ProductModality })}
              className={inputClass}
            >
              {PRODUCT_MODALITIES.map((m) => (
                <option key={m} value={m}>
                  {PRODUCT_MODALITY_LABELS[m]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-[#CBD5E1]">Categoría</label>
            <select
              value={draft.categoryId ?? ''}
              onChange={(e) => {
                const cat = categories.find((c) => c.id === e.target.value);
                update({
                  categoryId: e.target.value || undefined,
                  category: cat?.name ?? draft.category,
                });
              }}
              className={inputClass}
            >
              <option value="">Sin asignar</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.parentId ? `↳ ${c.name}` : c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-[#CBD5E1]">Familia (opcional)</label>
            <select
              value={draft.familyId ?? ''}
              onChange={(e) => update({ familyId: e.target.value || undefined })}
              className={inputClass}
            >
              <option value="">Sin familia</option>
              {families.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs text-[#CBD5E1]">Publicación</label>
            <select
              value={draft.publicationStatus ?? 'published'}
              onChange={(e) =>
                update({ publicationStatus: e.target.value as ProductPublicationStatus })
              }
              className={inputClass}
            >
              <option value="published">Publicado</option>
              <option value="draft">Borrador (oculto en público y sitemap)</option>
              <option value="archived">Archivado</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-[#CBD5E1]">Estado comercial</label>
            <select
              value={draft.commercialStatus ?? 'available'}
              onChange={(e) =>
                update({ commercialStatus: e.target.value as ProductCommercialStatus })
              }
              className={inputClass}
            >
              {PRODUCT_COMMERCIAL_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {PRODUCT_COMMERCIAL_STATUS_LABELS[st]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-[#CBD5E1]">Orden de visualización</label>
            <input
              type="number"
              value={draft.displayOrder ?? 1}
              onChange={(e) => update({ displayOrder: Number(e.target.value) })}
              className={inputClass}
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <label className="text-xs text-[#CBD5E1]">Descripción breve</label>
            <textarea
              rows={2}
              value={draft.description}
              onChange={(e) => update({ description: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <label className="text-xs text-[#CBD5E1]">Moneda</label>
            <select
              value={draft.currency ?? 'MXN'}
              onChange={(e) => update({ currency: e.target.value as ProductCurrency })}
              className={inputClass}
            >
              <option value="MXN">MXN</option>
              <option value="USD">USD</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-[#CBD5E1]">Precio base (vacío = Solicitar cotización)</label>
            <input
              type="number"
              min={0}
              value={draft.basePriceMXN ?? ''}
              onChange={(e) =>
                update({ basePriceMXN: e.target.value === '' ? null : Number(e.target.value) })
              }
              className={inputClass}
            />
          </div>
          <div>
            <label className="text-xs text-[#CBD5E1]">Impuestos</label>
            <select
              value={draft.taxInclusion ?? 'excluded'}
              onChange={(e) => update({ taxInclusion: e.target.value as TaxInclusionMode })}
              className={inputClass}
            >
              {(Object.keys(TAX_INCLUSION_LABELS) as TaxInclusionMode[]).map((t) => (
                <option key={t} value={t}>
                  {TAX_INCLUSION_LABELS[t]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs text-[#CBD5E1]">Precio promocional (opcional)</label>
            <input
              type="number"
              min={0}
              value={draft.promoPriceMXN ?? ''}
              onChange={(e) =>
                update({
                  promoPriceMXN: e.target.value === '' ? undefined : Number(e.target.value),
                })
              }
              className={inputClass}
            />
          </div>
          <div>
            <label className="text-xs text-[#CBD5E1]">Vigencia promocional</label>
            <input
              type="date"
              value={draft.promoValidUntil ?? ''}
              onChange={(e) => update({ promoValidUntil: e.target.value || undefined })}
              className={inputClass}
            />
          </div>
          <div>
            <label className="text-xs text-[#CBD5E1]">Tiempo de entrega (semanas)</label>
            <input
              type="number"
              min={0}
              value={draft.leadTimeWeeks}
              onChange={(e) => update({ leadTimeWeeks: Number(e.target.value) })}
              className={inputClass}
            />
          </div>

          <div>
            <label className="text-xs text-[#CBD5E1]">Unidad de venta</label>
            <input
              type="text"
              value={draft.unit}
              onChange={(e) => update({ unit: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label className="text-xs text-[#CBD5E1]">Cantidad mínima (opcional)</label>
            <input
              type="number"
              min={1}
              value={draft.minOrderQty ?? ''}
              onChange={(e) =>
                update({ minOrderQty: e.target.value === '' ? undefined : Number(e.target.value) })
              }
              className={inputClass}
            />
          </div>
          <div>
            <label className="text-xs text-[#CBD5E1]">Garantía (opcional)</label>
            <input
              type="text"
              value={draft.warranty ?? ''}
              onChange={(e) => update({ warranty: e.target.value || undefined })}
              className={inputClass}
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <label className="text-xs text-[#CBD5E1]">
              Ruta de imagen de portada (coloca el archivo en public/media/products/{draft.slug || '{slug}'}/)
            </label>
            <input
              type="text"
              value={draft.imageUrl}
              onChange={(e) => update({ imageUrl: e.target.value })}
              className={inputClass}
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {presetImages.map((img) => (
                <button
                  key={img.label}
                  type="button"
                  onClick={() => update({ imageUrl: img.url })}
                  className="cursor-pointer rounded border border-[#1E3249] bg-[#07111C] px-2 py-1 text-[11px] text-[#CBD5E1] hover:border-[#38BDF8]"
                >
                  {img.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-6 sm:col-span-2 lg:col-span-3">
            <label className="flex items-center gap-2 text-xs text-[#CBD5E1]">
              <input
                type="checkbox"
                checked={draft.available}
                onChange={(e) => update({ available: e.target.checked })}
                className="h-3.5 w-3.5 accent-[#0284C7]"
              />
              Disponible para cotizar
            </label>
            <label className="flex items-center gap-2 text-xs text-[#CBD5E1]">
              <input
                type="checkbox"
                checked={Boolean(draft.featured)}
                onChange={(e) => update({ featured: e.target.checked })}
                className="h-3.5 w-3.5 accent-[#0284C7]"
              />
              Producto destacado
            </label>
          </div>
        </div>
      )}

      {tab === 'technical' && (
        <div className="space-y-6">
          <div>
            <label className="text-xs text-[#CBD5E1]">Descripción técnica extendida</label>
            <textarea
              rows={4}
              value={draft.technicalDescription ?? ''}
              onChange={(e) => update({ technicalDescription: e.target.value || undefined })}
              className={inputClass}
            />
          </div>
          <ProjectSpecificationsEditor
            specGroups={draft.specGroups ?? []}
            legacySpecs={draft.specs}
            onChangeSpecGroups={(next) => update({ specGroups: next })}
            onChangeLegacySpecs={(next) => update({ specs: next })}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {(
              [
                ['applications', 'Aplicaciones industriales'],
                ['features', 'Características'],
                ['functions', 'Funciones'],
                ['benefits', 'Beneficios'],
                ['operatingConditions', 'Condiciones de operación'],
                ['installationRequirements', 'Requisitos de instalación'],
                ['supplyScope', 'Alcance del suministro'],
                ['includedItems', 'Elementos incluidos'],
                ['excludedItems', 'Elementos no incluidos'],
                ['warnings', 'Advertencias técnicas'],
              ] as Array<[keyof CatalogItem, string]>
            ).map(([field, label]) => (
              <div key={String(field)}>
                <label className="text-xs text-[#CBD5E1]">{label} (una por línea)</label>
                <textarea
                  rows={3}
                  value={((draft[field] as string[] | undefined) ?? []).join('\n')}
                  onChange={(e) => update({ [field]: linesToArray(e.target.value) })}
                  className={inputClass}
                />
              </div>
            ))}
          </div>

          <div className="rounded-lg border border-[#1E3249] bg-[#07111C] p-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold text-[#F1F5F9]">Documentación técnica</h4>
              <button
                type="button"
                onClick={() =>
                  update({
                    documentation: [
                      ...(draft.documentation ?? []),
                      {
                        id: createId('doc'),
                        label: 'Ficha técnica PDF',
                        url: `/media/products/${draft.slug || 'producto'}/ficha.pdf`,
                        format: 'PDF',
                      },
                    ],
                  })
                }
                className="cursor-pointer text-xs text-[#38BDF8] hover:underline"
              >
                + Agregar documento
              </button>
            </div>
            <div className="mt-3 space-y-2">
              {(draft.documentation ?? []).map((doc) => (
                <div key={doc.id} className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <input
                    type="text"
                    value={doc.label}
                    onChange={(e) =>
                      update({
                        documentation: (draft.documentation ?? []).map((d) =>
                          d.id === doc.id ? { ...d, label: e.target.value } : d
                        ),
                      })
                    }
                    className="rounded border border-[#1E3249] bg-[#0D1B2A] px-2.5 py-1.5 text-xs text-[#F1F5F9]"
                  />
                  <input
                    type="text"
                    value={doc.url}
                    onChange={(e) =>
                      update({
                        documentation: (draft.documentation ?? []).map((d) =>
                          d.id === doc.id ? { ...d, url: e.target.value } : d
                        ),
                      })
                    }
                    className="rounded border border-[#1E3249] bg-[#0D1B2A] px-2.5 py-1.5 text-xs text-[#F1F5F9]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      update({
                        documentation: (draft.documentation ?? []).filter((d) => d.id !== doc.id),
                      })
                    }
                    className="cursor-pointer justify-self-start text-xs text-rose-300"
                  >
                    Quitar
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'variants' && (
        <ProductVariantsEditor
          attributes={draft.variantAttributes ?? []}
          variants={draft.variants ?? []}
          parentSku={draft.sku}
          onChangeAttributes={(next) => update({ variantAttributes: next })}
          onChangeVariants={(next) => update({ variants: next })}
        />
      )}

      {tab === 'configurator' && (
        <ProductConfiguratorEditor
          schema={draft.configuration}
          catalog={content.catalog}
          services={content.services}
          onChange={(next) => update({ configuration: next })}
        />
      )}

      {tab === 'relations' && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-lg border border-[#1E3249] bg-[#07111C] p-4">
            <h4 className="mb-2 text-xs font-semibold text-[#F1F5F9]">Servicios relacionados</h4>
            <div className="max-h-48 space-y-1.5 overflow-y-auto">
              {content.services.map((s) => (
                <label key={s.id} className="flex cursor-pointer items-center gap-2 text-xs text-[#CBD5E1]">
                  <input
                    type="checkbox"
                    checked={(draft.relatedServiceIds ?? []).includes(s.id)}
                    onChange={() =>
                      update({ relatedServiceIds: toggleId(draft.relatedServiceIds, s.id) })
                    }
                    className="h-3.5 w-3.5 accent-[#0284C7]"
                  />
                  <span>{s.title}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-[#1E3249] bg-[#07111C] p-4">
            <h4 className="mb-2 text-xs font-semibold text-[#F1F5F9]">Proyectos relacionados</h4>
            <div className="max-h-48 space-y-1.5 overflow-y-auto">
              {content.projects.map((p) => (
                <label key={p.id} className="flex cursor-pointer items-center gap-2 text-xs text-[#CBD5E1]">
                  <input
                    type="checkbox"
                    checked={(draft.relatedProjectIds ?? []).includes(p.id)}
                    onChange={() =>
                      update({ relatedProjectIds: toggleId(draft.relatedProjectIds, p.id) })
                    }
                    className="h-3.5 w-3.5 accent-[#0284C7]"
                  />
                  <span>{p.title}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-[#1E3249] bg-[#07111C] p-4">
            <h4 className="mb-2 text-xs font-semibold text-[#F1F5F9]">Productos compatibles</h4>
            <div className="max-h-48 space-y-1.5 overflow-y-auto">
              {content.catalog
                .filter((c) => c.id !== draft.id)
                .map((c) => (
                  <label key={c.id} className="flex cursor-pointer items-center gap-2 text-xs text-[#CBD5E1]">
                    <input
                      type="checkbox"
                      checked={(draft.compatibleCatalogIds ?? []).includes(c.id)}
                      onChange={() =>
                        update({
                          compatibleCatalogIds: toggleId(draft.compatibleCatalogIds, c.id),
                        })
                      }
                      className="h-3.5 w-3.5 accent-[#0284C7]"
                    />
                    <span>{c.name}</span>
                  </label>
                ))}
            </div>
          </div>

          <div className="rounded-lg border border-[#1E3249] bg-[#07111C] p-4">
            <h4 className="mb-2 text-xs font-semibold text-[#F1F5F9]">Accesorios</h4>
            <div className="max-h-48 space-y-1.5 overflow-y-auto">
              {content.catalog
                .filter((c) => c.id !== draft.id)
                .map((c) => (
                  <label key={c.id} className="flex cursor-pointer items-center gap-2 text-xs text-[#CBD5E1]">
                    <input
                      type="checkbox"
                      checked={(draft.accessoryCatalogIds ?? []).includes(c.id)}
                      onChange={() =>
                        update({
                          accessoryCatalogIds: toggleId(draft.accessoryCatalogIds, c.id),
                        })
                      }
                      className="h-3.5 w-3.5 accent-[#0284C7]"
                    />
                    <span>{c.name}</span>
                  </label>
                ))}
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
