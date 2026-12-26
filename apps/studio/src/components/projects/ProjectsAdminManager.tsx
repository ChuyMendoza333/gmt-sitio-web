import { DEFAULT_PROJECT_CATEGORIES, IMG_CUSTOM_ASSEMBLY } from '@gmt/content';
import {
  buildProjectMediaManifest,
  createId,
  ensureUniqueSlug,
  resolveProjectCategoryName,
  slugify,
  validateProjectFields,
  validateSlugForSave,
  type ProjectCategoryItem,
  type ProjectItem,
  type ProjectPublicationStatus,
  type SiteContent,
} from '@gmt/core';
import { downloadJsonFile } from '@gmt/core/browser';
import { ResilientImage } from '@gmt/ui';
import {
  Archive,
  ArrowDown,
  ArrowUp,
  Copy,
  Download,
  Eye,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ProjectEditor } from './ProjectEditor';
import { ProjectPreview } from './ProjectPreview';

interface ProjectsAdminManagerProps {
  content: SiteContent;
  onUpdateContent: (next: SiteContent) => boolean | void;
  onNotify: (message: string) => void;
}

type InnerTab = 'proyectos' | 'categorias';

const PUBLICATION_LABELS: Record<ProjectPublicationStatus, string> = {
  published: 'Publicado',
  draft: 'Borrador',
  archived: 'Archivado',
};

function cleanLines(arr?: string[]): string[] | undefined {
  if (!arr) return undefined;
  const cleaned = arr.map((item) => item.trim()).filter(Boolean);
  return cleaned.length > 0 ? cleaned : undefined;
}

