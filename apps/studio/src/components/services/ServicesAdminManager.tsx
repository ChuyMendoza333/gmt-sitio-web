import { useState, type FormEvent } from 'react';
import {
  Archive,
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { DEFAULT_SERVICE_CATEGORIES, TECHNICAL_FIELD_PRESETS } from '@gmt/content';
import {
  TECHNICAL_FIELD_TYPE_LABELS,
  createId,
  ensureUniqueSlug,
  formatMXN,
  slugify,
  sortFields,
  validateSlugForSave,
  type FieldConditionOperator,
  type ServiceCategoryItem,
  type ServiceItem,
  type ServicePublicationStatus,
  type SiteContent,
  type TechnicalFieldDefinition,
  type TechnicalFieldType,
} from '@gmt/core';
import { ServiceSheetView } from '@gmt/ui';

interface ServicesAdminManagerProps {
  content: SiteContent;
  onUpdateContent: (next: SiteContent) => boolean | void;
  onNotify: (message: string) => void;
}

type InnerTab = 'servicios' | 'categorias';
type EditorSection = 'basico' | 'contenido' | 'media_faq' | 'relaciones' | 'campos';

const STATUS_LABELS: Record<ServicePublicationStatus, string> = {
  published: 'Publicado',
  draft: 'Borrador',
  archived: 'Archivado',
};

const FIELD_TYPES = Object.keys(TECHNICAL_FIELD_TYPE_LABELS) as TechnicalFieldType[];

function linesToArray(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

function arrayToLines(arr?: string[]): string {
  return (arr ?? []).join('\n');
}

export function ServicesAdminManager({
  content,
  onUpdateContent,
  onNotify,
}: ServicesAdminManagerProps) {
  const categories = [...(content.serviceCategories ?? DEFAULT_SERVICE_CATEGORIES)].sort(
    (a, b) => a.order - b.order
  );
  const services = [...content.services].sort(
    (a, b) => (a.displayOrder ?? 999) - (b.displayOrder ?? 999)
  );

  const [innerTab, setInnerTab] = useState<InnerTab>('servicios');
  const [editingService, setEditingService] = useState<ServiceItem | null>(null);
  const [editorSection, setEditorSection] = useState<EditorSection>('basico');
  const [slugError, setSlugError] = useState('');
  const [previewService, setPreviewService] = useState<ServiceItem | null>(null);

  const [editingCategory, setEditingCategory] = useState<ServiceCategoryItem | null>(null);
  const [categoryError, setCategoryError] = useState('');
  const [newSubName, setNewSubName] = useState('');

  const [editingFieldIdx, setEditingFieldIdx] = useState<number | null>(null);

  const handleCreateService = () => {
    setSlugError('');
    setEditorSection('basico');
    setEditingFieldIdx(null);
    setEditingService({
      id: createId('srv'),
      slug: '',
      index: String(services.length + 1).padStart(2, '0'),
      title: '',
      categoryId: categories[0]?.id,
      subcategoryId: categories[0]?.subcategories[0]?.id,
      summary: '',
      deliverables: [],
      typicalDuration: '',
      indicativeRateMXN: 0,
      status: 'draft',
      featured: false,
      displayOrder: services.length + 1,
      customFields: [],
    });
  };

  const handleDuplicateService = (source: ServiceItem) => {
    const usedSlugs = new Set(content.services.map((s) => s.slug));
    const newId = createId('srv');
    const copy: ServiceItem = {
      ...JSON.parse(JSON.stringify(source)),
      id: newId,
      slug: ensureUniqueSlug(`${source.slug}-copia`, usedSlugs, newId),
      title: `${source.title} (Copia)`,
      status: 'draft',
      displayOrder: services.length + 1,
    };
    const saved = onUpdateContent({
      ...content,
      services: [...content.services, copy],
    });
    if (saved !== false) {
      onNotify(`Servicio duplicado como borrador: "${copy.title}".`);
    }
  };

  const handleSetServiceStatus = (service: ServiceItem, nextStatus: ServicePublicationStatus) => {
    const saved = onUpdateContent({
      ...content,
      services: content.services.map((s) =>
        s.id === service.id ? { ...s, status: nextStatus } : s
      ),
    });
    if (saved !== false) {
      onNotify(`Estado cambiado a ${STATUS_LABELS[nextStatus]}.`);
    }
  };

  const handleDeleteService = (id: string) => {
    const saved = onUpdateContent({
      ...content,
      services: content.services.filter((s) => s.id !== id),
    });
    if (saved !== false) {
      onNotify('Servicio eliminado.');
    }
  };

  const handleMoveService = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= services.length) return;
    const reordered = [...services];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(target, 0, moved);
    const stamped = reordered.map((srv, idx) => ({ ...srv, displayOrder: idx + 1 }));
    onUpdateContent({ ...content, services: stamped });
  };

  const handleSaveService = (e: FormEvent) => {
    e.preventDefault();
    if (!editingService || !editingService.title.trim()) return;
    const slugCheck = validateSlugForSave(
      content.services,
      editingService.slug || editingService.title,
      editingService.id
    );
    if (!slugCheck.ok) {
      setSlugError(slugCheck.error);
      setEditorSection('basico');
      onNotify(slugCheck.error);
      return;
    }

    const fields = sortFields(editingService.customFields);
    const seenFieldIds = new Set<string>();
    for (const f of fields) {
      if (!f.id.trim() || !f.label.trim()) {
        setEditorSection('campos');
        onNotify('Todos los campos técnicos deben tener ID y etiqueta.');
        return;
      }
      if (seenFieldIds.has(f.id.trim())) {
        setEditorSection('campos');
        onNotify(`El ID de campo "${f.id}" está duplicado en este servicio.`);
        return;
      }
      seenFieldIds.add(f.id.trim());
    }

    setSlugError('');
    const exists = content.services.some((s) => s.id === editingService.id);
    const cleaned: ServiceItem = {
      ...editingService,
      slug: slugCheck.slug,
      title: editingService.title.trim(),
      deliverables: (editingService.deliverables ?? []).map((d) => d.trim()).filter(Boolean),
      problemsSolved: (editingService.problemsSolved ?? []).map((d) => d.trim()).filter(Boolean),
      scope: (editingService.scope ?? []).map((d) => d.trim()).filter(Boolean),
      applications: (editingService.applications ?? []).map((d) => d.trim()).filter(Boolean),
      technologies: (editingService.technologies ?? []).map((d) => d.trim()).filter(Boolean),
      clientRequirements: (editingService.clientRequirements ?? []).map((d) => d.trim()).filter(Boolean),
      exclusions: (editingService.exclusions ?? []).map((d) => d.trim()).filter(Boolean),
      customFields: fields.map((f, idx) => ({ ...f, order: idx + 1 })),
    };

    const saved = onUpdateContent({
      ...content,
      services: exists
        ? content.services.map((s) => (s.id === cleaned.id ? cleaned : s))
        : [...content.services, cleaned],
    });
    if (saved === false) return;
    setEditingService(null);
    setEditingFieldIdx(null);
    onNotify(exists ? 'Servicio actualizado.' : 'Servicio creado.');
  };

  const updateFieldAt = (idx: number, patch: Partial<TechnicalFieldDefinition>) => {
    if (!editingService) return;
    const list = sortFields(editingService.customFields);
    list[idx] = { ...list[idx], ...patch };
    setEditingService({ ...editingService, customFields: list });
  };

  const addCustomField = () => {
    if (!editingService) return;
    const list = sortFields(editingService.customFields);
    const nextIdx = list.length;
    list.push({
      id: `campo-${Date.now().toString(36)}`,
      label: 'Nuevo parámetro',
      type: 'text',
      required: false,
      order: nextIdx + 1,
    });
    setEditingService({ ...editingService, customFields: list });
    setEditingFieldIdx(nextIdx);
  };

  const applyFieldPreset = (presetKey: keyof typeof TECHNICAL_FIELD_PRESETS) => {
    if (!editingService) return;
    const preset = TECHNICAL_FIELD_PRESETS[presetKey];
    const current = sortFields(editingService.customFields);
    const existingIds = new Set(current.map((f) => f.id));
    const additions = preset.fields
      .filter((f) => !existingIds.has(f.id))
      .map((f, idx) => ({ ...f, order: current.length + idx + 1 }));
    setEditingService({ ...editingService, customFields: [...current, ...additions] });
    onNotify(`Se agregaron ${additions.length} campo(s) de plantilla "${preset.label}".`);
  };

  const moveField = (idx: number, delta: -1 | 1) => {
    if (!editingService) return;
    const list = sortFields(editingService.customFields);
    const target = idx + delta;
    if (target < 0 || target >= list.length) return;
    const [moved] = list.splice(idx, 1);
    list.splice(target, 0, moved);
    setEditingService({
      ...editingService,
      customFields: list.map((f, i) => ({ ...f, order: i + 1 })),
    });
    setEditingFieldIdx(target);
  };

  const handleSaveCategory = (e: FormEvent) => {
    e.preventDefault();
    if (!editingCategory || !editingCategory.name.trim()) return;
    const slugCheck = validateSlugForSave(
      categories,
      editingCategory.slug || editingCategory.name,
      editingCategory.id
    );
    if (!slugCheck.ok) {
      setCategoryError(slugCheck.error);
      return;
    }
    setCategoryError('');
    const exists = categories.some((c) => c.id === editingCategory.id);
    const cleaned: ServiceCategoryItem = {
      ...editingCategory,
      name: editingCategory.name.trim(),
      slug: slugCheck.slug,
      subcategories: editingCategory.subcategories.map((sub, i) => ({
        ...sub,
        order: i + 1,
      })),
    };
    const nextCats = exists
      ? categories.map((c) => (c.id === cleaned.id ? cleaned : c))
      : [...categories, cleaned];
    const saved = onUpdateContent({ ...content, serviceCategories: nextCats });
    if (saved === false) return;
    setEditingCategory(null);
    setNewSubName('');
    onNotify(exists ? 'Categoría actualizada.' : 'Categoría creada.');
  };

  const handleDeleteCategory = (catId: string) => {
    const affected = content.services.filter((s) => s.categoryId === catId).length;
    const nextCats = categories
      .filter((c) => c.id !== catId)
      .map((c, idx) => ({ ...c, order: idx + 1 }));
    const nextServices = content.services.map((s) =>
      s.categoryId === catId ? { ...s, categoryId: undefined, subcategoryId: undefined } : s
    );
    const saved = onUpdateContent({
      ...content,
      serviceCategories: nextCats,
      services: nextServices,
    });
    if (saved !== false) {
      onNotify(
        affected > 0
          ? `Categoría eliminada. ${affected} servicio(s) quedaron sin clasificar.`
          : 'Categoría eliminada.'
      );
    }
  };

  const handleMoveCategory = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= categories.length) return;
    const list = [...categories];
    const [moved] = list.splice(idx, 1);
    list.splice(target, 0, moved);
    onUpdateContent({
      ...content,
      serviceCategories: list.map((c, i) => ({ ...c, order: i + 1 })),
    });
  };

  const activeEditCategory = editingService
    ? categories.find((c) => c.id === editingService.categoryId)
    : undefined;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-1">
          <button
            type="button"
            onClick={() => {
              setInnerTab('servicios');
              setEditingCategory(null);
            }}
            className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              innerTab === 'servicios'
                ? 'bg-[#0284C7] text-white'
                : 'text-[#94A3B8] hover:text-[#F1F5F9]'
            }`}
          >
            Servicios ({services.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setInnerTab('categorias');
              setEditingService(null);
            }}
            className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              innerTab === 'categorias'
                ? 'bg-[#0284C7] text-white'
                : 'text-[#94A3B8] hover:text-[#F1F5F9]'
            }`}
          >
            Categorías ({categories.length})
          </button>
        </div>

        {innerTab === 'servicios' && !editingService && (
          <button
            type="button"
            onClick={handleCreateService}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-md bg-[#0284C7] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0369A1]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Nuevo servicio
          </button>
        )}

        {innerTab === 'categorias' && !editingCategory && (
          <button
            type="button"
            onClick={() => {
              setCategoryError('');
              setNewSubName('');
              setEditingCategory({
                id: createId('cat-srv'),
                name: '',
                slug: '',
                order: categories.length + 1,
                subcategories: [],
              });
            }}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-md bg-[#0284C7] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0369A1]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Nueva categoría
          </button>
        )}
      </div>

      {innerTab === 'servicios' && editingService && (
        <form
          onSubmit={handleSaveService}
          className="space-y-6 rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E3249] pb-4">
            <h3 className="font-['Manrope'] text-base font-semibold text-[#F8FAFC]">
              {content.services.some((s) => s.id === editingService.id)
                ? 'Editar ficha de servicio'
                : 'Nuevo servicio'}
            </h3>
            <button
              type="button"
              onClick={() => setPreviewService(editingService)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-[#26405D] bg-[#07111C] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] hover:border-[#38BDF8] hover:text-[#F8FAFC]"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              Previsualizar ficha
            </button>
          </div>

          <div className="flex flex-wrap gap-1 border-b border-[#1E3249] pb-3">
            {(
              [
                { id: 'basico', label: 'Básicos y clasificación' },
                { id: 'contenido', label: 'Contenido técnico' },
                { id: 'media_faq', label: 'Media, docs y FAQ' },
                { id: 'relaciones', label: 'Relaciones' },
                {
                  id: 'campos',
                  label: `Campos dinámicos (${editingService.customFields?.length ?? 0})`,
                },
              ] as Array<{ id: EditorSection; label: string }>
            ).map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => setEditorSection(sec.id)}
                className={`cursor-pointer rounded px-3 py-1.5 text-xs font-medium ${
                  editorSection === sec.id
                    ? 'bg-[#112236] text-[#38BDF8]'
                    : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                {sec.label}
              </button>
            ))}
          </div>

          {editorSection === 'basico' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">Índice</label>
                <input
                  type="text"
                  value={editingService.index}
                  onChange={(e) => setEditingService({ ...editingService, index: e.target.value })}
                  className="mt-1 h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 font-['IBM_Plex_Mono'] text-sm text-[#F1F5F9]"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs font-medium text-[#CBD5E1]">
                  Nombre del servicio *
                </label>
                <input
                  type="text"
                  required
                  value={editingService.title}
                  onChange={(e) => setEditingService({ ...editingService, title: e.target.value })}
                  className="mt-1 h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 text-sm text-[#F1F5F9]"
                />
              </div>

              <div className="sm:col-span-4">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-medium text-[#CBD5E1]">
                    Slug (URL permanente) *
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setSlugError('');
                      setEditingService({
                        ...editingService,
                        slug: slugify(editingService.title),
                      });
                    }}
                    className="cursor-pointer text-[11px] font-medium text-[#38BDF8] hover:underline"
                  >
                    Generar desde nombre
                  </button>
                </div>
                <input
                  type="text"
                  required
                  value={editingService.slug}
                  onChange={(e) => {
                    setSlugError('');
                    setEditingService({ ...editingService, slug: e.target.value });
                  }}
                  className="mt-1 h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 font-['IBM_Plex_Mono'] text-xs text-[#F1F5F9]"
                />
                {slugError && (
                  <p role="alert" className="mt-1 text-[11px] font-medium text-[#FCA5A5]">
                    {slugError}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#CBD5E1]">Categoría</label>
                <select
                  value={editingService.categoryId ?? ''}
                  onChange={(e) => {
                    const nextCatId = e.target.value || undefined;
                    const nextCat = categories.find((c) => c.id === nextCatId);
                    setEditingService({
                      ...editingService,
                      categoryId: nextCatId,
                      subcategoryId: nextCat?.subcategories[0]?.id,
                    });
                  }}
                  className="mt-1 h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 text-sm text-[#F1F5F9]"
                >
                  <option value="">Sin categoría</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#CBD5E1]">Subcategoría</label>
                <select
                  value={editingService.subcategoryId ?? ''}
                  disabled={!activeEditCategory}
                  onChange={(e) =>
                    setEditingService({
                      ...editingService,
                      subcategoryId: e.target.value || undefined,
                    })
                  }
                  className="mt-1 h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 text-sm text-[#F1F5F9] disabled:opacity-50"
                >
                  <option value="">Sin subcategoría</option>
                  {(activeEditCategory?.subcategories ?? []).map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-4">
                <label className="block text-xs font-medium text-[#CBD5E1]">
                  Descripción breve
                </label>
                <textarea
                  rows={2}
                  value={editingService.summary}
                  onChange={(e) => setEditingService({ ...editingService, summary: e.target.value })}
                  className="mt-1 w-full rounded-md border border-[#26405D] bg-[#07111C] p-3 text-sm text-[#F1F5F9]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#CBD5E1]">
                  Modalidad de contratación (opcional)
                </label>
                <input
                  type="text"
                  value={editingService.engagementModel ?? ''}
                  onChange={(e) =>
                    setEditingService({ ...editingService, engagementModel: e.target.value })
                  }
                  placeholder="Ej. Llave en mano, por fase, horas de ingeniería"
                  className="mt-1 h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 text-sm text-[#F1F5F9]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">
                  Tiempo estimado (opcional)
                </label>
                <input
                  type="text"
                  value={editingService.typicalDuration}
                  onChange={(e) =>
                    setEditingService({ ...editingService, typicalDuration: e.target.value })
                  }
                  className="mt-1 h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 text-sm text-[#F1F5F9]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">
                  Precio indicativo MXN (0 = ocultar)
                </label>
                <input
                  type="number"
                  min={0}
                  value={editingService.indicativeRateMXN}
                  onChange={(e) =>
                    setEditingService({
                      ...editingService,
                      indicativeRateMXN: Number(e.target.value) || 0,
                    })
                  }
                  className="mt-1 h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 font-['IBM_Plex_Mono'] text-sm text-[#F1F5F9]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#CBD5E1]">
                  Estado de publicación
                </label>
                <select
                  value={editingService.status ?? 'published'}
                  onChange={(e) =>
                    setEditingService({
                      ...editingService,
                      status: e.target.value as ServicePublicationStatus,
                    })
                  }
                  className="mt-1 h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 text-sm text-[#F1F5F9]"
                >
                  <option value="published">Publicado</option>
                  <option value="draft">Borrador</option>
                  <option value="archived">Archivado</option>
                </select>
              </div>

              <div className="flex items-end sm:col-span-2">
                <label className="flex h-10 cursor-pointer items-center gap-2 text-xs font-medium text-[#CBD5E1]">
                  <input
                    type="checkbox"
                    checked={Boolean(editingService.featured)}
                    onChange={(e) =>
                      setEditingService({ ...editingService, featured: e.target.checked })
                    }
                    className="h-4 w-4 accent-[#0284C7]"
                  />
                  Mostrar en servicios destacados
                </label>
              </div>
            </div>
          )}

          {editorSection === 'contenido' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">
                  Descripción técnica
                </label>
                <textarea
                  rows={4}
                  value={editingService.technicalDescription ?? ''}
                  onChange={(e) =>
                    setEditingService({ ...editingService, technicalDescription: e.target.value })
                  }
                  className="mt-1 w-full rounded-md border border-[#26405D] bg-[#07111C] p-3 text-sm text-[#F1F5F9]"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1]">
                    Entregables (uno por línea)
                  </label>
                  <textarea
                    rows={4}
                    value={arrayToLines(editingService.deliverables)}
                    onChange={(e) =>
                      setEditingService({
                        ...editingService,
                        deliverables: e.target.value.split('\n'),
                      })
                    }
                    className="mt-1 w-full rounded-md border border-[#26405D] bg-[#07111C] p-3 text-xs text-[#F1F5F9]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1]">
                    Problemáticas que resuelve (una por línea)
                  </label>
                  <textarea
                    rows={4}
                    value={arrayToLines(editingService.problemsSolved)}
                    onChange={(e) =>
                      setEditingService({
                        ...editingService,
                        problemsSolved: linesToArray(e.target.value),
                      })
                    }
                    className="mt-1 w-full rounded-md border border-[#26405D] bg-[#07111C] p-3 text-xs text-[#F1F5F9]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1]">
                    Alcance del servicio (uno por línea)
                  </label>
                  <textarea
                    rows={4}
                    value={arrayToLines(editingService.scope)}
                    onChange={(e) =>
                      setEditingService({ ...editingService, scope: linesToArray(e.target.value) })
                    }
                    className="mt-1 w-full rounded-md border border-[#26405D] bg-[#07111C] p-3 text-xs text-[#F1F5F9]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1]">
                    Aplicaciones industriales (una por línea)
                  </label>
                  <textarea
                    rows={4}
                    value={arrayToLines(editingService.applications)}
                    onChange={(e) =>
                      setEditingService({
                        ...editingService,
                        applications: linesToArray(e.target.value),
                      })
                    }
                    className="mt-1 w-full rounded-md border border-[#26405D] bg-[#07111C] p-3 text-xs text-[#F1F5F9]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1]">
                    Tecnologías relacionadas (una por línea)
                  </label>
                  <textarea
                    rows={3}
                    value={arrayToLines(editingService.technologies)}
                    onChange={(e) =>
                      setEditingService({
                        ...editingService,
                        technologies: linesToArray(e.target.value),
                      })
                    }
                    className="mt-1 w-full rounded-md border border-[#26405D] bg-[#07111C] p-3 text-xs text-[#F1F5F9]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1]">
                    Requisitos del cliente (uno por línea)
                  </label>
                  <textarea
                    rows={3}
                    value={arrayToLines(editingService.clientRequirements)}
                    onChange={(e) =>
                      setEditingService({
                        ...editingService,
                        clientRequirements: linesToArray(e.target.value),
                      })
                    }
                    className="mt-1 w-full rounded-md border border-[#26405D] bg-[#07111C] p-3 text-xs text-[#F1F5F9]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#CBD5E1]">
                    Exclusiones (una por línea)
                  </label>
                  <textarea
                    rows={3}
                    value={arrayToLines(editingService.exclusions)}
                    onChange={(e) =>
                      setEditingService({
                        ...editingService,
                        exclusions: linesToArray(e.target.value),
                      })
                    }
                    className="mt-1 w-full rounded-md border border-[#26405D] bg-[#07111C] p-3 text-xs text-[#F1F5F9]"
                  />
                </div>
              </div>
            </div>
          )}

          {editorSection === 'media_faq' && (
            <div className="space-y-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-[#F1F5F9]">Galería multimedia</p>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingService({
                        ...editingService,
                        media: [
                          ...(editingService.media ?? []),
                          { id: createId('med'), url: '', caption: '', alt: '' },
                        ],
                      })
                    }
                    className="cursor-pointer text-xs font-medium text-[#38BDF8] hover:underline"
                  >
                    + Agregar imagen
                  </button>
                </div>
                {(editingService.media ?? []).map((m, idx) => (
                  <div key={m.id} className="grid grid-cols-1 gap-2 rounded border border-[#1E3249] bg-[#07111C] p-3 sm:grid-cols-12">
                    <input
                      type="text"
                      placeholder="/images/foto.jpg"
                      value={m.url}
                      onChange={(e) => {
                        const list = [...(editingService.media ?? [])];
                        list[idx] = { ...m, url: e.target.value };
                        setEditingService({ ...editingService, media: list });
                      }}
                      className="h-9 rounded border border-[#26405D] bg-[#0D1B2A] px-2.5 text-xs text-[#F1F5F9] sm:col-span-6"
                    />
                    <input
                      type="text"
                      placeholder="Pie de foto"
                      value={m.caption ?? ''}
                      onChange={(e) => {
                        const list = [...(editingService.media ?? [])];
                        list[idx] = { ...m, caption: e.target.value };
                        setEditingService({ ...editingService, media: list });
                      }}
                      className="h-9 rounded border border-[#26405D] bg-[#0D1B2A] px-2.5 text-xs text-[#F1F5F9] sm:col-span-5"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setEditingService({
                          ...editingService,
                          media: (editingService.media ?? []).filter((x) => x.id !== m.id),
                        })
                      }
                      className="inline-flex h-9 cursor-pointer items-center justify-center rounded border border-[#1E3249] text-[#94A3B8] hover:text-[#FCA5A5] sm:col-span-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="space-y-3 border-t border-[#1E3249] pt-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-[#F1F5F9]">Documentación</p>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingService({
                        ...editingService,
                        documentation: [
                          ...(editingService.documentation ?? []),
                          { id: createId('doc'), label: '', url: '', format: 'PDF' },
                        ],
                      })
                    }
                    className="cursor-pointer text-xs font-medium text-[#38BDF8] hover:underline"
                  >
                    + Agregar documento
                  </button>
                </div>
                {(editingService.documentation ?? []).map((doc, idx) => (
                  <div key={doc.id} className="grid grid-cols-1 gap-2 rounded border border-[#1E3249] bg-[#07111C] p-3 sm:grid-cols-12">
                    <input
                      type="text"
                      placeholder="Nombre del documento"
                      value={doc.label}
                      onChange={(e) => {
                        const list = [...(editingService.documentation ?? [])];
                        list[idx] = { ...doc, label: e.target.value };
                        setEditingService({ ...editingService, documentation: list });
                      }}
                      className="h-9 rounded border border-[#26405D] bg-[#0D1B2A] px-2.5 text-xs text-[#F1F5F9] sm:col-span-4"
                    />
                    <input
                      type="text"
                      placeholder="URL o ruta pública"
                      value={doc.url}
                      onChange={(e) => {
                        const list = [...(editingService.documentation ?? [])];
                        list[idx] = { ...doc, url: e.target.value };
                        setEditingService({ ...editingService, documentation: list });
                      }}
                      className="h-9 rounded border border-[#26405D] bg-[#0D1B2A] px-2.5 text-xs text-[#F1F5F9] sm:col-span-5"
                    />
                    <input
                      type="text"
                      placeholder="PDF"
                      value={doc.format ?? ''}
                      onChange={(e) => {
                        const list = [...(editingService.documentation ?? [])];
                        list[idx] = { ...doc, format: e.target.value };
                        setEditingService({ ...editingService, documentation: list });
                      }}
                      className="h-9 rounded border border-[#26405D] bg-[#0D1B2A] px-2.5 text-xs text-[#F1F5F9] sm:col-span-2"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setEditingService({
                          ...editingService,
                          documentation: (editingService.documentation ?? []).filter(
                            (x) => x.id !== doc.id
                          ),
                        })
                      }
                      className="inline-flex h-9 cursor-pointer items-center justify-center rounded border border-[#1E3249] text-[#94A3B8] hover:text-[#FCA5A5] sm:col-span-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="space-y-3 border-t border-[#1E3249] pt-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-[#F1F5F9]">Preguntas frecuentes</p>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingService({
                        ...editingService,
                        faqs: [
                          ...(editingService.faqs ?? []),
                          { id: createId('faq'), question: '', answer: '' },
                        ],
                      })
                    }
                    className="cursor-pointer text-xs font-medium text-[#38BDF8] hover:underline"
                  >
                    + Agregar pregunta
                  </button>
                </div>
                {(editingService.faqs ?? []).map((faq, idx) => (
                  <div key={faq.id} className="space-y-2 rounded border border-[#1E3249] bg-[#07111C] p-3">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Pregunta"
                        value={faq.question}
                        onChange={(e) => {
                          const list = [...(editingService.faqs ?? [])];
                          list[idx] = { ...faq, question: e.target.value };
                          setEditingService({ ...editingService, faqs: list });
                        }}
                        className="h-9 flex-1 rounded border border-[#26405D] bg-[#0D1B2A] px-2.5 text-xs text-[#F1F5F9]"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setEditingService({
                            ...editingService,
                            faqs: (editingService.faqs ?? []).filter((x) => x.id !== faq.id),
                          })
                        }
                        className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded border border-[#1E3249] text-[#94A3B8] hover:text-[#FCA5A5]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      placeholder="Respuesta"
                      value={faq.answer}
                      onChange={(e) => {
                        const list = [...(editingService.faqs ?? [])];
                        list[idx] = { ...faq, answer: e.target.value };
                        setEditingService({ ...editingService, faqs: list });
                      }}
                      className="w-full rounded border border-[#26405D] bg-[#0D1B2A] p-2.5 text-xs text-[#F1F5F9]"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {editorSection === 'relaciones' && (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <p className="text-xs font-semibold text-[#F1F5F9]">Proyectos relacionados (por ID)</p>
                <div className="mt-3 space-y-2 rounded border border-[#1E3249] bg-[#07111C] p-3">
                  {content.projects.map((p) => {
                    const checked = (editingService.relatedProjectIds ?? []).includes(p.id);
                    return (
                      <label key={p.id} className="flex cursor-pointer items-center gap-2 text-xs text-[#CBD5E1]">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => {
                            const current = editingService.relatedProjectIds ?? [];
                            setEditingService({
                              ...editingService,
                              relatedProjectIds: checked
                                ? current.filter((id) => id !== p.id)
                                : [...current, p.id],
                            });
                          }}
                          className="accent-[#0284C7]"
                        />
                        <span>{p.title}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#F1F5F9]">Productos relacionados (por ID)</p>
                <div className="mt-3 space-y-2 rounded border border-[#1E3249] bg-[#07111C] p-3">
                  {content.catalog.map((c) => {
                    const checked = (editingService.relatedCatalogIds ?? []).includes(c.id);
                    return (
                      <label key={c.id} className="flex cursor-pointer items-center gap-2 text-xs text-[#CBD5E1]">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => {
                            const current = editingService.relatedCatalogIds ?? [];
                            setEditingService({
                              ...editingService,
                              relatedCatalogIds: checked
                                ? current.filter((id) => id !== c.id)
                                : [...current, c.id],
                            });
                          }}
                          className="accent-[#0284C7]"
                        />
                        <span>
                          <span className="font-['IBM_Plex_Mono'] text-[#38BDF8]">{c.sku}</span> · {c.name}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {editorSection === 'campos' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-[#94A3B8]">
                  Define parámetros técnicos personalizados para este servicio (sin cálculos automáticos).
                </p>
                <button
                  type="button"
                  onClick={addCustomField}
                  className="inline-flex cursor-pointer items-center gap-1 rounded bg-[#0284C7] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0369A1]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Agregar campo
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 rounded border border-[#1E3249] bg-[#07111C] p-3 text-[11px]">
                <span className="text-[#94A3B8]">Plantillas opcionales:</span>
                {(Object.keys(TECHNICAL_FIELD_PRESETS) as Array<keyof typeof TECHNICAL_FIELD_PRESETS>).map(
                  (key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => applyFieldPreset(key)}
                      className="cursor-pointer rounded border border-[#26405D] bg-[#0D1B2A] px-2.5 py-1 text-[#CBD5E1] hover:border-[#38BDF8]"
                    >
                      + {TECHNICAL_FIELD_PRESETS[key].label}
                    </button>
                  )
                )}
              </div>

              {sortFields(editingService.customFields).length === 0 ? (
                <p className="rounded border border-[#1E3249] bg-[#07111C] p-6 text-center text-xs text-[#94A3B8]">
                  Este servicio aún no tiene campos técnicos configurados.
                </p>
              ) : (
                <div className="space-y-3">
                  {sortFields(editingService.customFields).map((field, idx, arr) => {
                    const expanded = editingFieldIdx === idx;
                    return (
                      <div
                        key={`${field.id}-${idx}`}
                        className="rounded-md border border-[#1E3249] bg-[#07111C] p-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingFieldIdx(expanded ? null : idx)}
                            className="cursor-pointer text-left text-xs font-semibold text-[#F1F5F9] hover:text-[#38BDF8]"
                          >
                            {idx + 1}. {field.label}{' '}
                            <span className="font-['IBM_Plex_Mono'] font-normal text-[#94A3B8]">
                              ({TECHNICAL_FIELD_TYPE_LABELS[field.type]}
                              {field.required ? ' · obligatorio' : ''})
                            </span>
                          </button>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveField(idx, -1)}
                              className="cursor-pointer rounded border border-[#26405D] p-1 text-[#CBD5E1] disabled:opacity-40"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === arr.length - 1}
                              onClick={() => moveField(idx, 1)}
                              className="cursor-pointer rounded border border-[#26405D] p-1 text-[#CBD5E1] disabled:opacity-40"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const next = arr.filter((_, i) => i !== idx);
                                setEditingService({
                                  ...editingService,
                                  customFields: next.map((f, i) => ({ ...f, order: i + 1 })),
                                });
                                setEditingFieldIdx(null);
                              }}
                              className="cursor-pointer rounded border border-[#1E3249] p-1 text-[#94A3B8] hover:text-[#FCA5A5]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        {expanded && (
                          <div className="mt-3 grid grid-cols-1 gap-3 border-t border-[#1E3249] pt-3 sm:grid-cols-3">
                            <div>
                              <label className="block text-[11px] text-[#94A3B8]">ID único</label>
                              <input
                                type="text"
                                value={field.id}
                                onChange={(e) =>
                                  updateFieldAt(idx, { id: slugify(e.target.value) || e.target.value })
                                }
                                className="mt-1 h-9 w-full rounded border border-[#26405D] bg-[#0D1B2A] px-2 font-['IBM_Plex_Mono'] text-xs text-[#F1F5F9]"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] text-[#94A3B8]">Etiqueta</label>
                              <input
                                type="text"
                                value={field.label}
                                onChange={(e) => updateFieldAt(idx, { label: e.target.value })}
                                className="mt-1 h-9 w-full rounded border border-[#26405D] bg-[#0D1B2A] px-2 text-xs text-[#F1F5F9]"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] text-[#94A3B8]">Tipo</label>
                              <select
                                value={field.type}
                                onChange={(e) =>
                                  updateFieldAt(idx, { type: e.target.value as TechnicalFieldType })
                                }
                                className="mt-1 h-9 w-full rounded border border-[#26405D] bg-[#0D1B2A] px-2 text-xs text-[#F1F5F9]"
                              >
                                {FIELD_TYPES.map((t) => (
                                  <option key={t} value={t}>
                                    {TECHNICAL_FIELD_TYPE_LABELS[t]}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div className="sm:col-span-2">
                              <label className="block text-[11px] text-[#94A3B8]">Descripción / ayuda</label>
                              <input
                                type="text"
                                value={field.description ?? ''}
                                onChange={(e) => updateFieldAt(idx, { description: e.target.value })}
                                className="mt-1 h-9 w-full rounded border border-[#26405D] bg-[#0D1B2A] px-2 text-xs text-[#F1F5F9]"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] text-[#94A3B8]">Unidad por defecto</label>
                              <input
                                type="text"
                                value={field.unit ?? ''}
                                onChange={(e) => updateFieldAt(idx, { unit: e.target.value })}
                                placeholder="mm, VCA, kW..."
                                className="mt-1 h-9 w-full rounded border border-[#26405D] bg-[#0D1B2A] px-2 font-['IBM_Plex_Mono'] text-xs text-[#F1F5F9]"
                              />
                            </div>

                            {(field.type === 'select' || field.type === 'multiselect') && (
                              <div className="sm:col-span-3">
                                <label className="block text-[11px] text-[#94A3B8]">
                                  Opciones (separadas por coma)
                                </label>
                                <input
                                  type="text"
                                  value={(field.options ?? []).join(', ')}
                                  onChange={(e) =>
                                    updateFieldAt(idx, {
                                      options: e.target.value
                                        .split(',')
                                        .map((s) => s.trim())
                                        .filter(Boolean),
                                    })
                                  }
                                  className="mt-1 h-9 w-full rounded border border-[#26405D] bg-[#0D1B2A] px-2 text-xs text-[#F1F5F9]"
                                />
                              </div>
                            )}

                            {(field.type === 'dimension' || field.type === 'electrical') && (
                              <div className="sm:col-span-2">
                                <label className="block text-[11px] text-[#94A3B8]">
                                  Unidades seleccionables (coma)
                                </label>
                                <input
                                  type="text"
                                  value={(field.unitOptions ?? []).join(', ')}
                                  onChange={(e) =>
                                    updateFieldAt(idx, {
                                      unitOptions: e.target.value
                                        .split(',')
                                        .map((s) => s.trim())
                                        .filter(Boolean),
                                    })
                                  }
                                  placeholder="mm, cm, m, in"
                                  className="mt-1 h-9 w-full rounded border border-[#26405D] bg-[#0D1B2A] px-2 font-['IBM_Plex_Mono'] text-xs text-[#F1F5F9]"
                                />
                              </div>
                            )}

                            <div>
                              <label className="block text-[11px] text-[#94A3B8]">Valor inicial</label>
                              <input
                                type="text"
                                value={String(field.defaultValue ?? '')}
                                onChange={(e) =>
                                  updateFieldAt(idx, {
                                    defaultValue: e.target.value || undefined,
                                  })
                                }
                                className="mt-1 h-9 w-full rounded border border-[#26405D] bg-[#0D1B2A] px-2 text-xs text-[#F1F5F9]"
                              />
                            </div>

                            <div className="flex items-end">
                              <label className="flex h-9 cursor-pointer items-center gap-2 text-xs text-[#CBD5E1]">
                                <input
                                  type="checkbox"
                                  checked={field.required}
                                  onChange={(e) =>
                                    updateFieldAt(idx, { required: e.target.checked })
                                  }
                                  className="accent-[#0284C7]"
                                />
                                Obligatorio
                              </label>
                            </div>

                            <div className="grid grid-cols-2 gap-2 sm:col-span-2">
                              <input
                                type="number"
                                placeholder="Min"
                                value={field.validations?.min ?? ''}
                                onChange={(e) =>
                                  updateFieldAt(idx, {
                                    validations: {
                                      ...field.validations,
                                      min: e.target.value === '' ? undefined : Number(e.target.value),
                                    },
                                  })
                                }
                                className="h-9 rounded border border-[#26405D] bg-[#0D1B2A] px-2 text-xs text-[#F1F5F9]"
                              />
                              <input
                                type="number"
                                placeholder="Max"
                                value={field.validations?.max ?? ''}
                                onChange={(e) =>
                                  updateFieldAt(idx, {
                                    validations: {
                                      ...field.validations,
                                      max: e.target.value === '' ? undefined : Number(e.target.value),
                                    },
                                  })
                                }
                                className="h-9 rounded border border-[#26405D] bg-[#0D1B2A] px-2 text-xs text-[#F1F5F9]"
                              />
                            </div>

                            <div className="grid grid-cols-1 gap-2 border-t border-[#1E3249] pt-2 sm:col-span-3 sm:grid-cols-3">
                              <select
                                value={field.condition?.fieldId ?? ''}
                                onChange={(e) => {
                                  const targetId = e.target.value;
                                  updateFieldAt(idx, {
                                    condition: targetId
                                      ? {
                                          fieldId: targetId,
                                          operator: field.condition?.operator ?? 'filled',
                                          value: field.condition?.value,
                                        }
                                      : undefined,
                                  });
                                }}
                                className="h-9 rounded border border-[#26405D] bg-[#0D1B2A] px-2 text-xs text-[#F1F5F9]"
                              >
                                <option value="">Mostrar siempre</option>
                                {arr
                                  .filter((other) => other.id !== field.id)
                                  .map((other) => (
                                    <option key={other.id} value={other.id}>
                                      Si "{other.label}"...
                                    </option>
                                  ))}
                              </select>
                              {field.condition && (
                                <>
                                  <select
                                    value={field.condition.operator}
                                    onChange={(e) =>
                                      updateFieldAt(idx, {
                                        condition: {
                                          ...field.condition!,
                                          operator: e.target.value as FieldConditionOperator,
                                        },
                                      })
                                    }
                                    className="h-9 rounded border border-[#26405D] bg-[#0D1B2A] px-2 text-xs text-[#F1F5F9]"
                                  >
                                    <option value="filled">tiene valor</option>
                                    <option value="equals">es igual a</option>
                                    <option value="not_equals">es distinto de</option>
                                    <option value="includes">contiene</option>
                                  </select>
                                  {field.condition.operator !== 'filled' && (
                                    <input
                                      type="text"
                                      placeholder="Valor"
                                      value={String(field.condition.value ?? '')}
                                      onChange={(e) =>
                                        updateFieldAt(idx, {
                                          condition: {
                                            ...field.condition!,
                                            value: e.target.value,
                                          },
                                        })
                                      }
                                      className="h-9 rounded border border-[#26405D] bg-[#0D1B2A] px-2 text-xs text-[#F1F5F9]"
                                    />
                                  )}
                                </>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-[#1E3249] pt-4">
            <button
              type="button"
              onClick={() => {
                setEditingService(null);
                setEditingFieldIdx(null);
              }}
              className="min-h-[40px] cursor-pointer rounded-md border border-[#26405D] px-4 py-2 text-xs font-medium text-[#CBD5E1] hover:bg-[#112236]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-[40px] cursor-pointer rounded-md bg-[#0284C7] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0369A1]"
            >
              Guardar servicio
            </button>
          </div>
        </form>
      )}

      {innerTab === 'servicios' && !editingService && (
        <div className="divide-y divide-[#1E3249] rounded-lg border border-[#1E3249] bg-[#0D1B2A]">
          {services.map((s, idx) => {
            const cat = categories.find((c) => c.id === s.categoryId);
            const status = s.status ?? 'published';
            return (
              <div
                key={s.id}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#F1F5F9]">
                    <span className="mr-2 font-['IBM_Plex_Mono'] text-xs text-[#38BDF8]">
                      {s.index}.
                    </span>
                    {s.title}
                  </p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
                    <span>{STATUS_LABELS[status]}</span>
                    {cat && <span>· {cat.name}</span>}
                    {s.featured && <span className="text-[#38BDF8]">· Destacado</span>}
                    {s.typicalDuration && <span>· {s.typicalDuration}</span>}
                    {s.indicativeRateMXN > 0 && (
                      <span>· Desde {formatMXN(s.indicativeRateMXN)}</span>
                    )}
                    {(s.customFields?.length ?? 0) > 0 && (
                      <span>· {s.customFields!.length} campos</span>
                    )}
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleMoveService(idx, -1)}
                    aria-label="Subir"
                    className="cursor-pointer rounded border border-[#26405D] p-1.5 text-[#CBD5E1] disabled:opacity-35"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === services.length - 1}
                    onClick={() => handleMoveService(idx, 1)}
                    aria-label="Bajar"
                    className="cursor-pointer rounded border border-[#26405D] p-1.5 text-[#CBD5E1] disabled:opacity-35"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewService(s)}
                    aria-label="Previsualizar"
                    className="cursor-pointer rounded border border-[#26405D] p-1.5 text-[#CBD5E1] hover:border-[#38BDF8]"
                  >
                    <Eye className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicateService(s)}
                    aria-label="Duplicar"
                    className="cursor-pointer rounded border border-[#26405D] p-1.5 text-[#CBD5E1] hover:border-[#38BDF8]"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleSetServiceStatus(s, status === 'archived' ? 'published' : 'archived')
                    }
                    aria-label={status === 'archived' ? 'Restaurar' : 'Archivar'}
                    className="cursor-pointer rounded border border-[#26405D] p-1.5 text-[#CBD5E1] hover:border-[#38BDF8]"
                  >
                    <Archive className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSlugError('');
                      setEditorSection('basico');
                      setEditingFieldIdx(null);
                      setEditingService(s);
                    }}
                    className="cursor-pointer rounded border border-[#26405D] px-3 py-1.5 text-xs font-medium text-[#F1F5F9] hover:bg-[#112236]"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteService(s.id)}
                    className="cursor-pointer rounded border border-[#1E3249] px-2.5 py-1.5 text-xs text-[#94A3B8] hover:border-[#7F1D1D] hover:text-[#F87171]"
                  >
                    Eliminar
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {innerTab === 'categorias' && editingCategory && (
        <form
          onSubmit={handleSaveCategory}
          className="space-y-4 rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-6"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">Nombre *</label>
              <input
                type="text"
                required
                value={editingCategory.name}
                onChange={(e) => setEditingCategory({ ...editingCategory, name: e.target.value })}
                className="mt-1 h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 text-sm text-[#F1F5F9]"
              />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-medium text-[#CBD5E1]">Slug *</label>
                <button
                  type="button"
                  onClick={() =>
                    setEditingCategory({
                      ...editingCategory,
                      slug: slugify(editingCategory.name),
                    })
                  }
                  className="cursor-pointer text-[11px] text-[#38BDF8] hover:underline"
                >
                  Generar
                </button>
              </div>
              <input
                type="text"
                required
                value={editingCategory.slug}
                onChange={(e) => setEditingCategory({ ...editingCategory, slug: e.target.value })}
                className="mt-1 h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 font-['IBM_Plex_Mono'] text-xs text-[#F1F5F9]"
              />
            </div>
          </div>

          {categoryError && (
            <p role="alert" className="text-xs font-medium text-[#FCA5A5]">
              {categoryError}
            </p>
          )}

          <div className="space-y-2 border-t border-[#1E3249] pt-4">
            <p className="text-xs font-semibold text-[#F1F5F9]">Subcategorías</p>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Nueva subcategoría"
                value={newSubName}
                onChange={(e) => setNewSubName(e.target.value)}
                className="h-9 flex-1 rounded border border-[#26405D] bg-[#07111C] px-3 text-xs text-[#F1F5F9]"
              />
              <button
                type="button"
                onClick={() => {
                  const trimmed = newSubName.trim();
                  if (!trimmed) return;
                  const used = new Set(editingCategory.subcategories.map((s) => s.slug));
                  const id = createId('sub');
                  setEditingCategory({
                    ...editingCategory,
                    subcategories: [
                      ...editingCategory.subcategories,
                      {
                        id,
                        name: trimmed,
                        slug: ensureUniqueSlug(trimmed, used, id),
                        order: editingCategory.subcategories.length + 1,
                      },
                    ],
                  });
                  setNewSubName('');
                }}
                className="cursor-pointer rounded bg-[#0284C7] px-3 text-xs font-semibold text-white"
              >
                Agregar
              </button>
            </div>
            <div className="space-y-1.5 pt-2">
              {editingCategory.subcategories.map((sub, sIdx) => (
                <div
                  key={sub.id}
                  className="flex items-center justify-between gap-2 rounded border border-[#1E3249] bg-[#07111C] px-3 py-2 text-xs text-[#CBD5E1]"
                >
                  <span>{sub.name}</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={sIdx === 0}
                      onClick={() => {
                        const list = [...editingCategory.subcategories];
                        const [moved] = list.splice(sIdx, 1);
                        list.splice(sIdx - 1, 0, moved);
                        setEditingCategory({ ...editingCategory, subcategories: list });
                      }}
                      className="cursor-pointer rounded border border-[#26405D] p-1 disabled:opacity-35"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingCategory({
                          ...editingCategory,
                          subcategories: editingCategory.subcategories.filter((x) => x.id !== sub.id),
                        })
                      }
                      className="cursor-pointer rounded border border-[#1E3249] p-1 text-[#94A3B8] hover:text-[#FCA5A5]"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-[#1E3249] pt-4">
            <button
              type="button"
              onClick={() => setEditingCategory(null)}
              className="min-h-[40px] cursor-pointer rounded border border-[#26405D] px-4 py-2 text-xs text-[#CBD5E1]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-[40px] cursor-pointer rounded bg-[#0284C7] px-4 py-2 text-xs font-semibold text-white"
            >
              Guardar categoría
            </button>
          </div>
        </form>
      )}

      {innerTab === 'categorias' && !editingCategory && (
        <div className="divide-y divide-[#1E3249] rounded-lg border border-[#1E3249] bg-[#0D1B2A]">
          {categories.map((cat, idx) => {
            const count = content.services.filter((s) => s.categoryId === cat.id).length;
            return (
              <div
                key={cat.id}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-sm font-semibold text-[#F1F5F9]">{cat.name}</p>
                  <p className="mt-0.5 text-xs text-[#94A3B8]">
                    {cat.subcategories.length} subcategorías · {count} servicio(s) asignados
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleMoveCategory(idx, -1)}
                    className="cursor-pointer rounded border border-[#26405D] p-1.5 text-[#CBD5E1] disabled:opacity-35"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === categories.length - 1}
                    onClick={() => handleMoveCategory(idx, 1)}
                    className="cursor-pointer rounded border border-[#26405D] p-1.5 text-[#CBD5E1] disabled:opacity-35"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCategoryError('');
                      setEditingCategory(cat);
                    }}
                    className="cursor-pointer rounded border border-[#26405D] px-3 py-1.5 text-xs text-[#F1F5F9]"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteCategory(cat.id)}
                    className="cursor-pointer rounded border border-[#1E3249] px-2.5 py-1.5 text-xs text-[#94A3B8] hover:text-[#FCA5A5]"
                  >
                    Eliminar
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {previewService && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Previsualización de ficha de servicio"
          onClick={() => setPreviewService(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-lg border border-[#1E3249] bg-[#0A1624] p-6 sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-6 flex items-center justify-between border-b border-[#1E3249] pb-4">
              <p className="text-xs font-medium text-[#38BDF8]">
                Vista previa administrativa ({STATUS_LABELS[previewService.status ?? 'published']})
              </p>
              <button
                type="button"
                onClick={() => setPreviewService(null)}
                className="cursor-pointer rounded border border-[#26405D] p-1.5 text-[#CBD5E1] hover:border-[#38BDF8]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ServiceSheetView
              service={previewService}
              categories={categories}
              projects={content.projects}
              catalog={content.catalog}
              isPreview
            />
          </div>
        </div>
      )}
    </div>
  );
}
