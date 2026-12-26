import type { ProjectSpecGroup } from '@gmt/core';

export interface ProjectSpecsViewProps {
  specGroups?: ProjectSpecGroup[];
  legacySpecs?: string[];
  projectId: string;
}

export function ProjectSpecsView({
  specGroups = [],
  legacySpecs = [],
  projectId,
}: ProjectSpecsViewProps) {
  const populatedGroups = [...specGroups]
    .sort((a, b) => a.order - b.order)
    .map((group) => ({
      ...group,
      parameters: [...(group.parameters ?? [])]
        .filter((p) => p.name.trim() && p.value.trim())
        .sort((a, b) => a.order - b.order),
    }))
    .filter((group) => group.name.trim() && group.parameters.length > 0);

  const cleanedLegacy = legacySpecs.map((s) => s.trim()).filter(Boolean);

  if (populatedGroups.length === 0 && cleanedLegacy.length === 0) return null;

  return (
    <div className="space-y-6">
      {populatedGroups.length > 0 && (
        <div className="space-y-4">
          {populatedGroups.map((group) => (
            <div
              key={group.id}
              className="overflow-hidden rounded-lg border border-[#1E3249] bg-[#0D1B2A]"
            >
              <div className="border-b border-[#1E3249] bg-[#0A1624] px-5 py-3.5">
                <h3 className="font-['Manrope'] text-sm font-semibold text-[#F8FAFC]">
                  {group.name}
                </h3>
                {group.description && (
                  <p className="mt-0.5 text-xs text-[#94A3B8]">{group.description}</p>
                )}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <tbody className="divide-y divide-[#1E3249]">
                    {group.parameters.map((param) => (
                      <tr key={param.id}>
                        <th
                          scope="row"
                          className="w-2/5 px-5 py-3 align-top text-xs font-medium text-[#CBD5E1]"
                        >
                          {param.name}
                          {param.description && (
                            <span className="mt-0.5 block font-normal text-[#94A3B8]">
                              {param.description}
                            </span>
                          )}
                        </th>
                        <td className="px-5 py-3 align-top font-['IBM_Plex_Mono'] text-xs text-[#F1F5F9] tabular-nums">
                          {param.value}
                          {param.unit ? (
                            <span className="ml-1.5 text-[#38BDF8]">{param.unit}</span>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      {cleanedLegacy.length > 0 && (
        <div className="rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-6">
          {populatedGroups.length > 0 && (
            <h3 className="mb-3 font-['Manrope'] text-sm font-semibold text-[#F8FAFC]">
              Resumen técnico
            </h3>
          )}
          <ul className="grid grid-cols-1 gap-2.5 text-sm text-[#CBD5E1] sm:grid-cols-2">
            {cleanedLegacy.map((spec, idx) => (
              <li
                key={`${projectId}-legacy-spec-${idx}`}
                className="flex items-start gap-2 leading-snug"
              >
                <span className="mt-0.5 text-[#38BDF8]" aria-hidden="true">
                  ·
                </span>
                <span>{spec}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
