import { useMemo, type ReactNode } from 'react';
import { ArrowRight, RotateCcw, Search, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  collectProjectCategoriesPresent,
  collectProjectSectors,
  collectProjectTechnologies,
  filterAndSortProjects,
  getProjectSlug,
  resolveProjectCategoryName,
  resolveProjectTechnologyAreas,
  type ProjectCategoryItem,
  type ProjectItem,
  type ProjectSortOption,
} from '@gmt/core';
import { ResilientImage, Reveal } from '@gmt/ui';

interface ProjectsPortfolioProps {
  projects: ProjectItem[];
  categories: ProjectCategoryItem[];
  query: string;
  selectedCategory: string;
  selectedSector: string;
  selectedTechnology: string;
  featuredOnly: boolean;
  sort: ProjectSortOption;
  onChangeQuery: (value: string) => void;
  onChangeCategory: (value: string) => void;
  onChangeSector: (value: string) => void;
  onChangeTechnology: (value: string) => void;
  onChangeFeaturedOnly: (value: boolean) => void;
  onChangeSort: (value: ProjectSortOption) => void;
  onResetFilters: () => void;
  headerSlot?: ReactNode;
}

export function ProjectsPortfolio({
  projects,
  categories,
  query,
  selectedCategory,
  selectedSector,
  selectedTechnology,
  featuredOnly,
  sort,
  onChangeQuery,
  onChangeCategory,
  onChangeSector,
  onChangeTechnology,
  onChangeFeaturedOnly,
  onChangeSort,
  onResetFilters,
  headerSlot,
}: ProjectsPortfolioProps) {
  const categoryOptions = useMemo(
    () => collectProjectCategoriesPresent(projects, categories),
    [projects, categories]
  );
  const sectorOptions = useMemo(() => collectProjectSectors(projects), [projects]);
  const techOptions = useMemo(
    () => collectProjectTechnologies(projects, categories),
    [projects, categories]
  );
  const featuredProjects = useMemo(
    () => projects.filter((p) => p.featured),
    [projects]
  );

  const filtered = useMemo(
    () =>
      filterAndSortProjects(
        projects,
        {
          query,
          category: selectedCategory,
          sector: selectedSector,
          technology: selectedTechnology,
          featuredOnly,
          sort,
        },
        categories
      ),
    [projects, query, selectedCategory, selectedSector, selectedTechnology, featuredOnly, sort, categories]
  );

  const hasActiveFilters = Boolean(
    query.trim() ||
      (selectedCategory && selectedCategory !== 'Todos') ||
      (selectedSector && selectedSector !== 'Todos') ||
      (selectedTechnology && selectedTechnology !== 'Todas') ||
      featuredOnly ||
      sort !== 'order'
  );

  const showFeaturedStrip = !hasActiveFilters && featuredProjects.length > 0;

  return (
    <section id="proyectos" className="border-t border-[#1E3249] bg-[#07111C] py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
        {headerSlot}

        <Reveal className="max-w-3xl">
          <h1 className="font-['Manrope'] text-[clamp(1.85rem,3.4vw,2.6rem)] font-bold tracking-[-0.02em] text-[#F8FAFC]">
            Portafolio de ingeniería
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[#CBD5E1]">
            Casos de estudio documentados de automatización, maquinaria especial, manufactura CNC, tableros eléctricos e integración de sistemas industriales.
          </p>
        </Reveal>

        <Reveal
          delayMs={50}
          className="mt-8 space-y-4 rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-4 sm:p-5"
        >
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="relative md:col-span-5">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Buscar proyectos por nombre, tecnología o descripción"
                value={query}
                onChange={(e) => onChangeQuery(e.target.value)}
                placeholder="Buscar por nombre, tecnología, sector o descripción…"
                className="h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] pl-9 pr-3 text-sm text-[#F1F5F9] placeholder:text-[#64748B] focus:border-[#38BDF8] focus:outline-none"
              />
            </div>

            <div className="md:col-span-3">
              <select
                aria-label="Filtrar por sector industrial"
                value={selectedSector}
                onChange={(e) => onChangeSector(e.target.value)}
                className="h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 text-xs text-[#F1F5F9] focus:border-[#38BDF8] focus:outline-none"
              >
                <option value="Todos">Todos los sectores</option>
                {sectorOptions.map((sec) => (
                  <option key={sec} value={sec}>
                    {sec}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                aria-label="Filtrar por tecnología"
                value={selectedTechnology}
                onChange={(e) => onChangeTechnology(e.target.value)}
                disabled={techOptions.length === 0}
                className="h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 text-xs text-[#F1F5F9] focus:border-[#38BDF8] focus:outline-none disabled:opacity-50"
              >
                <option value="Todas">
                  {techOptions.length > 0 ? 'Todas las tecnologías' : 'Sin etiquetas tech'}
                </option>
                {techOptions.map((tech) => (
                  <option key={tech} value={tech}>
                    {tech}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                aria-label="Ordenar proyectos"
                value={sort}
                onChange={(e) => onChangeSort(e.target.value as ProjectSortOption)}
                className="h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 text-xs text-[#F1F5F9] focus:border-[#38BDF8] focus:outline-none"
              >
                <option value="order">Orden editorial</option>
                <option value="newest">Más recientes</option>
                <option value="oldest">Más antiguos</option>
                <option value="title">Nombre (A–Z)</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1E3249] pt-3.5">
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="tablist"
              aria-label="Filtrar proyectos por categoría"
            >
              {['Todos', ...categoryOptions].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === cat}
                  onClick={() => onChangeCategory(cat)}
                  className={`cursor-pointer whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    selectedCategory === cat
                      ? 'bg-[#0284C7] text-white'
                      : 'border border-[#1E3249] bg-[#07111C] text-[#94A3B8] hover:text-[#F1F5F9]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-pressed={featuredOnly}
                onClick={() => onChangeFeaturedOnly(!featuredOnly)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                  featuredOnly
                    ? 'border-[#38BDF8] bg-[#082F49] text-[#BAE6FD]'
                    : 'border-[#1E3249] bg-[#07111C] text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                <Star className="h-3.5 w-3.5" aria-hidden="true" />
                Destacados
              </button>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#38BDF8] hover:underline whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Restablecer
                </button>
              )}
            </div>
          </div>
        </Reveal>

        <div className="mt-6 flex items-center justify-between text-xs text-[#94A3B8]">
          <p>
            Mostrando{' '}
            <span className="font-['IBM_Plex_Mono'] font-medium text-[#F1F5F9] tabular-nums">
              {filtered.length}
            </span>{' '}
            de{' '}
            <span className="font-['IBM_Plex_Mono'] tabular-nums">{projects.length}</span>{' '}
            {projects.length === 1 ? 'proyecto' : 'proyectos'}
          </p>
        </div>

        {showFeaturedStrip && (
          <div className="mt-6 border-b border-[#1E3249] pb-10">
            <h2 className="mb-4 text-xs font-semibold uppercase tracking-wide text-[#38BDF8]">
              Proyectos destacados
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {featuredProjects.slice(0, 3).map((prj) => (
                <Link
                  key={`feat-${prj.id}`}
                  to={`/proyectos/${getProjectSlug(prj)}`}
                  className="card-interactive group flex flex-col overflow-hidden rounded-lg border border-[#26405D] bg-[#0D1B2A]"
                >
                  <div className="overflow-hidden bg-[#0A1624]">
                    <ResilientImage
                      src={prj.imageUrl}
                      alt={prj.title}
                      fallbackTitle={prj.title}
                      className="aspect-[16/10] w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <p className="text-[11px] text-[#94A3B8]">
                      {resolveProjectCategoryName(prj, categories)} · {prj.year}
                    </p>
                    <h3 className="mt-1 font-['Manrope'] text-sm font-semibold leading-snug text-[#F1F5F9] group-hover:text-[#38BDF8]">
                      {prj.title}
                    </h3>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="mt-10 rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-12 text-center">
            <p className="text-sm font-medium text-[#F1F5F9]">
              No se encontraron proyectos con los filtros actuales.
            </p>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Ajusta la búsqueda o restablece los filtros para ver todo el portafolio publicado.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="mt-5 inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-md border border-[#26405D] bg-[#07111C] px-4 py-2 text-xs font-semibold text-[#38BDF8] hover:border-[#38BDF8]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Restablecer filtros
              </button>
            )}
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2">
            {filtered.map((project, idx) => {
              const detailPath = `/proyectos/${getProjectSlug(project)}`;
              const catName = resolveProjectCategoryName(project, categories);
              const techAreas = resolveProjectTechnologyAreas(project, categories);
              const techTags = [...(project.technologies ?? [])].slice(0, 3);
              return (
                <Reveal key={project.id} delayMs={Math.min(idx * 50, 200)}>
                  <article className="card-interactive group flex h-full flex-col overflow-hidden rounded-lg border border-[#1E3249] bg-[#0D1B2A]">
                    <Link to={detailPath} className="block overflow-hidden bg-[#0A1624]">
                      <ResilientImage
                        src={project.imageUrl}
                        alt={project.title}
                        fallbackTitle={project.title}
                        className="aspect-[4/3] w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                      />
                    </Link>

                    <div className="flex flex-1 flex-col p-6">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#94A3B8]">
                        <p>
                          <span>{catName}</span>
                          {project.sector && (
                            <>
                              <span className="mx-1.5 text-[#334155]" aria-hidden="true">·</span>
                              <span>{project.sector}</span>
                            </>
                          )}
                          {project.year && (
                            <>
                              <span className="mx-1.5 text-[#334155]" aria-hidden="true">·</span>
                              <span className="font-['IBM_Plex_Mono'] tabular-nums">{project.year}</span>
                            </>
                          )}
                        </p>
                        {project.projectStatus && (
                          <span className="font-['IBM_Plex_Mono'] text-[11px] text-[#38BDF8]">
                            {project.projectStatus}
                          </span>
                        )}
                      </div>

                      <h2 className="mt-2 font-['Manrope'] text-lg font-semibold leading-snug text-[#F1F5F9]">
                        <Link to={detailPath} className="transition-colors hover:text-[#38BDF8]">
                          {project.title}
                        </Link>
                      </h2>

                      {project.summary && (
                        <p className="mt-2.5 flex-1 text-sm leading-relaxed text-[#CBD5E1]">
                          {project.summary}
                        </p>
                      )}

                      {(techTags.length > 0 || techAreas.length > 0) && (
                        <div className="mt-4 flex flex-wrap gap-1.5">
                          {techAreas.slice(0, 2).map((area) => (
                            <span
                              key={area.id}
                              className="rounded border border-[#26405D] bg-[#07111C] px-2 py-0.5 text-[11px] text-[#38BDF8]"
                            >
                              {area.name}
                            </span>
                          ))}
                          {techTags.map((t, i) => (
                            <span
                              key={`${project.id}-tag-${i}`}
                              className="rounded border border-[#1E3249] bg-[#07111C] px-2 py-0.5 font-['IBM_Plex_Mono'] text-[11px] text-[#94A3B8]"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="mt-5 flex items-center justify-between border-t border-[#1E3249] pt-4 text-xs">
                        <span className="text-[#94A3B8]">{project.location}</span>
                        <Link
                          to={detailPath}
                          className="group/btn inline-flex items-center gap-1 font-semibold text-[#38BDF8] transition-colors hover:text-[#7DD3FC] whitespace-nowrap shrink-0"
                        >
                          Ver caso de estudio
                          <ArrowRight
                            className="h-3.5 w-3.5 transition-transform duration-200 group-hover/btn:translate-x-0.5"
                            aria-hidden="true"
                          />
                        </Link>
                      </div>
                    </div>
                  </article>
                </Reveal>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
