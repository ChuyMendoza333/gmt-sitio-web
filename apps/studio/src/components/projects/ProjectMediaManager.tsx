import {
  getProjectMediaBasePath,
  PROJECT_MEDIA_CATEGORIES,
  PROJECT_MEDIA_TYPE_LABELS,
  PROJECT_MEDIA_TYPES,
} from '@gmt/content';
import {
  buildProjectMediaManifest,
  createId,
  isBase64DataUrl,
  type ProjectItem,
  type ProjectMediaCategory,
  type ProjectMediaItem,
  type ProjectMediaType,
} from '@gmt/core';
import { downloadJsonFile } from '@gmt/core/browser';
import { ArrowDown, ArrowUp, Download, Plus, Trash2 } from 'lucide-react';

interface ProjectMediaManagerProps {
  project: ProjectItem;
  onChangeMedia: (next: ProjectMediaItem[]) => void;
  onNotify: (message: string) => void;
}

export function ProjectMediaManager({
  project,
  onChangeMedia,
  onNotify,
}: ProjectMediaManagerProps) {
  const basePath = getProjectMediaBasePath(project.slug);
  const ordered = [...(project.media ?? [])].sort((a, b) => a.order - b.order);

  const addResource = () => {
    const nextItem: ProjectMediaItem = {
      id: createId('med'),
      type: 'photo',
      path: `${basePath}recurso-${String(ordered.length + 1).padStart(2, '0')}.jpg`,
      title: '',
      description: '',
      alt: '',
      category: 'Producto terminado',
      order: ordered.length + 1,
      visible: true,
    };
    onChangeMedia([...ordered, nextItem]);
  };

  const updateItem = (id: string, patch: Partial<ProjectMediaItem>) => {
    onChangeMedia(ordered.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  };

  const removeItem = (id: string) => {
    onChangeMedia(
      ordered.filter((m) => m.id !== id).map((m, i) => ({ ...m, order: i + 1 }))
    );
  };

  const moveItem = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= ordered.length) return;
    const copy = [...ordered];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    onChangeMedia(copy.map((m, i) => ({ ...m, order: i + 1 })));
  };

  const exportProjectManifest = () => {
    const manifest = buildProjectMediaManifest([project]);
    downloadJsonFile(`media-manifest-${project.slug || project.id}.json`, manifest);
    onNotify('Manifiesto multimedia exportado (sin datos Base64).');
  };

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-[#1E3249] bg-[#07111C] p-4 text-xs text-[#CBD5E1]">
        <p className="font-medium text-[#F8FAFC]">
          Ruta lógica objetivo:{' '}
          <span className="font-['IBM_Plex_Mono'] text-[#38BDF8]">{basePath}</span>
        </p>
        <p className="mt-1 leading-relaxed text-[#94A3B8]">
          No se almacenan imágenes en Base64 dentro del JSON ni se simula escritura de archivos desde el navegador. Copia los archivos reales en{' '}
          <span className="font-['IBM_Plex_Mono'] text-[#CBD5E1]">public{basePath}</span> y exporta el manifiesto para mantener control de recursos.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={exportProjectManifest}
          className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-[#26405D] bg-[#07111C] px-3 text-xs font-medium text-[#F1F5F9] hover:border-[#38BDF8]"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Exportar manifiesto de este proyecto
        </button>
        <button
          type="button"
          onClick={addResource}
          className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md bg-[#0284C7] px-3 text-xs font-semibold text-white hover:bg-[#0369A1]"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Agregar recurso
        </button>
      </div>

      {ordered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#26405D] bg-[#07111C] p-6 text-center text-xs text-[#94A3B8]">
          Sin recursos multimedia adicionales registrados para este proyecto.
        </div>
      ) : (
        <div className="space-y-4">
          {ordered.map((item, idx) => {
            const hasBase64 = isBase64DataUrl(item.path) || isBase64DataUrl(item.coverImageUrl);
            return (
              <div
                key={item.id}
                className="space-y-3 rounded-lg border border-[#1E3249] bg-[#07111C] p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-['IBM_Plex_Mono'] text-[11px] text-[#38BDF8]">
                    #{idx + 1} · {item.id}
                  </p>
                  <div className="flex items-center gap-1.5">
                    <label className="mr-2 inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-[#CBD5E1]">
                      <input
                        type="checkbox"
                        checked={item.visible}
                        onChange={(e) => updateItem(item.id, { visible: e.target.checked })}
                        className="h-3.5 w-3.5 accent-[#0284C7]"
                      />
                      Visible
                    </label>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveItem(idx, -1)}
                      aria-label="Subir recurso"
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-[#26405D] text-[#CBD5E1] disabled:opacity-30"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === ordered.length - 1}
                      onClick={() => moveItem(idx, 1)}
                      aria-label="Bajar recurso"
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-[#26405D] text-[#CBD5E1] disabled:opacity-30"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      aria-label="Eliminar recurso"
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-[#1E3249] text-[#94A3B8] hover:text-[#F87171]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {hasBase64 && (
                  <p role="alert" className="rounded border border-[#7F1D1D] bg-[#450A0A]/50 px-3 py-2 text-[11px] text-[#FECACA]">
                    No se permite Base64 en el JSON. Reemplaza esta ruta por un archivo bajo {basePath} o una URL válida.
                  </p>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-[11px] font-medium text-[#CBD5E1]">Tipo de recurso</label>
                    <select
                      value={item.type}
                      onChange={(e) =>
                        updateItem(item.id, { type: e.target.value as ProjectMediaType })
                      }
                      className="mt-1 h-9 w-full rounded border border-[#26405D] bg-[#0D1B2A] px-2.5 text-xs text-[#F1F5F9]"
                    >
                      {PROJECT_MEDIA_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {PROJECT_MEDIA_TYPE_LABELS[type]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#CBD5E1]">Categoría</label>
                    <select
                      value={item.category}
                      onChange={(e) =>
                        updateItem(item.id, { category: e.target.value as ProjectMediaCategory })
                      }
                      className="mt-1 h-9 w-full rounded border border-[#26405D] bg-[#0D1B2A] px-2.5 text-xs text-[#F1F5F9]"
                    >
                      {PROJECT_MEDIA_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-medium text-[#CBD5E1]">
                      Ruta del recurso *
                    </label>
                    <input
                      type="text"
                      value={item.path}
                      onChange={(e) => updateItem(item.id, { path: e.target.value })}
                      placeholder={`${basePath}diagrama-electrico.pdf`}
                      className="mt-1 h-9 w-full rounded border border-[#26405D] bg-[#0D1B2A] px-3 font-['IBM_Plex_Mono'] text-xs text-[#F1F5F9]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#CBD5E1]">Título *</label>
                    <input
                      type="text"
                      value={item.title}
                      onChange={(e) => updateItem(item.id, { title: e.target.value })}
                      className="mt-1 h-9 w-full rounded border border-[#26405D] bg-[#0D1B2A] px-3 text-xs text-[#F1F5F9]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#CBD5E1]">
                      Texto alternativo (alt)
                    </label>
                    <input
                      type="text"
                      value={item.alt ?? ''}
                      onChange={(e) => updateItem(item.id, { alt: e.target.value })}
                      className="mt-1 h-9 w-full rounded border border-[#26405D] bg-[#0D1B2A] px-3 text-xs text-[#F1F5F9]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#CBD5E1]">
                      Descripción opcional
                    </label>
                    <input
                      type="text"
                      value={item.description ?? ''}
                      onChange={(e) => updateItem(item.id, { description: e.target.value })}
                      className="mt-1 h-9 w-full rounded border border-[#26405D] bg-[#0D1B2A] px-3 text-xs text-[#F1F5F9]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#CBD5E1]">
                      Portada opcional (videos/documentos)
                    </label>
                    <input
                      type="text"
                      value={item.coverImageUrl ?? ''}
                      onChange={(e) => updateItem(item.id, { coverImageUrl: e.target.value })}
                      placeholder={`${basePath}miniatura.jpg`}
                      className="mt-1 h-9 w-full rounded border border-[#26405D] bg-[#0D1B2A] px-3 font-['IBM_Plex_Mono'] text-xs text-[#F1F5F9]"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
