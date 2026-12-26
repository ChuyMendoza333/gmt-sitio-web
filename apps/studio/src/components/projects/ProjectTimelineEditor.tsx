import {
  PROJECT_TIMELINE_STAGES,
  PROJECT_TIMELINE_STATUS_LABELS,
} from '@gmt/content';
import {
  createId,
  type ProjectMediaItem,
  type ProjectTimelineEntry,
  type ProjectTimelineStage,
  type ProjectTimelineStatus,
} from '@gmt/core';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';

interface ProjectTimelineEditorProps {
  timeline: ProjectTimelineEntry[];
  media: ProjectMediaItem[];
  onChangeTimeline: (next: ProjectTimelineEntry[]) => void;
}

const STATUSES = Object.keys(PROJECT_TIMELINE_STATUS_LABELS) as ProjectTimelineStatus[];

export function ProjectTimelineEditor({
  timeline,
  media,
  onChangeTimeline,
}: ProjectTimelineEditorProps) {
  const ordered = [...timeline].sort((a, b) => a.order - b.order);

  const addEntry = () => {
    const entry: ProjectTimelineEntry = {
      id: createId('tml'),
      stage: 'Diagnóstico',
      title: '',
      description: '',
      date: '',
      status: 'completed',
      mediaIds: [],
      order: ordered.length + 1,
    };
    onChangeTimeline([...ordered, entry]);
  };

  const updateEntry = (id: string, patch: Partial<ProjectTimelineEntry>) => {
    onChangeTimeline(ordered.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  };

  const removeEntry = (id: string) => {
    onChangeTimeline(
      ordered.filter((t) => t.id !== id).map((t, i) => ({ ...t, order: i + 1 }))
    );
  };

  const moveEntry = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= ordered.length) return;
    const copy = [...ordered];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    onChangeTimeline(copy.map((t, i) => ({ ...t, order: i + 1 })));
  };

  const toggleMedia = (entryId: string, mediaId: string) => {
    const entry = ordered.find((t) => t.id === entryId);
    if (!entry) return;
    const current = entry.mediaIds ?? [];
    const next = current.includes(mediaId)
      ? current.filter((id) => id !== mediaId)
      : [...current, mediaId];
    updateEntry(entryId, { mediaIds: next });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-['Manrope'] text-sm font-semibold text-[#F8FAFC]">
            Cronología de ingeniería (opcional)
          </h3>
          <p className="mt-0.5 text-xs text-[#94A3B8]">
            Documenta las etapas ejecutadas, su estado y los recursos multimedia asociados.
          </p>
        </div>
        <button
          type="button"
          onClick={addEntry}
          className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md bg-[#0284C7] px-3 text-xs font-semibold text-white hover:bg-[#0369A1]"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Agregar etapa
        </button>
      </div>

      {ordered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#26405D] bg-[#07111C] p-6 text-center text-xs text-[#94A3B8]">
          Sin etapas registradas. La sección de cronología permanecerá oculta en el caso de estudio público.
        </div>
      ) : (
        <div className="space-y-4">
          {ordered.map((entry, idx) => (
            <div
              key={entry.id}
              className="space-y-3 rounded-lg border border-[#1E3249] bg-[#07111C] p-4"
            >
              <div className="flex items-center justify-between">
                <span className="font-['IBM_Plex_Mono'] text-[11px] text-[#38BDF8]">
                  Etapa {idx + 1}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveEntry(idx, -1)}
                    aria-label="Subir etapa"
                    className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-[#26405D] text-[#CBD5E1] disabled:opacity-30"
                  >
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === ordered.length - 1}
                    onClick={() => moveEntry(idx, 1)}
                    aria-label="Bajar etapa"
                    className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-[#26405D] text-[#CBD5E1] disabled:opacity-30"
                  >
                    <ArrowDown className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeEntry(entry.id)}
                    aria-label="Eliminar etapa"
                    className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-[#1E3249] text-[#94A3B8] hover:text-[#F87171]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-[11px] font-medium text-[#CBD5E1]">Fase</label>
                  <select
                    value={entry.stage}
                    onChange={(e) =>
                      updateEntry(entry.id, { stage: e.target.value as ProjectTimelineStage })
                    }
                    className="mt-1 h-9 w-full rounded border border-[#26405D] bg-[#0D1B2A] px-2.5 text-xs text-[#F1F5F9]"
                  >
                    {PROJECT_TIMELINE_STAGES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#CBD5E1]">Estado</label>
                  <select
                    value={entry.status}
                    onChange={(e) =>
                      updateEntry(entry.id, { status: e.target.value as ProjectTimelineStatus })
                    }
                    className="mt-1 h-9 w-full rounded border border-[#26405D] bg-[#0D1B2A] px-2.5 text-xs text-[#F1F5F9]"
                  >
                    {STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {PROJECT_TIMELINE_STATUS_LABELS[st]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#CBD5E1]">
                    Fecha opcional
                  </label>
                  <input
                    type="text"
                    value={entry.date ?? ''}
                    onChange={(e) => updateEntry(entry.id, { date: e.target.value })}
                    placeholder="ej. 2026-03 o Q1 2026"
                    className="mt-1 h-9 w-full rounded border border-[#26405D] bg-[#0D1B2A] px-3 font-['IBM_Plex_Mono'] text-xs text-[#F1F5F9]"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-[11px] font-medium text-[#CBD5E1]">Título *</label>
                  <input
                    type="text"
                    value={entry.title}
                    onChange={(e) => updateEntry(entry.id, { title: e.target.value })}
                    className="mt-1 h-9 w-full rounded border border-[#26405D] bg-[#0D1B2A] px-3 text-xs text-[#F1F5F9]"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-[11px] font-medium text-[#CBD5E1]">
                    Descripción opcional
                  </label>
                  <textarea
                    rows={2}
                    value={entry.description ?? ''}
                    onChange={(e) => updateEntry(entry.id, { description: e.target.value })}
                    className="mt-1 w-full rounded border border-[#26405D] bg-[#0D1B2A] p-2.5 text-xs text-[#F1F5F9]"
                  />
                </div>
              </div>

              {media.length > 0 && (
                <div className="border-t border-[#1E3249] pt-3">
                  <p className="mb-2 text-[11px] font-medium text-[#CBD5E1]">
                    Recursos multimedia relacionados
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {media.map((m) => {
                      const active = (entry.mediaIds ?? []).includes(m.id);
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => toggleMedia(entry.id, m.id)}
                          className={`cursor-pointer rounded border px-2.5 py-1 text-[11px] transition-colors ${
                            active
                              ? 'border-[#38BDF8] bg-[#082F49] text-[#BAE6FD]'
                              : 'border-[#26405D] bg-[#0D1B2A] text-[#94A3B8] hover:text-[#F1F5F9]'
                          }`}
                        >
                          {m.title || m.id}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
