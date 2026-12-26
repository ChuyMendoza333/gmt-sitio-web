import type { ProjectCategoryItem, ProjectItem, SiteContent } from '@gmt/core';
import { ProjectCaseStudyView } from '@gmt/ui';
import { X } from 'lucide-react';

interface ProjectPreviewProps {
  project: ProjectItem;
  categories: ProjectCategoryItem[];
  content: SiteContent;
  onClose: () => void;
}

export function ProjectPreview({
  project,
  categories,
  content,
  onClose,
}: ProjectPreviewProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Vista previa de ${project.title}`}
      className="fixed inset-0 z-50 overflow-y-auto bg-[#030912]/90 p-4 sm:p-8"
      onClick={onClose}
    >
      <div
        className="mx-auto max-w-6xl rounded-xl border border-[#1E3249] bg-[#07111C] p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-6 flex items-center justify-between gap-4 border-b border-[#1E3249] pb-4">
          <div>
            <p className="font-['IBM_Plex_Mono'] text-[11px] text-[#38BDF8]">
              Vista previa de caso de estudio · /proyectos/{project.slug || 'sin-slug'}
            </p>
            <p className="text-xs text-[#94A3B8]">
              Las secciones vacías se ocultan automáticamente en la publicación pública.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-[#26405D] bg-[#0D1B2A] text-[#F1F5F9] hover:border-[#38BDF8]"
            aria-label="Cerrar vista previa"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <ProjectCaseStudyView
          project={project}
          categories={categories}
          services={content.services}
          catalog={content.catalog}
          allProjects={content.projects}
          isPreview
        />
      </div>
    </div>
  );
}
