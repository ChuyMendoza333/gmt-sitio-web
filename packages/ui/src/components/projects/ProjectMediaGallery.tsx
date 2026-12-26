import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  Film,
  Maximize2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { PROJECT_MEDIA_TYPE_LABELS } from '@gmt/content';
import {
  isDocumentMediaType,
  isVisualMediaType,
  type ProjectMediaItem,
} from '@gmt/core';
import { ResilientImage } from '../ResilientImage';

export interface ProjectMediaGalleryProps {
  media: ProjectMediaItem[];
  projectTitle: string;
}

const ALL_CATEGORIES = 'Todas';

export function ProjectMediaGallery({ media, projectTitle }: ProjectMediaGalleryProps) {
  const visibleItems = useMemo(
    () =>
      [...media]
        .filter((m) => m.visible !== false && m.path?.trim())
        .sort((a, b) => a.order - b.order),
    [media]
  );

  const visualAndVideo = useMemo(
    () => visibleItems.filter((m) => isVisualMediaType(m.type) || m.type === 'video'),
    [visibleItems]
  );
  const documents = useMemo(
    () => visibleItems.filter((m) => isDocumentMediaType(m.type)),
    [visibleItems]
  );

  const categories = useMemo(() => {
    const present = Array.from(new Set(visualAndVideo.map((m) => m.category)));
    return present.length > 1 ? [ALL_CATEGORIES, ...present] : [];
  }, [visualAndVideo]);

  const [selectedCategory, setSelectedCategory] = useState<string>(ALL_CATEGORIES);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [zoomed, setZoomed] = useState(false);

  const filteredMedia = useMemo(
    () =>
      selectedCategory === ALL_CATEGORIES
        ? visualAndVideo
        : visualAndVideo.filter((m) => m.category === selectedCategory),
    [visualAndVideo, selectedCategory]
  );

  const activeIndex = activeId ? filteredMedia.findIndex((m) => m.id === activeId) : -1;
  const activeItem = activeIndex >= 0 ? filteredMedia[activeIndex] : null;

  const closeLightbox = useCallback(() => {
    setActiveId(null);
    setZoomed(false);
  }, []);

  const showPrev = useCallback(() => {
    if (filteredMedia.length === 0 || activeIndex < 0) return;
    const prevIdx = (activeIndex - 1 + filteredMedia.length) % filteredMedia.length;
    setActiveId(filteredMedia[prevIdx].id);
    setZoomed(false);
  }, [filteredMedia, activeIndex]);

  const showNext = useCallback(() => {
    if (filteredMedia.length === 0 || activeIndex < 0) return;
    const nextIdx = (activeIndex + 1) % filteredMedia.length;
    setActiveId(filteredMedia[nextIdx].id);
    setZoomed(false);
  }, [filteredMedia, activeIndex]);

  useEffect(() => {
    if (!activeItem) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeLightbox();
      else if (event.key === 'ArrowLeft') showPrev();
      else if (event.key === 'ArrowRight') showNext();
      else if (event.key === '+' || event.key === '=') {
        if (isVisualMediaType(activeItem.type)) setZoomed(true);
      } else if (event.key === '-') {
        setZoomed(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeItem, closeLightbox, showPrev, showNext]);

  if (visibleItems.length === 0) return null;

  return (
    <div className="space-y-8">
      {visualAndVideo.length > 0 && (
        <div className="space-y-5">
          {categories.length > 0 && (
            <div
              className="flex flex-wrap gap-1 rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-1 w-fit max-w-full"
              role="tablist"
              aria-label="Filtrar galería por etapa"
            >
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`cursor-pointer whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    selectedCategory === cat
                      ? 'bg-[#0284C7] text-white'
                      : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredMedia.map((item) => {
              const isVideo = item.type === 'video';
              return (
                <figure
                  key={item.id}
                  id={`media-${item.id}`}
                  className="group flex flex-col overflow-hidden rounded-lg border border-[#1E3249] bg-[#0D1B2A]"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveId(item.id);
                      setZoomed(false);
                    }}
                    className="relative block cursor-pointer overflow-hidden bg-[#07111C] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
                    aria-label={`Ampliar ${item.title}`}
                  >
                    {isVideo ? (
                      item.coverImageUrl ? (
                        <ResilientImage
                          src={item.coverImageUrl}
                          alt={item.alt || item.title}
                          fallbackTitle={item.title}
                          className="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="flex aspect-[4/3] w-full items-center justify-center bg-[#0A1624] text-[#94A3B8]">
                          <Film className="h-10 w-10 text-[#38BDF8]" aria-hidden="true" />
                        </div>
                      )
                    ) : (
                      <ResilientImage
                        src={item.path}
                        alt={item.alt || item.title || projectTitle}
                        fallbackTitle={item.title || projectTitle}
                        className="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    )}
                    <span className="absolute right-2.5 bottom-2.5 inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#1E3249] bg-[#07111C]/85 text-[#F1F5F9] opacity-85 transition-opacity group-hover:opacity-100">
                      {isVideo ? (
                        <Film className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
                      ) : (
                        <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </span>
                  </button>
                  <figcaption className="flex flex-1 flex-col gap-1 p-4">
                    <p className="font-['IBM_Plex_Mono'] text-[11px] text-[#38BDF8]">
                      {PROJECT_MEDIA_TYPE_LABELS[item.type]} · {item.category}
                    </p>
                    <p className="text-sm font-medium text-[#F1F5F9]">{item.title}</p>
                    {item.description && (
                      <p className="mt-0.5 text-xs leading-relaxed text-[#94A3B8]">
                        {item.description}
                      </p>
                    )}
                  </figcaption>
                </figure>
              );
            })}
          </div>
        </div>
      )}

      {documents.length > 0 && (
        <div id="documentacion" className="space-y-3">
          <h3 className="font-['Manrope'] text-base font-semibold text-[#F8FAFC]">
            Documentación relacionada
          </h3>
          <ul className="divide-y divide-[#1E3249] rounded-lg border border-[#1E3249] bg-[#0D1B2A]">
            {documents.map((doc) => (
              <li
                key={doc.id}
                id={`media-${doc.id}`}
                className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="inline-flex items-center gap-2 text-sm font-medium text-[#F1F5F9]">
                    <FileText className="h-4 w-4 shrink-0 text-[#38BDF8]" aria-hidden="true" />
                    <span className="truncate">{doc.title}</span>
                  </p>
                  <p className="mt-0.5 text-xs text-[#94A3B8]">
                    {PROJECT_MEDIA_TYPE_LABELS[doc.type]} · {doc.category}
                    {doc.description ? ` · ${doc.description}` : ''}
                  </p>
                </div>
                <a
                  href={doc.path}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#26405D] bg-[#07111C] px-3 py-1.5 text-xs font-medium text-[#38BDF8] transition-colors hover:border-[#38BDF8]"
                >
                  Abrir recurso
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      {activeItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Vista ampliada: ${activeItem.title}`}
          className="fixed inset-0 z-50 flex flex-col bg-[#030912]/95 p-4 sm:p-6"
          onClick={closeLightbox}
        >
          <div
            className="flex items-center justify-between gap-4 border-b border-[#1E3249] pb-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="min-w-0">
              <p className="font-['IBM_Plex_Mono'] text-[11px] text-[#38BDF8]">
                {activeIndex + 1} / {filteredMedia.length} · {PROJECT_MEDIA_TYPE_LABELS[activeItem.type]} · {activeItem.category}
              </p>
              <p className="truncate text-sm font-semibold text-[#F8FAFC]">{activeItem.title}</p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {isVisualMediaType(activeItem.type) && (
                <button
                  type="button"
                  onClick={() => setZoomed((z) => !z)}
                  aria-label={zoomed ? 'Reducir imagen' : 'Ampliar imagen'}
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-[#26405D] bg-[#0D1B2A] text-[#F1F5F9] hover:border-[#38BDF8]"
                >
                  {zoomed ? <ZoomOut className="h-4 w-4" /> : <ZoomIn className="h-4 w-4" />}
                </button>
              )}
              <button
                type="button"
                onClick={closeLightbox}
                aria-label="Cerrar galería"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-[#26405D] bg-[#0D1B2A] text-[#F1F5F9] hover:border-[#38BDF8]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div
            className="relative flex flex-1 items-center justify-center overflow-auto py-4"
            onClick={(e) => e.stopPropagation()}
          >
            {filteredMedia.length > 1 && (
              <button
                type="button"
                onClick={showPrev}
                aria-label="Recurso anterior"
                className="absolute left-2 z-10 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-md border border-[#26405D] bg-[#0D1B2A]/90 text-[#F1F5F9] hover:border-[#38BDF8]"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}

            {activeItem.type === 'video' ? (
              <video
                src={activeItem.path}
                poster={activeItem.coverImageUrl}
                controls
                className="max-h-[75vh] w-full max-w-4xl rounded-lg border border-[#1E3249] bg-black"
              >
                Tu navegador no admite reproducción de video directa.
              </video>
            ) : (
              <div
                onClick={() => setZoomed((z) => !z)}
                className={`cursor-zoom-in transition-transform duration-200 ${
                  zoomed ? 'cursor-zoom-out scale-150 origin-center' : 'max-h-[75vh]'
                }`}
              >
                <ResilientImage
                  src={activeItem.path}
                  alt={activeItem.alt || activeItem.title || projectTitle}
                  fallbackTitle={activeItem.title || projectTitle}
                  loading="eager"
                  className="max-h-[75vh] w-auto max-w-full rounded-md border border-[#1E3249] object-contain"
                />
              </div>
            )}

            {filteredMedia.length > 1 && (
              <button
                type="button"
                onClick={showNext}
                aria-label="Siguiente recurso"
                className="absolute right-2 z-10 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-md border border-[#26405D] bg-[#0D1B2A]/90 text-[#F1F5F9] hover:border-[#38BDF8]"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </div>

          {activeItem.description && (
            <p
              className="border-t border-[#1E3249] pt-3 text-center text-xs text-[#CBD5E1]"
              onClick={(e) => e.stopPropagation()}
            >
              {activeItem.description}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
