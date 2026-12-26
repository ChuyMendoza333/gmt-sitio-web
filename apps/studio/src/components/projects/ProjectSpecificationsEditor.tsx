import { PROJECT_SPEC_GROUP_PRESETS } from '@gmt/content';
import { createId, type ProjectSpecGroup, type ProjectSpecParameter } from '@gmt/core';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';

interface ProjectSpecificationsEditorProps {
  specGroups: ProjectSpecGroup[];
  legacySpecs: string[];
  onChangeSpecGroups: (next: ProjectSpecGroup[]) => void;
  onChangeLegacySpecs: (next: string[]) => void;
}

export function ProjectSpecificationsEditor({
  specGroups,
  legacySpecs,
  onChangeSpecGroups,
  onChangeLegacySpecs,
}: ProjectSpecificationsEditorProps) {
  const orderedGroups = [...specGroups].sort((a, b) => a.order - b.order);

  const addGroup = (name = '') => {
    const nextOrder = orderedGroups.length + 1;
    onChangeSpecGroups([
      ...orderedGroups,
      {
        id: createId('spg'),
        name: name || '',
        description: '',
        order: nextOrder,
        parameters: [],
      },
    ]);
  };

  const updateGroup = (groupId: string, patch: Partial<ProjectSpecGroup>) => {
    onChangeSpecGroups(
      orderedGroups.map((g) => (g.id === groupId ? { ...g, ...patch } : g))
    );
  };

  const removeGroup = (groupId: string) => {
    onChangeSpecGroups(
      orderedGroups
        .filter((g) => g.id !== groupId)
        .map((g, i) => ({ ...g, order: i + 1 }))
    );
  };

  const moveGroup = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= orderedGroups.length) return;
    const copy = [...orderedGroups];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    onChangeSpecGroups(copy.map((g, i) => ({ ...g, order: i + 1 })));
  };

  const addParameter = (groupId: string) => {
    const group = orderedGroups.find((g) => g.id === groupId);
    if (!group) return;
    const nextParam: ProjectSpecParameter = {
      id: createId('spp'),
      name: '',
      value: '',
      unit: '',
      description: '',
      order: group.parameters.length + 1,
    };
    updateGroup(groupId, { parameters: [...group.parameters, nextParam] });
  };

  const updateParameter = (
    groupId: string,
    paramId: string,
    patch: Partial<ProjectSpecParameter>
  ) => {
    const group = orderedGroups.find((g) => g.id === groupId);
    if (!group) return;
    updateGroup(groupId, {
      parameters: group.parameters.map((p) => (p.id === paramId ? { ...p, ...patch } : p)),
    });
  };

  const removeParameter = (groupId: string, paramId: string) => {
    const group = orderedGroups.find((g) => g.id === groupId);
    if (!group) return;
    updateGroup(groupId, {
      parameters: group.parameters
        .filter((p) => p.id !== paramId)
        .map((p, i) => ({ ...p, order: i + 1 })),
    });
  };

  const moveParameter = (groupId: string, index: number, delta: -1 | 1) => {
    const group = orderedGroups.find((g) => g.id === groupId);
    if (!group) return;
    const sorted = [...group.parameters].sort((a, b) => a.order - b.order);
    const target = index + delta;
    if (target < 0 || target >= sorted.length) return;
    [sorted[index], sorted[target]] = [sorted[target], sorted[index]];
    updateGroup(groupId, { parameters: sorted.map((p, i) => ({ ...p, order: i + 1 })) });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-['Manrope'] text-sm font-semibold text-[#F8FAFC]">
            Grupos dinámicos de especificaciones
          </h3>
          <p className="mt-0.5 text-xs text-[#94A3B8]">
            Cada proyecto puede definir únicamente los grupos y parámetros que correspondan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Agregar grupo desde plantilla"
            value=""
            onChange={(e) => {
              if (e.target.value) addGroup(e.target.value);
            }}
            className="h-9 rounded-md border border-[#26405D] bg-[#07111C] px-3 text-xs text-[#F1F5F9]"
          >
            <option value="">Agregar desde plantilla…</option>
            {PROJECT_SPEC_GROUP_PRESETS.map((preset) => (
              <option key={preset} value={preset}>
                {preset}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => addGroup('')}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md bg-[#0284C7] px-3 text-xs font-semibold text-white hover:bg-[#0369A1]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Grupo personalizado
          </button>
        </div>
      </div>

      {orderedGroups.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#26405D] bg-[#07111C] p-6 text-center text-xs text-[#94A3B8]">
          Sin grupos estructurados configurados. Puedes agregar uno desde una plantilla o crear un grupo personalizado.
        </div>
      ) : (
        <div className="space-y-4">
          {orderedGroups.map((group, gIdx) => {
            const params = [...group.parameters].sort((a, b) => a.order - b.order);
            return (
              <div
                key={group.id}
                className="space-y-4 rounded-lg border border-[#1E3249] bg-[#07111C] p-4"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                  <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-[11px] font-medium text-[#CBD5E1]">
                        Nombre del grupo *
                      </label>
                      <input
                        type="text"
                        value={group.name}
                        onChange={(e) => updateGroup(group.id, { name: e.target.value })}
                        placeholder="ej. Características eléctricas"
                        className="mt-1 h-9 w-full rounded-md border border-[#26405D] bg-[#0D1B2A] px-3 text-xs text-[#F1F5F9]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[#CBD5E1]">
                        Descripción opcional
                      </label>
                      <input
                        type="text"
                        value={group.description ?? ''}
                        onChange={(e) => updateGroup(group.id, { description: e.target.value })}
                        placeholder="Alcance o notas del grupo"
                        className="mt-1 h-9 w-full rounded-md border border-[#26405D] bg-[#0D1B2A] px-3 text-xs text-[#F1F5F9]"
                      />
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1 pt-4">
                    <button
                      type="button"
                      disabled={gIdx === 0}
                      onClick={() => moveGroup(gIdx, -1)}
                      aria-label="Subir grupo"
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded border border-[#26405D] text-[#CBD5E1] disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={gIdx === orderedGroups.length - 1}
                      onClick={() => moveGroup(gIdx, 1)}
                      aria-label="Bajar grupo"
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded border border-[#26405D] text-[#CBD5E1] disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeGroup(group.id)}
                      aria-label="Eliminar grupo"
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded border border-[#1E3249] text-[#94A3B8] hover:border-[#7F1D1D] hover:text-[#F87171]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="space-y-2 border-t border-[#1E3249] pt-3">
                  {params.map((param, pIdx) => (
                    <div
                      key={param.id}
                      className="grid grid-cols-1 gap-2 rounded border border-[#1E3249] bg-[#0D1B2A] p-3 sm:grid-cols-12"
                    >
                      <input
                        type="text"
                        value={param.name}
                        onChange={(e) =>
                          updateParameter(group.id, param.id, { name: e.target.value })
                        }
                        placeholder="Parámetro"
                        className="h-8 rounded border border-[#26405D] bg-[#07111C] px-2.5 text-xs text-[#F1F5F9] sm:col-span-3"
                      />
                      <input
                        type="text"
                        value={param.value}
                        onChange={(e) =>
                          updateParameter(group.id, param.id, { value: e.target.value })
                        }
                        placeholder="Valor"
                        className="h-8 rounded border border-[#26405D] bg-[#07111C] px-2.5 font-['IBM_Plex_Mono'] text-xs text-[#F1F5F9] sm:col-span-2"
                      />
                      <input
                        type="text"
                        value={param.unit ?? ''}
                        onChange={(e) =>
                          updateParameter(group.id, param.id, { unit: e.target.value })
                        }
                        placeholder="Unidad"
                        className="h-8 rounded border border-[#26405D] bg-[#07111C] px-2.5 font-['IBM_Plex_Mono'] text-xs text-[#38BDF8] sm:col-span-2"
                      />
                      <input
                        type="text"
                        value={param.description ?? ''}
                        onChange={(e) =>
                          updateParameter(group.id, param.id, { description: e.target.value })
                        }
                        placeholder="Descripción opcional"
                        className="h-8 rounded border border-[#26405D] bg-[#07111C] px-2.5 text-xs text-[#CBD5E1] sm:col-span-3"
                      />
                      <div className="flex items-center justify-end gap-1 sm:col-span-2">
                        <button
                          type="button"
                          disabled={pIdx === 0}
                          onClick={() => moveParameter(group.id, pIdx, -1)}
                          aria-label="Subir parámetro"
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-[#26405D] text-[#CBD5E1] disabled:opacity-30"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          disabled={pIdx === params.length - 1}
                          onClick={() => moveParameter(group.id, pIdx, 1)}
                          aria-label="Bajar parámetro"
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-[#26405D] text-[#CBD5E1] disabled:opacity-30"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeParameter(group.id, param.id)}
                          aria-label="Eliminar parámetro"
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-[#1E3249] text-[#94A3B8] hover:text-[#F87171]"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={() => addParameter(group.id)}
                    className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#38BDF8] hover:underline"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Agregar parámetro
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Compatibilidad con lista simple heredada */}
      <div className="border-t border-[#1E3249] pt-4">
        <label className="block text-xs font-medium text-[#CBD5E1]">
          Lista breve de especificaciones (formato heredado compatible, una por línea)
        </label>
        <textarea
          rows={3}
          value={legacySpecs.join('\n')}
          onChange={(e) => onChangeLegacySpecs(e.target.value.split('\n'))}
          className="mt-1 w-full rounded-md border border-[#26405D] bg-[#07111C] p-3 text-xs text-[#F1F5F9]"
        />
      </div>
    </div>
  );
}
