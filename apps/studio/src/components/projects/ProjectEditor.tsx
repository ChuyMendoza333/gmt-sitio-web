import {
  getProjectMediaBasePath,
  IMG_CAD,
  IMG_CNC,
  IMG_CONVEYOR,
  IMG_CUSTOM_ASSEMBLY,
  IMG_HERO,
  IMG_PLC,
  PROJECT_LIFECYCLE_STATUSES,
} from '@gmt/content';
import {
  isBase64DataUrl,
  slugify,
  type ProjectCategoryItem,
  type ProjectItem,
  type ProjectLifecycleStatus,
  type ProjectPublicationStatus,
  type SiteContent,
} from '@gmt/core';
import { Eye } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ProjectMediaManager } from './ProjectMediaManager';
import { ProjectRelationsEditor } from './ProjectRelationsEditor';
import { ProjectSpecificationsEditor } from './ProjectSpecificationsEditor';
import { ProjectTimelineEditor } from './ProjectTimelineEditor';

interface ProjectEditorProps {
  draft: ProjectItem;
  categories: ProjectCategoryItem[];
  content: SiteContent;
  slugError: string;
  validationErrors: string[];
  validationWarnings: string[];
  onChange: (next: ProjectItem) => void;
  onClearSlugError: () => void;
  onPreview: () => void;
  onCancel: () => void;
  onSave: (e: FormEvent) => void;
  onNotify: (message: string) => void;
}

type EditorSection =
  | 'identificacion'
  | 'caso_estudio'
  | 'especificaciones'
  | 'multimedia'
  | 'cronologia'
  | 'relaciones';

const PRESET_IMAGES = [
  { label: 'Celda robótica', url: IMG_HERO },
  { label: 'Estación de ensamble', url: IMG_CUSTOM_ASSEMBLY },
  { label: 'Maquinado CNC', url: IMG_CNC },
  { label: 'Tablero PLC', url: IMG_PLC },
  { label: 'Banda transportadora', url: IMG_CONVEYOR },
  { label: 'Estudio CAD 3D', url: IMG_CAD },
];

const PUBLICATION_LABELS: Record<ProjectPublicationStatus, string> = {
  published: 'Publicado',
  draft: 'Borrador',
  archived: 'Archivado',
};

function linesToList(text: string): string[] {
  return text.split('\n');
}

