import { useMemo, useState, type ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getProjectSlug, type ProjectCategory, type ProjectItem } from '@gmt/core';
import { ResilientImage, Reveal } from '@gmt/ui';

interface ProjectsSectionProps {
  projects: ProjectItem[];
  maxItems?: number;
  showFilters?: boolean;
  selectedCategory?: string;
  onSelectCategory?: (category: string) => void;
  headerSlot?: ReactNode;
  footerLink?: { to: string; label: string };
  headingLevel?: 'h1' | 'h2';
}

const ALL_FILTER = 'Todos';

export function ProjectsSection({
  projects,
  maxItems,
  showFilters = true,
  selectedCategory: controlledCategory,
  onSelectCategory,
  headerSlot,
  footerLink,
  headingLevel = 'h2',
}: ProjectsSectionProps) {
  const [internalCategory, setInternalCategory] = useState<string>(ALL_FILTER);
  const selectedCategory = controlledCategory ?? internalCategory;
  const setCategory = onSelectCategory ?? setInternalCategory;
  const Heading = headingLevel;

  const categories = useMemo(() => {
    const present = Array.from(new Set(projects.map((p) => p.category))) as ProjectCategory[];
    return [ALL_FILTER, ...present];
  }, [projects]);

  const filtered = useMemo(() => {
    const base =
      selectedCategory === ALL_FILTER
        ? projects
        : projects.filter((p) => p.category === selectedCategory);
    return typeof maxItems === 'number' ? base.slice(0, maxItems) : base;
  }, [projects, selectedCategory, maxItems]);

  return (
    <section id="proyectos" className="border-t border-[#1E3249] bg-[#07111C] py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
        {headerSlot}
        <Reveal className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <Heading className="font-['Manrope'] text-[clamp(1.65rem,3vw,2.35rem)] font-bold tracking-[-0.02em] text-[#F8FAFC]">
              Proyectos recientes
            </Heading>
            <p className="mt-3 text-[15px] leading-relaxed text-[#CBD5E1]">
              Casos de automatización, maquinaria especial, manufactura CNC y modernización de tableros desarrollados bajo especificación industrial.
            </p>
          </div>

          {showFilters ? (
            <div
              className="flex flex-wrap items-center gap-1 rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-1"
              role="tablist"
              aria-label="Filtrar proyectos por especialidad"
            >
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === cat}
                  onClick={() => setCategory(cat)}
                  className={`cursor-pointer whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-all duration-200 ${
                    selectedCategory === cat
                      ? 'bg-[#0284C7] text-white'
                      : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          ) : footerLink ? (
            <Link
              to={footerLink.to}
              className="group inline-flex items-center gap-1.5 text-sm font-semibold text-[#38BDF8] transition-colors hover:text-[#7DD3FC] whitespace-nowrap shrink-0"
            >
              {footerLink.label}
              <ArrowRight
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          ) : null}
        </Reveal>

        {filtered.length === 0 ? (
          <div className="mt-12 rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-12 text-center">
            <p className="text-sm text-[#94A3B8]">
              No hay proyectos registrados en esta categoría todavía.
            </p>
          </div>
        ) : (
          <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-2">
            {filtered.map((project, idx) => {
              const detailPath = `/proyectos/${getProjectSlug(project)}`;
              return (
                <Reveal key={project.id} delayMs={idx * 70}>
                  <article className="card-interactive group flex h-full flex-col overflow-hidden rounded-lg border border-[#1E3249] bg-[#0D1B2A]">
                    <Link
                      to={detailPath}
                      className="block overflow-hidden bg-[#0A1624]"
                    >
                      <ResilientImage
                        src={project.imageUrl}
                        alt={project.title}
                        fallbackTitle={project.title}
                        className="aspect-[4/3] w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                      />
                    </Link>

                    <div className="flex flex-1 flex-col p-6">
                      <p className="text-xs text-[#94A3B8]">
                        <span>{project.category}</span>
                        <span className="mx-1.5 text-[#334155]" aria-hidden="true">
                          ·
                        </span>
                        <span>{project.sector}</span>
                        <span className="mx-1.5 text-[#334155]" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-['IBM_Plex_Mono'] tabular-nums">{project.year}</span>
                      </p>

                      <h3 className="mt-2 font-['Manrope'] text-lg font-semibold leading-snug text-[#F1F5F9]">
                        <Link
                          to={detailPath}
                          className="transition-colors hover:text-[#38BDF8]"
                        >
                          {project.title}
                        </Link>
                      </h3>

                      <p className="mt-2.5 flex-1 text-sm leading-relaxed text-[#CBD5E1]">
                        {project.summary}
                      </p>

                      <div className="mt-5 flex items-center justify-between border-t border-[#1E3249] pt-4 text-xs">
                        <span className="text-[#94A3B8]">{project.location}</span>
                        <Link
                          to={detailPath}
                          className="group/btn inline-flex items-center gap-1 font-semibold text-[#38BDF8] transition-colors hover:text-[#7DD3FC] whitespace-nowrap shrink-0"
                        >
                          Ver ficha técnica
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
