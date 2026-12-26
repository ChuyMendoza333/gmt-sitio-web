import type { CatalogItem, ProjectItem, ServiceItem } from '@gmt/core';

interface ProjectRelationsEditorProps {
  currentProjectId: string;
  services: ServiceItem[];
  catalog: CatalogItem[];
  projects: ProjectItem[];
  relatedServiceIds: string[];
  relatedCatalogIds: string[];
  relatedProjectIds: string[];
  onChangeServiceIds: (next: string[]) => void;
  onChangeCatalogIds: (next: string[]) => void;
  onChangeProjectIds: (next: string[]) => void;
}

function toggleId(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
}

export function ProjectRelationsEditor({
  currentProjectId,
  services,
  catalog,
  projects,
  relatedServiceIds,
  relatedCatalogIds,
  relatedProjectIds,
  onChangeServiceIds,
  onChangeCatalogIds,
  onChangeProjectIds,
}: ProjectRelationsEditorProps) {
  const otherProjects = projects.filter((p) => p.id !== currentProjectId);

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-['Manrope'] text-sm font-semibold text-[#F8FAFC]">
          Servicios involucrados
        </h3>
        <p className="mt-0.5 text-xs text-[#94A3B8]">
          Al solicitar un proyecto similar, estos servicios se agregarán al cotizador conservando la referencia de origen.
        </p>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {services.map((srv) => {
            const checked = relatedServiceIds.includes(srv.id);
            return (
              <label
                key={srv.id}
                className={`flex cursor-pointer items-center gap-2.5 rounded-md border px-3 py-2 text-xs transition-colors ${
                  checked
                    ? 'border-[#38BDF8] bg-[#082F49]/60 text-[#F1F5F9]'
                    : 'border-[#1E3249] bg-[#07111C] text-[#CBD5E1]'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onChangeServiceIds(toggleId(relatedServiceIds, srv.id))}
                  className="h-3.5 w-3.5 accent-[#0284C7]"
                />
                <span className="min-w-0 truncate">
                  <span className="mr-1.5 font-['IBM_Plex_Mono'] text-[#38BDF8]">{srv.index}.</span>
                  {srv.title}
                </span>
              </label>
            );
          })}
        </div>
      </div>

      <div className="border-t border-[#1E3249] pt-5">
        <h3 className="font-['Manrope'] text-sm font-semibold text-[#F8FAFC]">
          Productos del catálogo utilizados
        </h3>
        <p className="mt-0.5 text-xs text-[#94A3B8]">
          Estos equipos mostrarán este caso de estudio en su ficha técnica bajo &quot;Casos de aplicación&quot;.
        </p>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {catalog.map((item) => {
            const checked = relatedCatalogIds.includes(item.id);
            return (
              <label
                key={item.id}
                className={`flex cursor-pointer items-center gap-2.5 rounded-md border px-3 py-2 text-xs transition-colors ${
                  checked
                    ? 'border-[#38BDF8] bg-[#082F49]/60 text-[#F1F5F9]'
                    : 'border-[#1E3249] bg-[#07111C] text-[#CBD5E1]'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onChangeCatalogIds(toggleId(relatedCatalogIds, item.id))}
                  className="h-3.5 w-3.5 accent-[#0284C7]"
                />
                <span className="min-w-0 truncate">
                  <span className="mr-1.5 font-['IBM_Plex_Mono'] text-[#38BDF8]">{item.sku}</span>
                  {item.name}
                </span>
              </label>
            );
          })}
        </div>
      </div>

      <div className="border-t border-[#1E3249] pt-5">
        <h3 className="font-['Manrope'] text-sm font-semibold text-[#F8FAFC]">
          Otros proyectos relacionados
        </h3>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {otherProjects.map((prj) => {
            const checked = relatedProjectIds.includes(prj.id);
            return (
              <label
                key={prj.id}
                className={`flex cursor-pointer items-center gap-2.5 rounded-md border px-3 py-2 text-xs transition-colors ${
                  checked
                    ? 'border-[#38BDF8] bg-[#082F49]/60 text-[#F1F5F9]'
                    : 'border-[#1E3249] bg-[#07111C] text-[#CBD5E1]'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onChangeProjectIds(toggleId(relatedProjectIds, prj.id))}
                  className="h-3.5 w-3.5 accent-[#0284C7]"
                />
                <span className="min-w-0 truncate">{prj.title}</span>
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
}