export function ProjectEditor({
  draft,
  categories,
  content,
  slugError,
  validationErrors,
  validationWarnings,
  onChange,
  onClearSlugError,
  onPreview,
  onCancel,
  onSave,
  onNotify,
}: ProjectEditorProps) {
  const [section, setSection] = useState<EditorSection>('identificacion');

  const patch = (partial: Partial<ProjectItem>) => {
    onChange({ ...draft, ...partial });
  };

  const toggleArea = (areaId: string) => {
    const current = draft.technologyAreaIds ?? [];
    patch({
      technologyAreaIds: current.includes(areaId)
        ? current.filter((id) => id !== areaId)
        : [...current, areaId],
    });
  };

  const sections: Array<{ id: EditorSection; label: string }> = [
    { id: 'identificacion', label: 'Identificación' },
    { id: 'caso_estudio', label: 'Caso de estudio' },
    { id: 'especificaciones', label: 'Especificaciones' },
    { id: 'multimedia', label: 'Multimedia' },
    { id: 'cronologia', label: 'Cronología' },
    { id: 'relaciones', label: 'Relaciones' },
  ];

  const coverBase64 = isBase64DataUrl(draft.imageUrl);

  return (
    <form
      onSubmit={onSave}
      className="space-y-6 rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E3249] pb-4">
        <div>
          <p className="font-['IBM_Plex_Mono'] text-[11px] text-[#38BDF8]">ID: {draft.id}</p>
          <h3 className="font-['Manrope'] text-base font-semibold text-[#F8FAFC]">
            {draft.title.trim() || 'Nuevo proyecto'}
          </h3>
        </div>
        <button
          type="button"
          onClick={onPreview}
          className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-[#26405D] bg-[#07111C] px-3 text-xs font-medium text-[#38BDF8] hover:border-[#38BDF8]"
        >
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          Previsualizar
        </button>
      </div>

      {(validationErrors.length > 0 || validationWarnings.length > 0) && (
        <div
          className={`rounded-md border px-4 py-3 text-xs ${
            validationErrors.length > 0
              ? 'border-[#7F1D1D] bg-[#450A0A]/50 text-[#FECACA]'
              : 'border-[#075985] bg-[#082F49]/50 text-[#BAE6FD]'
          }`}
        >
          {validationErrors.length > 0 && (
            <ul className="list-disc space-y-1 pl-4">
              {validationErrors.map((err, i) => (
                <li key={`pe-${i}`}>{err}</li>
              ))}
            </ul>
          )}
          {validationWarnings.length > 0 && (
            <ul className="mt-1 list-disc space-y-1 pl-4 text-[#CBD5E1]">
              {validationWarnings.map((w, i) => (
                <li key={`pw-${i}`}>{w}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Sub-navigation */}
      <div className="flex w-fit max-w-full flex-wrap gap-1 rounded-lg border border-[#1E3249] bg-[#07111C] p-1">
        {sections.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setSection(s.id)}
            className={`cursor-pointer whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              section === s.id
                ? 'bg-[#0284C7] text-white'
                : 'text-[#94A3B8] hover:text-[#F1F5F9]'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {section === 'identificacion' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#CBD5E1]">
              Nombre del proyecto *
            </label>
            <input
              type="text"
              required
              value={draft.title}
              onChange={(e) => patch({ title: e.target.value })}
              className="mt-1 h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 text-sm text-[#F1F5F9]"
            />
          </div>

          <div className="sm:col-span-2">
            <div className="flex items-center justify-between gap-2">
              <label className="block text-xs font-medium text-[#CBD5E1]">
                Slug (URL permanente) *
              </label>
              <button
                type="button"
                onClick={() => {
                  onClearSlugError();
                  patch({ slug: slugify(draft.title) });
                }}
                className="cursor-pointer text-[11px] font-medium text-[#38BDF8] hover:underline"
              >
                Generar desde nombre
              </button>
            </div>
            <input
              type="text"
              required
              value={draft.slug}
              onChange={(e) => {
                onClearSlugError();
                patch({ slug: e.target.value });
              }}
              placeholder="ej. estacion-automatizada-ensamble"
              className="mt-1 h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 font-['IBM_Plex_Mono'] text-xs text-[#F1F5F9]"
            />
            <p className="mt-1 text-[11px] text-[#94A3B8]">
              Ruta pública: /proyectos/{slugify(draft.slug || draft.title) || 'slug'} · Cambiar el título no altera el slug automáticamente.
            </p>
            {slugError && (
              <p role="alert" className="mt-1 text-[11px] font-medium text-[#FCA5A5]">
                {slugError}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">
              Categoría principal
            </label>
            <select
              value={draft.categoryId ?? ''}
              onChange={(e) => {
                const selectedCat = categories.find((c) => c.id === e.target.value);
                patch({
                  categoryId: e.target.value || undefined,
                  ...(selectedCat ? { category: selectedCat.name } : {}),
                });
              }}
              className="mt-1 h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 text-sm text-[#F1F5F9]"
            >
              <option value="">Sin asignar (usar etiqueta heredada)</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">
              Subcategoría opcional
            </label>
            <input
              type="text"
              value={draft.subcategory ?? ''}
              onChange={(e) => patch({ subcategory: e.target.value })}
              className="mt-1 h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 text-sm text-[#F1F5F9]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">
              Estado del proyecto (opcional)
            </label>
            <select
              value={draft.projectStatus ?? ''}
              onChange={(e) =>
                patch({
                  projectStatus: (e.target.value || undefined) as ProjectLifecycleStatus | undefined,
                })
              }
              className="mt-1 h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 text-sm text-[#F1F5F9]"
            >
              <option value="">Sin especificar</option>
              {PROJECT_LIFECYCLE_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">
              Estado de publicación
            </label>
            <select
              value={draft.publicationStatus ?? 'published'}
              onChange={(e) =>
                patch({ publicationStatus: e.target.value as ProjectPublicationStatus })
              }
              className="mt-1 h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 text-sm text-[#F1F5F9]"
            >
              {(Object.keys(PUBLICATION_LABELS) as ProjectPublicationStatus[]).map((st) => (
                <option key={st} value={st}>
                  {PUBLICATION_LABELS[st]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">Sector industrial</label>
            <input
              type="text"
              value={draft.sector}
              onChange={(e) => patch({ sector: e.target.value })}
              className="mt-1 h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 text-sm text-[#F1F5F9]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">
              Cliente (opcional)
            </label>
            <input
              type="text"
              value={draft.client ?? ''}
              onChange={(e) => patch({ client: e.target.value })}
              className="mt-1 h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 text-sm text-[#F1F5F9]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">Ubicación opcional</label>
            <input
              type="text"
              value={draft.location}
              onChange={(e) => patch({ location: e.target.value })}
              className="mt-1 h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 text-sm text-[#F1F5F9]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">Año</label>
            <input
              type="text"
              value={draft.year}
              onChange={(e) => patch({ year: e.target.value })}
              className="mt-1 h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 font-['IBM_Plex_Mono'] text-sm text-[#F1F5F9]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">
              Fecha de inicio opcional
            </label>
            <input
              type="text"
              value={draft.startDate ?? ''}
              onChange={(e) => patch({ startDate: e.target.value })}
              placeholder="YYYY-MM o YYYY-MM-DD"
              className="mt-1 h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 font-['IBM_Plex_Mono'] text-xs text-[#F1F5F9]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">
              Fecha de finalización opcional
            </label>
            <input
              type="text"
              value={draft.endDate ?? ''}
              onChange={(e) => patch({ endDate: e.target.value })}
              placeholder="YYYY-MM o YYYY-MM-DD"
              className="mt-1 h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 font-['IBM_Plex_Mono'] text-xs text-[#F1F5F9]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#CBD5E1]">Descripción breve</label>
            <textarea
              rows={2}
              value={draft.summary}
              onChange={(e) => patch({ summary: e.target.value })}
              className="mt-1 w-full rounded-md border border-[#26405D] bg-[#07111C] p-3 text-sm text-[#F1F5F9]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#CBD5E1]">
              Imagen de portada (ruta bajo {getProjectMediaBasePath(draft.slug)} o asset existente; no Base64)
            </label>
            <div className="mt-1 flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={draft.imageUrl}
                onChange={(e) => patch({ imageUrl: e.target.value })}
                placeholder={`${getProjectMediaBasePath(draft.slug)}portada.jpg`}
                className="h-10 flex-1 rounded-md border border-[#26405D] bg-[#07111C] px-3 font-['IBM_Plex_Mono'] text-xs text-[#F1F5F9]"
              />
              <select
                aria-label="Seleccionar imagen base existente"
                value=""
                onChange={(e) => {
                  if (e.target.value) patch({ imageUrl: e.target.value });
                }}
                className="h-10 rounded-md border border-[#26405D] bg-[#07111C] px-3 text-xs text-[#F1F5F9]"
              >
                <option value="">Elegir base…</option>
                {PRESET_IMAGES.map((img) => (
                  <option key={img.url} value={img.url}>
                    {img.label}
                  </option>
                ))}
              </select>
            </div>
            {coverBase64 && (
              <p role="alert" className="mt-1 text-[11px] text-[#FCA5A5]">
                La portada contiene datos Base64. Sustitúyela por una ruta de archivo.
              </p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#CBD5E1]">
              Etiquetas de tecnologías utilizadas (una por línea)
            </label>
            <textarea
              rows={2}
              value={(draft.technologies ?? []).join('\n')}
              onChange={(e) => patch({ technologies: linesToList(e.target.value) })}
              placeholder="Ej. PLC, SolidWorks, ESP32, Modbus TCP"
              className="mt-1 w-full rounded-md border border-[#26405D] bg-[#07111C] p-3 text-xs text-[#F1F5F9]"
            />
          </div>

          <div className="sm:col-span-2">
            <p className="mb-2 text-xs font-medium text-[#CBD5E1]">
              Áreas tecnológicas relacionadas (selección múltiple)
            </p>
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => {
                const active = (draft.technologyAreaIds ?? []).includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => toggleArea(cat.id)}
                    className={`cursor-pointer rounded border px-2.5 py-1 text-[11px] transition-colors ${
                      active
                        ? 'border-[#38BDF8] bg-[#082F49] text-[#BAE6FD]'
                        : 'border-[#26405D] bg-[#07111C] text-[#94A3B8] hover:text-[#F1F5F9]'
                    }`}
                  >
                    {cat.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-6 sm:col-span-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#CBD5E1]">
              <input
                type="checkbox"
                checked={draft.featured}
                onChange={(e) => patch({ featured: e.target.checked })}
                className="h-4 w-4 accent-[#0284C7]"
              />
              Proyecto destacado
            </label>
            <label className="inline-flex items-center gap-2 text-xs text-[#CBD5E1]">
              Orden de visualización
              <input
                type="number"
                min={1}
                value={draft.displayOrder ?? 1}
                onChange={(e) =>
                  patch({ displayOrder: Math.max(1, Number(e.target.value) || 1) })
                }
                className="h-8 w-20 rounded border border-[#26405D] bg-[#07111C] px-2 font-['IBM_Plex_Mono'] text-xs text-[#F1F5F9]"
              />
            </label>
          </div>
        </div>
      )}

      {section === 'caso_estudio' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <p className="text-xs text-[#94A3B8]">
              Todos los campos del caso de estudio son opcionales. Los campos vacíos se omiten automáticamente en la página pública.
            </p>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#CBD5E1]">Contexto</label>
            <textarea
              rows={2}
              value={draft.context ?? ''}
              onChange={(e) => patch({ context: e.target.value })}
              className="mt-1 w-full rounded-md border border-[#26405D] bg-[#07111C] p-3 text-xs text-[#F1F5F9]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">
              Problemática (principal)
            </label>
            <textarea
              rows={3}
              value={draft.problemStatement ?? ''}
              onChange={(e) => patch({ problemStatement: e.target.value })}
              className="mt-1 w-full rounded-md border border-[#26405D] bg-[#07111C] p-3 text-xs text-[#F1F5F9]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">
              Requerimiento heredado (challenge)
            </label>
            <textarea
              rows={3}
              value={draft.challenge}
              onChange={(e) => patch({ challenge: e.target.value })}
              className="mt-1 w-full rounded-md border border-[#26405D] bg-[#07111C] p-3 text-xs text-[#F1F5F9]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">
              Requerimientos (uno por línea)
            </label>
            <textarea
              rows={3}
              value={(draft.requirements ?? []).join('\n')}
              onChange={(e) => patch({ requirements: linesToList(e.target.value) })}
              className="mt-1 w-full rounded-md border border-[#26405D] bg-[#07111C] p-3 text-xs text-[#F1F5F9]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">
              Restricciones (una por línea)
            </label>
            <textarea
              rows={3}
              value={(draft.constraints ?? []).join('\n')}
              onChange={(e) => patch({ constraints: linesToList(e.target.value) })}
              className="mt-1 w-full rounded-md border border-[#26405D] bg-[#07111C] p-3 text-xs text-[#F1F5F9]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#CBD5E1]">
              Objetivos (uno por línea)
            </label>
            <textarea
              rows={2}
              value={(draft.objectives ?? []).join('\n')}
              onChange={(e) => patch({ objectives: linesToList(e.target.value) })}
              className="mt-1 w-full rounded-md border border-[#26405D] bg-[#07111C] p-3 text-xs text-[#F1F5F9]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">Solución propuesta</label>
            <textarea
              rows={3}
              value={draft.proposedSolution ?? ''}
              onChange={(e) => patch({ proposedSolution: e.target.value })}
              className="mt-1 w-full rounded-md border border-[#26405D] bg-[#07111C] p-3 text-xs text-[#F1F5F9]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">
              Solución implementada (extendida)
            </label>
            <textarea
              rows={3}
              value={draft.implementedSolution ?? ''}
              onChange={(e) => patch({ implementedSolution: e.target.value })}
              className="mt-1 w-full rounded-md border border-[#26405D] bg-[#07111C] p-3 text-xs text-[#F1F5F9]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#CBD5E1]">
              Solución heredada (solution)
            </label>
            <textarea
              rows={2}
              value={draft.solution}
              onChange={(e) => patch({ solution: e.target.value })}
              className="mt-1 w-full rounded-md border border-[#26405D] bg-[#07111C] p-3 text-xs text-[#F1F5F9]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">
              Arquitectura del sistema
            </label>
            <textarea
              rows={3}
              value={draft.systemArchitecture ?? ''}
              onChange={(e) => patch({ systemArchitecture: e.target.value })}
              className="mt-1 w-full rounded-md border border-[#26405D] bg-[#07111C] p-3 text-xs text-[#F1F5F9]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">
              Metodología de desarrollo
            </label>
            <textarea
              rows={3}
              value={draft.methodology ?? ''}
              onChange={(e) => patch({ methodology: e.target.value })}
              className="mt-1 w-full rounded-md border border-[#26405D] bg-[#07111C] p-3 text-xs text-[#F1F5F9]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">
              Integración de subsistemas
            </label>
            <textarea
              rows={3}
              value={draft.subsystemIntegration ?? ''}
              onChange={(e) => patch({ subsystemIntegration: e.target.value })}
              className="mt-1 w-full rounded-md border border-[#26405D] bg-[#07111C] p-3 text-xs text-[#F1F5F9]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">
              Validación y pruebas
            </label>
            <textarea
              rows={3}
              value={draft.validationTesting ?? ''}
              onChange={(e) => patch({ validationTesting: e.target.value })}
              className="mt-1 w-full rounded-md border border-[#26405D] bg-[#07111C] p-3 text-xs text-[#F1F5F9]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#CBD5E1]">
              Resultado principal (outcome)
            </label>
            <input
              type="text"
              value={draft.outcome}
              onChange={(e) => patch({ outcome: e.target.value })}
              className="mt-1 h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 text-xs text-[#F1F5F9]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">
              Resultados (uno por línea)
            </label>
            <textarea
              rows={3}
              value={(draft.results ?? []).join('\n')}
              onChange={(e) => patch({ results: linesToList(e.target.value) })}
              className="mt-1 w-full rounded-md border border-[#26405D] bg-[#07111C] p-3 text-xs text-[#F1F5F9]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">
              Beneficios obtenidos (uno por línea)
            </label>
            <textarea
              rows={3}
              value={(draft.benefits ?? []).join('\n')}
              onChange={(e) => patch({ benefits: linesToList(e.target.value) })}
              className="mt-1 w-full rounded-md border border-[#26405D] bg-[#07111C] p-3 text-xs text-[#F1F5F9]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">
              Limitaciones (una por línea)
            </label>
            <textarea
              rows={3}
              value={(draft.limitations ?? []).join('\n')}
              onChange={(e) => patch({ limitations: linesToList(e.target.value) })}
              className="mt-1 w-full rounded-md border border-[#26405D] bg-[#07111C] p-3 text-xs text-[#F1F5F9]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">Evolución futura</label>
            <textarea
              rows={3}
              value={draft.futureEvolution ?? ''}
              onChange={(e) => patch({ futureEvolution: e.target.value })}
              className="mt-1 w-full rounded-md border border-[#26405D] bg-[#07111C] p-3 text-xs text-[#F1F5F9]"
            />
          </div>
        </div>
      )}

      {section === 'especificaciones' && (
        <ProjectSpecificationsEditor
          specGroups={draft.specGroups ?? []}
          legacySpecs={draft.specs}
          onChangeSpecGroups={(specGroups) => patch({ specGroups })}
          onChangeLegacySpecs={(specs) => patch({ specs })}
        />
      )}

      {section === 'multimedia' && (
        <ProjectMediaManager
          project={draft}
          onChangeMedia={(media) => patch({ media })}
          onNotify={onNotify}
        />
      )}

      {section === 'cronologia' && (
        <ProjectTimelineEditor
          timeline={draft.timeline ?? []}
          media={draft.media ?? []}
          onChangeTimeline={(timeline) => patch({ timeline })}
        />
      )}

      {section === 'relaciones' && (
        <ProjectRelationsEditor
          currentProjectId={draft.id}
          services={content.services}
          catalog={content.catalog}
          projects={content.projects}
          relatedServiceIds={draft.relatedServiceIds ?? []}
          relatedCatalogIds={draft.relatedCatalogIds ?? []}
          relatedProjectIds={draft.relatedProjectIds ?? []}
          onChangeServiceIds={(relatedServiceIds) => patch({ relatedServiceIds })}
          onChangeCatalogIds={(relatedCatalogIds) => patch({ relatedCatalogIds })}
          onChangeProjectIds={(relatedProjectIds) => patch({ relatedProjectIds })}
        />
      )}

      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#1E3249] pt-4">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-[40px] cursor-pointer rounded-md border border-[#26405D] px-4 py-2 text-xs font-medium text-[#CBD5E1] hover:bg-[#112236]"
        >
          Cancelar
        </button>
        <button
          type="submit"
          className="min-h-[40px] cursor-pointer rounded-md bg-[#0284C7] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0369A1]"
        >
          Guardar proyecto
        </button>
      </div>
    </form>
  );
}