export function ProjectsAdminManager({
  content,
  onUpdateContent,
  onNotify,
}: ProjectsAdminManagerProps) {
  const categories = [...(content.projectCategories ?? DEFAULT_PROJECT_CATEGORIES)].sort(
    (a, b) => a.order - b.order
  );
  const projects = [...content.projects].sort(
    (a, b) => (a.displayOrder ?? 999) - (b.displayOrder ?? 999)
  );

  const [innerTab, setInnerTab] = useState<InnerTab>('proyectos');
  const [editingProject, setEditingProject] = useState<ProjectItem | null>(null);
  const [previewProject, setPreviewProject] = useState<ProjectItem | null>(null);
  const [slugError, setSlugError] = useState('');
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [validationWarnings, setValidationWarnings] = useState<string[]>([]);

  // Category CRUD state
  const [editingCategory, setEditingCategory] = useState<ProjectCategoryItem | null>(null);
  const [categoryError, setCategoryError] = useState('');

  const handleNewProject = () => {
    setSlugError('');
    setValidationErrors([]);
    setValidationWarnings([]);
    setEditingProject({
      id: createId('prj'),
      slug: '',
      title: '',
      category: categories[0]?.name ?? 'Automatización industrial',
      categoryId: categories[0]?.id,
      publicationStatus: 'draft',
      displayOrder: projects.length + 1,
      sector: '',
      year: String(new Date().getFullYear()),
      location: '',
      summary: '',
      challenge: '',
      solution: '',
      outcome: '',
      specs: [],
      imageUrl: IMG_CUSTOM_ASSEMBLY,
      featured: false,
      specGroups: [],
      technologies: [],
      technologyAreaIds: [],
      media: [],
      timeline: [],
      relatedServiceIds: [],
      relatedCatalogIds: [],
      relatedProjectIds: [],
    });
  };

  const handleSaveProject = (e: FormEvent) => {
    e.preventDefault();
    if (!editingProject) return;

    const slugCheck = validateSlugForSave(
      content.projects,
      editingProject.slug || editingProject.title,
      editingProject.id
    );
    if (!slugCheck.ok) {
      setSlugError(slugCheck.error);
      onNotify(slugCheck.error);
      return;
    }
    setSlugError('');

    const cleaned: ProjectItem = {
      ...editingProject,
      slug: slugCheck.slug,
      title: editingProject.title.trim(),
      sector: editingProject.sector.trim(),
      location: editingProject.location.trim(),
      year: editingProject.year.trim(),
      summary: editingProject.summary.trim(),
      challenge: editingProject.challenge.trim(),
      solution: editingProject.solution.trim(),
      outcome: editingProject.outcome.trim(),
      specs: editingProject.specs.map((s) => s.trim()).filter(Boolean),
      requirements: cleanLines(editingProject.requirements),
      constraints: cleanLines(editingProject.constraints),
      objectives: cleanLines(editingProject.objectives),
      results: cleanLines(editingProject.results),
      benefits: cleanLines(editingProject.benefits),
      limitations: cleanLines(editingProject.limitations),
      technologies: cleanLines(editingProject.technologies),
    };

    const check = validateProjectFields(cleaned, content);
    setValidationErrors(check.errors);
    setValidationWarnings(check.warnings);

    if (check.errors.length > 0) {
      onNotify(`Corrige ${check.errors.length} error(es) antes de guardar el proyecto.`);
      return;
    }

    const exists = content.projects.some((p) => p.id === cleaned.id);
    const saved = onUpdateContent({
      ...content,
      projects: exists
        ? content.projects.map((p) => (p.id === cleaned.id ? cleaned : p))
        : [...content.projects, cleaned],
    });
    if (saved === false) return;

    setEditingProject(null);
    onNotify(
      check.warnings.length > 0
        ? `Proyecto guardado con ${check.warnings.length} advertencia(s).`
        : exists
          ? 'Proyecto actualizado.'
          : 'Proyecto agregado.'
    );
  };

  const handleDuplicate = (project: ProjectItem) => {
    const usedSlugs = new Set(content.projects.map((p) => p.slug));
    const newId = createId('prj');
    const copy: ProjectItem = {
      ...project,
      id: newId,
      slug: ensureUniqueSlug(`${project.slug}-copia`, usedSlugs, newId),
      title: `${project.title} (copia)`,
      publicationStatus: 'draft',
      featured: false,
      displayOrder: projects.length + 1,
    };
    const saved = onUpdateContent({ ...content, projects: [...content.projects, copy] });
    if (saved === false) return;
    onNotify('Proyecto duplicado en estado borrador.');
  };

  const handleSetPublication = (id: string, publicationStatus: ProjectPublicationStatus) => {
    const saved = onUpdateContent({
      ...content,
      projects: content.projects.map((p) => (p.id === id ? { ...p, publicationStatus } : p)),
    });
    if (saved === false) return;
    onNotify(`Estado actualizado a "${PUBLICATION_LABELS[publicationStatus]}".`);
  };

  const handleDeleteProject = (id: string) => {
    const saved = onUpdateContent({
      ...content,
      projects: content.projects.filter((p) => p.id !== id),
    });
    if (saved === false) return;
    onNotify('Proyecto eliminado.');
  };

  const handleMoveProject = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= projects.length) return;
    const copy = [...projects];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    const reordered = copy.map((p, i) => ({ ...p, displayOrder: i + 1 }));
    onUpdateContent({ ...content, projects: reordered });
  };

  const handleExportAllManifest = () => {
    const manifest = buildProjectMediaManifest(projects);
    downloadJsonFile('gmt-projects-media-manifest.json', manifest);
    onNotify('Manifiesto multimedia de todos los proyectos exportado.');
  };

  // --- Categories CRUD ---
  const handleSaveCategory = (e: FormEvent) => {
    e.preventDefault();
    if (!editingCategory || !editingCategory.name.trim()) return;
    const slugCheck = validateSlugForSave(
      categories,
      editingCategory.slug || editingCategory.name,
      editingCategory.id
    );
    if (!slugCheck.ok) {
      setCategoryError(slugCheck.error);
      return;
    }
    setCategoryError('');
    const exists = categories.some((c) => c.id === editingCategory.id);
    const cleaned: ProjectCategoryItem = {
      ...editingCategory,
      name: editingCategory.name.trim(),
      slug: slugCheck.slug,
      description: editingCategory.description?.trim() || undefined,
    };
    const nextCats = exists
      ? categories.map((c) => (c.id === cleaned.id ? cleaned : c))
      : [...categories, cleaned];
    const saved = onUpdateContent({ ...content, projectCategories: nextCats });
    if (saved === false) return;
    setEditingCategory(null);
    onNotify(exists ? 'Categoría actualizada.' : 'Categoría creada.');
  };

  const handleDeleteCategory = (id: string) => {
    const usedCount = content.projects.filter(
      (p) => p.categoryId === id || (p.technologyAreaIds ?? []).includes(id)
    ).length;
    const nextCats = categories
      .filter((c) => c.id !== id)
      .map((c, i) => ({ ...c, order: i + 1 }));
    const saved = onUpdateContent({ ...content, projectCategories: nextCats });
    if (saved === false) return;
    onNotify(
      usedCount > 0
        ? `Categoría eliminada (${usedCount} proyecto(s) mantienen su referencia para reclasificación).`
        : 'Categoría eliminada.'
    );
  };

  const handleMoveCategory = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= categories.length) return;
    const copy = [...categories];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    onUpdateContent({
      ...content,
      projectCategories: copy.map((c, i) => ({ ...c, order: i + 1 })),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-['Manrope'] text-lg font-semibold text-[#F1F5F9]">
            Portafolio de proyectos y casos de estudio
          </h2>
          <p className="mt-0.5 text-xs text-[#94A3B8]">
            Administra casos técnicos, especificaciones dinámicas, multimedia, cronología, categorías y relaciones.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportAllManifest}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-md border border-[#26405D] bg-[#0D1B2A] px-3 py-1.5 text-xs font-medium text-[#F1F5F9] hover:border-[#38BDF8]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Manifiesto multimedia
          </button>
          {innerTab === 'proyectos' && !editingProject && (
            <button
              type="button"
              onClick={handleNewProject}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-md bg-[#0284C7] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0369A1]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Nuevo proyecto
            </button>
          )}
          {innerTab === 'categorias' && !editingCategory && (
            <button
              type="button"
              onClick={() => {
                setCategoryError('');
                setEditingCategory({
                  id: createId('cat-prj'),
                  name: '',
                  slug: '',
                  description: '',
                  order: categories.length + 1,
                });
              }}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-md bg-[#0284C7] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0369A1]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Nueva categoría
            </button>
          )}
        </div>
      </div>

      {/* Inner tabs */}
      <div className="flex w-fit gap-1 rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-1">
        <button
          type="button"
          onClick={() => {
            setInnerTab('proyectos');
            setEditingCategory(null);
          }}
          className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
            innerTab === 'proyectos' ? 'bg-[#0284C7] text-white' : 'text-[#CBD5E1] hover:text-white'
          }`}
        >
          Proyectos ({projects.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setInnerTab('categorias');
            setEditingProject(null);
          }}
          className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
            innerTab === 'categorias' ? 'bg-[#0284C7] text-white' : 'text-[#CBD5E1] hover:text-white'
          }`}
        >
          Categorías ({categories.length})
        </button>
      </div>

      {innerTab === 'proyectos' && (
        editingProject ? (
          <ProjectEditor
            draft={editingProject}
            categories={categories}
            content={content}
            slugError={slugError}
            validationErrors={validationErrors}
            validationWarnings={validationWarnings}
            onChange={setEditingProject}
            onClearSlugError={() => setSlugError('')}
            onPreview={() => setPreviewProject(editingProject)}
            onCancel={() => {
              setEditingProject(null);
              setSlugError('');
              setValidationErrors([]);
              setValidationWarnings([]);
            }}
            onSave={handleSaveProject}
            onNotify={onNotify}
          />
        ) : (
          <div className="divide-y divide-[#1E3249] rounded-lg border border-[#1E3249] bg-[#0D1B2A]">
            {projects.map((p, idx) => {
              const pubStatus: ProjectPublicationStatus = p.publicationStatus ?? 'published';
              return (
                <div
                  key={p.id}
                  className="flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-4">
                    <ResilientImage
                      src={p.imageUrl}
                      alt={p.title}
                      fallbackTitle={p.title}
                      className="h-14 w-20 shrink-0 rounded border border-[#1E3249] object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#F1F5F9]">
                        {p.title}
                        {p.featured && (
                          <span className="ml-2 font-['IBM_Plex_Mono'] text-[10px] font-normal text-[#38BDF8]">
                            DESTACADO
                          </span>
                        )}
                      </p>
                      <p className="mt-0.5 text-xs text-[#94A3B8]">
                        {resolveProjectCategoryName(p, categories)} · {p.year} ·{' '}
                        <span
                          className={
                            pubStatus === 'published'
                              ? 'text-[#38BDF8]'
                              : pubStatus === 'draft'
                                ? 'text-[#FBBF24]'
                                : 'text-[#94A3B8]'
                          }
                        >
                          {PUBLICATION_LABELS[pubStatus]}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveProject(idx, -1)}
                      aria-label={`Subir ${p.title}`}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded border border-[#26405D] text-[#CBD5E1] disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === projects.length - 1}
                      onClick={() => handleMoveProject(idx, 1)}
                      aria-label={`Bajar ${p.title}`}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded border border-[#26405D] text-[#CBD5E1] disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewProject(p)}
                      aria-label={`Previsualizar ${p.title}`}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded border border-[#26405D] text-[#38BDF8] hover:bg-[#112236]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicate(p)}
                      aria-label={`Duplicar ${p.title}`}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded border border-[#26405D] text-[#CBD5E1] hover:bg-[#112236]"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    {pubStatus !== 'archived' ? (
                      <button
                        type="button"
                        onClick={() => handleSetPublication(p.id, 'archived')}
                        aria-label={`Archivar ${p.title}`}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded border border-[#26405D] text-[#94A3B8] hover:text-[#FBBF24]"
                      >
                        <Archive className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSetPublication(p.id, 'published')}
                        aria-label={`Restaurar ${p.title}`}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded border border-[#26405D] text-[#38BDF8] hover:bg-[#112236]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setSlugError('');
                        setValidationErrors([]);
                        setValidationWarnings([]);
                        setEditingProject(p);
                      }}
                      className="inline-flex h-8 cursor-pointer items-center gap-1 rounded border border-[#26405D] px-2.5 text-xs font-medium text-[#F1F5F9] hover:bg-[#112236]"
                    >
                      <Pencil className="h-3 w-3" aria-hidden="true" />
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProject(p.id)}
                      aria-label={`Eliminar ${p.title}`}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded border border-[#1E3249] text-[#94A3B8] hover:border-[#7F1D1D] hover:text-[#F87171]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {innerTab === 'categorias' && (
        editingCategory ? (
          <form
            onSubmit={handleSaveCategory}
            className="space-y-4 rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-6"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">
                  Nombre de la categoría *
                </label>
                <input
                  type="text"
                  required
                  value={editingCategory.name}
                  onChange={(e) =>
                    setEditingCategory({ ...editingCategory, name: e.target.value })
                  }
                  className="mt-1 h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 text-sm text-[#F1F5F9]"
                />
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-medium text-[#CBD5E1]">Slug *</label>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingCategory({
                        ...editingCategory,
                        slug: slugify(editingCategory.name),
                      })
                    }
                    className="cursor-pointer text-[11px] text-[#38BDF8] hover:underline"
                  >
                    Generar
                  </button>
                </div>
                <input
                  type="text"
                  required
                  value={editingCategory.slug}
                  onChange={(e) => {
                    setCategoryError('');
                    setEditingCategory({ ...editingCategory, slug: e.target.value });
                  }}
                  className="mt-1 h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 font-['IBM_Plex_Mono'] text-xs text-[#F1F5F9]"
                />
                {categoryError && (
                  <p role="alert" className="mt-1 text-[11px] text-[#FCA5A5]">
                    {categoryError}
                  </p>
                )}
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#CBD5E1]">
                  Descripción opcional
                </label>
                <input
                  type="text"
                  value={editingCategory.description ?? ''}
                  onChange={(e) =>
                    setEditingCategory({ ...editingCategory, description: e.target.value })
                  }
                  className="mt-1 h-10 w-full rounded-md border border-[#26405D] bg-[#07111C] px-3 text-xs text-[#F1F5F9]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingCategory(null)}
                className="min-h-[38px] cursor-pointer rounded-md border border-[#26405D] px-4 py-1.5 text-xs text-[#CBD5E1]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="min-h-[38px] cursor-pointer rounded-md bg-[#0284C7] px-4 py-1.5 text-xs font-semibold text-white"
              >
                Guardar categoría
              </button>
            </div>
          </form>
        ) : (
          <div className="divide-y divide-[#1E3249] rounded-lg border border-[#1E3249] bg-[#0D1B2A]">
            {categories.map((cat, idx) => (
              <div
                key={cat.id}
                className="flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <div>
                  <p className="text-sm font-medium text-[#F1F5F9]">{cat.name}</p>
                  <p className="font-['IBM_Plex_Mono'] text-[11px] text-[#94A3B8]">{cat.slug}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleMoveCategory(idx, -1)}
                    aria-label={`Subir ${cat.name}`}
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded border border-[#26405D] text-[#CBD5E1] disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === categories.length - 1}
                    onClick={() => handleMoveCategory(idx, 1)}
                    aria-label={`Bajar ${cat.name}`}
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded border border-[#26405D] text-[#CBD5E1] disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCategoryError('');
                      setEditingCategory(cat);
                    }}
                    className="cursor-pointer rounded border border-[#26405D] px-2.5 py-1 text-xs font-medium text-[#F1F5F9] hover:bg-[#112236]"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteCategory(cat.id)}
                    aria-label={`Eliminar ${cat.name}`}
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded border border-[#1E3249] text-[#94A3B8] hover:text-[#F87171]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {previewProject && (
        <ProjectPreview
          project={previewProject}
          categories={categories}
          content={content}
          onClose={() => setPreviewProject(null)}
        />
      )}
    </div>
  );
}
