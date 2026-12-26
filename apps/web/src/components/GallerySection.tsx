import { useMemo, useState, type ReactNode } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { GalleryCategory, GalleryItem } from '@gmt/core';
import { ResilientImage, Reveal } from '@gmt/ui';

interface GallerySectionProps {
  items: GalleryItem[];
  maxItems?: number;
  showFilters?: boolean;
  selectedCategory?: string;
  onSelectCategory?: (category: string) => void;
  headerSlot?: ReactNode;
  footerLink?: { to: string; label: string };
  headingLevel?: 'h1' | 'h2';
}

const ALL_FILTER = 'Todas';

export function GallerySection({
  items,
  maxItems,
  showFilters = true,
  selectedCategory: controlledCategory,
  onSelectCategory,
  headerSlot,
  footerLink,
  headingLevel = 'h2',
}: GallerySectionProps) {
  const [internalCategory, setInternalCategory] = useState<string>(ALL_FILTER);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const category = controlledCategory ?? internalCategory;
  const setCategory = onSelectCategory ?? setInternalCategory;
  const Heading = headingLevel;

  const categories = useMemo(() => {
    const present = Array.from(new Set(items.map((g) => g.category))) as GalleryCategory[];
    return [ALL_FILTER, ...present];
  }, [items]);

  const filtered = useMemo(() => {
    const base = category === ALL_FILTER ? items : items.filter((g) => g.category === category);
    return typeof maxItems === 'number' ? base.slice(0, maxItems) : base;
  }, [items, category, maxItems]);

  const activeItem = lightboxIndex !== null ? filtered[lightboxIndex] ?? null : null;

  const moveLightbox = (delta: number) => {
    if (lightboxIndex === null || filtered.length === 0) return;
    setLightboxIndex((lightboxIndex + delta + filtered.length) % filtered.length);
  };

  return (
    <section id="galeria" className="border-t border-[#1E3249] bg-[#07111C] py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
        {headerSlot}
        <Reveal className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <Heading className="font-['Manrope'] text-[clamp(1.65rem,3vw,2.35rem)] font-bold tracking-[-0.02em] text-[#F8FAFC]">
              Galería técnica
            </Heading>
            <p className="mt-3 text-[15px] leading-relaxed text-[#CBD5E1]">
              Registro visual de procesos de diseño SolidWorks, maquinado CNC, armado eléctrico de tableros e integración de maquinaria en planta.
            </p>
          </div>

          {showFilters ? (
            <div
              className="flex flex-wrap items-center gap-1 rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-1"
              role="tablist"
              aria-label="Filtrar galería"
            >
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={category === cat}
                  onClick={() => {
                    setCategory(cat);
                    setLightboxIndex(null);
                  }}
                  className={`cursor-pointer whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-all duration-200 ${
                    category === cat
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

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item, idx) => (
            <Reveal key={item.id} delayMs={idx * 45}>
              <button
                type="button"
                onClick={() => setLightboxIndex(idx)}
                className="card-interactive group block w-full cursor-pointer overflow-hidden rounded-lg border border-[#1E3249] bg-[#0D1B2A] text-left"
              >
                <div className="overflow-hidden bg-[#0A1624]">
                  <ResilientImage
                    src={item.imageUrl}
                    alt={item.title}
                    fallbackTitle={item.title}
                    className="aspect-[4/3] w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
                  />
                </div>
                <div className="px-4 py-3.5">
                  <p className="text-sm font-medium text-[#F1F5F9] transition-colors group-hover:text-[#38BDF8]">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[#94A3B8]">
                    {item.category}
                    <span className="mx-1.5 text-[#334155]" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-['IBM_Plex_Mono'] tabular-nums">{item.year}</span>
                  </p>
                </div>
              </button>
            </Reveal>
          ))}
        </div>
      </div>

      {activeItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={activeItem.title}
          onClick={() => setLightboxIndex(null)}
        >
          <div
            className="animate-modal-in w-full max-w-4xl overflow-hidden rounded-lg border border-[#1E3249] bg-[#0A1624] text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative bg-black">
              <ResilientImage
                src={activeItem.imageUrl}
                alt={activeItem.title}
                fallbackTitle={activeItem.title}
                className="max-h-[70vh] w-full object-contain"
              />
              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                aria-label="Cerrar vista ampliada"
                className="absolute right-3 top-3 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-md border border-[#1E3249] bg-[#07111C]/90 text-white transition-colors hover:border-[#38BDF8]"
              >
                <X className="h-5 w-5" />
              </button>
              {filtered.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => moveLightbox(-1)}
                    aria-label="Imagen anterior"
                    className="absolute left-3 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md border border-[#1E3249] bg-[#07111C]/90 text-white transition-colors hover:border-[#38BDF8]"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveLightbox(1)}
                    aria-label="Siguiente imagen"
                    className="absolute right-3 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md border border-[#1E3249] bg-[#07111C]/90 text-white transition-colors hover:border-[#38BDF8]"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
            </div>
            <div className="flex flex-col justify-between gap-2 p-5 sm:flex-row sm:items-center">
              <div>
                <h3 className="font-['Manrope'] text-base font-semibold text-white">
                  {activeItem.title}
                </h3>
                <p className="mt-1 text-sm text-[#CBD5E1]">{activeItem.caption}</p>
              </div>
              <p className="shrink-0 font-['IBM_Plex_Mono'] text-xs text-[#94A3B8] tabular-nums">
                {(lightboxIndex ?? 0) + 1} / {filtered.length}
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
