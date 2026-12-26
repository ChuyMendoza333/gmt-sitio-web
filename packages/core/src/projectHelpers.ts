import type {
  CatalogItem,
  ProjectCategoryItem,
  ProjectItem,
  ProjectMediaItem,
  ServiceItem,
  SiteContent,
} from './types/site';

export type ProjectSortOption = 'order' | 'newest' | 'oldest' | 'title';

export interface ProjectFilterCriteria {
  query?: string;
  category?: string;
  sector?: string;
  technology?: string;
  featuredOnly?: boolean;
  sort?: ProjectSortOption;
}

export interface ProjectMediaManifestEntry {
  projectId: string;
  projectSlug: string;
  projectTitle: string;
  basePath: string;
  coverImageUrl: string;
  resources: Array<{
    id: string;
    type: ProjectMediaItem['type'];
    category: ProjectMediaItem['category'];
    path: string;
    title: string;
    visible: boolean;
    coverImageUrl?: string;
  }>;
}

export function getProjectMediaBasePath(slug: string): string {
  const safeSlug = (slug || 'proyecto').trim().toLowerCase() || 'proyecto';
  return `/media/projects/${safeSlug}/`;
}

export function isBase64DataUrl(value?: string): boolean {
  if (!value) return false;
  return /^data:/i.test(value.trim());
}

export function getPublishedProjects(projects: ProjectItem[]): ProjectItem[] {
  return projects
    .filter((p) => !p.publicationStatus || p.publicationStatus === 'published')
    .sort((a, b) => {
      const orderDiff = (a.displayOrder ?? 999) - (b.displayOrder ?? 999);
      if (orderDiff !== 0) return orderDiff;
      return String(b.year || '').localeCompare(String(a.year || ''));
    });
}

export function resolveProjectCategoryName(
  project: ProjectItem,
  categories: ProjectCategoryItem[] = []
): string {
  if (project.categoryId) {
    const match = categories.find((c) => c.id === project.categoryId);
    if (match) return match.name;
  }
  return project.category || 'Sin categoría';
}

export function resolveProjectTechnologyAreas(
  project: ProjectItem,
  categories: ProjectCategoryItem[] = []
): ProjectCategoryItem[] {
  const ids = Array.isArray(project.technologyAreaIds) ? project.technologyAreaIds : [];
  return ids
    .map((id) => categories.find((c) => c.id === id))
    .filter((c): c is ProjectCategoryItem => Boolean(c));
}

export function isVisualMediaType(type: ProjectMediaItem['type']): boolean {
  return (
    type === 'photo' ||
    type === 'cad_render' ||
    type === 'electrical_diagram' ||
    type === 'architecture_diagram' ||
    type === 'software_screenshot'
  );
}

export function isDocumentMediaType(type: ProjectMediaItem['type']): boolean {
  return type === 'pdf_document' || type === 'technical_file';
}

export function collectProjectSectors(projects: ProjectItem[]): string[] {
  return Array.from(
    new Set(projects.map((p) => p.sector?.trim()).filter((s): s is string => Boolean(s)))
  ).sort((a, b) => a.localeCompare(b, 'es'));
}

export function collectProjectTechnologies(
  projects: ProjectItem[],
  categories: ProjectCategoryItem[] = []
): string[] {
  const set = new Set<string>();
  for (const p of projects) {
    for (const t of p.technologies ?? []) {
      const cleaned = t.trim();
      if (cleaned) set.add(cleaned);
    }
    for (const area of resolveProjectTechnologyAreas(p, categories)) {
      set.add(area.name);
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b, 'es'));
}

export function collectProjectCategoriesPresent(
  projects: ProjectItem[],
  categories: ProjectCategoryItem[] = []
): string[] {
  return Array.from(
    new Set(projects.map((p) => resolveProjectCategoryName(p, categories)).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b, 'es'));
}

export function filterAndSortProjects(
  projects: ProjectItem[],
  criteria: ProjectFilterCriteria,
  categories: ProjectCategoryItem[] = []
): ProjectItem[] {
  const q = (criteria.query ?? '').trim().toLowerCase();
  const catFilter = criteria.category && criteria.category !== 'Todos' ? criteria.category : '';
  const sectorFilter = criteria.sector && criteria.sector !== 'Todos' ? criteria.sector : '';
  const techFilter = criteria.technology && criteria.technology !== 'Todas' ? criteria.technology : '';
  const featuredOnly = Boolean(criteria.featuredOnly);
  const sort = criteria.sort ?? 'order';

  const filtered = projects.filter((project) => {
    const categoryName = resolveProjectCategoryName(project, categories);
    const areaNames = resolveProjectTechnologyAreas(project, categories).map((a) => a.name);
    const techList = [...(project.technologies ?? []), ...areaNames];

    if (featuredOnly && !project.featured) return false;

    if (catFilter) {
      const matchesCat =
        categoryName === catFilter ||
        project.category === catFilter ||
        project.categoryId === catFilter ||
        (project.technologyAreaIds ?? []).includes(catFilter) ||
        areaNames.includes(catFilter);
      if (!matchesCat) return false;
    }

    if (sectorFilter && project.sector !== sectorFilter) return false;

    if (techFilter) {
      const lowerTech = techFilter.toLowerCase();
      if (!techList.some((t) => t.toLowerCase() === lowerTech)) return false;
    }

    if (q) {
      const haystack = [
        project.title,
        project.summary,
        project.sector,
        project.location,
        categoryName,
        project.category,
        project.subcategory ?? '',
        project.client ?? '',
        ...(project.specs ?? []),
        ...techList,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    switch (sort) {
      case 'newest':
        return String(b.endDate || b.year || '').localeCompare(String(a.endDate || a.year || ''));
      case 'oldest':
        return String(a.startDate || a.year || '').localeCompare(String(b.startDate || b.year || ''));
      case 'title':
        return a.title.localeCompare(b.title, 'es');
      case 'order':
      default: {
        const diff = (a.displayOrder ?? 999) - (b.displayOrder ?? 999);
        if (diff !== 0) return diff;
        return String(b.year || '').localeCompare(String(a.year || ''));
      }
    }
  });

  return sorted;
}

export function getProjectsForService(
  service: ServiceItem,
  projects: ProjectItem[]
): ProjectItem[] {
  const published = getPublishedProjects(projects);
  const explicitIds = new Set(service.relatedProjectIds ?? []);
  return published.filter(
    (p) => explicitIds.has(p.id) || (p.relatedServiceIds ?? []).includes(service.id)
  );
}

export function getProjectsForCatalogItem(
  catalogItem: CatalogItem,
  projects: ProjectItem[]
): ProjectItem[] {
  const published = getPublishedProjects(projects);
  return published.filter((p) => (p.relatedCatalogIds ?? []).includes(catalogItem.id));
}

export function buildProjectMediaManifest(projects: ProjectItem[]): {
  generatedAt: string;
  baseDirectory: '/media/projects/';
  note: string;
  projects: ProjectMediaManifestEntry[];
} {
  return {
    generatedAt: new Date().toISOString(),
    baseDirectory: '/media/projects/',
    note: 'Coloca los archivos indicados dentro de public/media/projects/{slug}/ antes de ejecutar npm run build.',
    projects: projects.map((p) => ({
      projectId: p.id,
      projectSlug: p.slug,
      projectTitle: p.title,
      basePath: getProjectMediaBasePath(p.slug),
      coverImageUrl: p.imageUrl,
      resources: [...(p.media ?? [])]
        .sort((a, b) => a.order - b.order)
        .map((m) => ({
          id: m.id,
          type: m.type,
          category: m.category,
          path: m.path,
          title: m.title,
          visible: m.visible,
          ...(m.coverImageUrl ? { coverImageUrl: m.coverImageUrl } : {}),
        })),
    })),
  };
}

export function validateProjectFields(
  project: ProjectItem,
  content: Pick<SiteContent, 'projectCategories' | 'services' | 'catalog' | 'projects'>
): { errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!project.title.trim()) {
    errors.push('El nombre del proyecto es obligatorio.');
  }

  if (isBase64DataUrl(project.imageUrl)) {
    errors.push(
      'La imagen de portada no debe usar Base64. Coloca el archivo en public/media/projects/{slug}/ y usa su ruta.'
    );
  }

  const seenSpecGroupIds = new Set<string>();
  for (const grp of project.specGroups ?? []) {
    if (!grp.name.trim()) {
      errors.push('Todos los grupos de especificaciones deben tener un nombre.');
    }
    if (seenSpecGroupIds.has(grp.id)) {
      errors.push(`ID de grupo de especificaciones duplicado ("${grp.id}").`);
    }
    seenSpecGroupIds.add(grp.id);
    const seenParamIds = new Set<string>();
    for (const param of grp.parameters ?? []) {
      if (!param.name.trim() || !param.value.trim()) {
        warnings.push(
          `El grupo "${grp.name || grp.id}" contiene un parámetro sin nombre o valor.`
        );
      }
      if (seenParamIds.has(param.id)) {
        errors.push(`ID de parámetro duplicado ("${param.id}") en "${grp.name}".`);
      }
      seenParamIds.add(param.id);
    }
  }

  const seenMediaIds = new Set<string>();
  for (const m of project.media ?? []) {
    if (seenMediaIds.has(m.id)) {
      errors.push(`ID de recurso multimedia duplicado ("${m.id}").`);
    }
    seenMediaIds.add(m.id);
    if (!m.path.trim()) {
      errors.push(`Un recurso multimedia ("${m.title || m.id}") no tiene ruta definida.`);
    } else if (isBase64DataUrl(m.path) || isBase64DataUrl(m.coverImageUrl)) {
      errors.push(
        `El recurso "${m.title || m.id}" contiene datos Base64. Utiliza una ruta en /media/projects/${project.slug || '{slug}'}/.`
      );
    }
    if (!m.title.trim()) {
      warnings.push(`El recurso multimedia (${m.id}) no tiene título.`);
    }
    if (isVisualMediaType(m.type) && !m.alt?.trim()) {
      warnings.push(`El recurso visual "${m.title || m.id}" no tiene texto alternativo (alt).`);
    }
  }

  const mediaIds = new Set((project.media ?? []).map((m) => m.id));
  const seenTimelineIds = new Set<string>();
  for (const entry of project.timeline ?? []) {
    if (seenTimelineIds.has(entry.id)) {
      errors.push(`ID de etapa duplicado en cronología ("${entry.id}").`);
    }
    seenTimelineIds.add(entry.id);
    if (!entry.title.trim()) {
      errors.push(`Una etapa de la cronología (${entry.stage}) no tiene título.`);
    }
    for (const mid of entry.mediaIds ?? []) {
      if (!mediaIds.has(mid)) {
        warnings.push(
          `La etapa "${entry.title || entry.stage}" referencia un recurso multimedia inexistente (${mid}).`
        );
      }
    }
  }

  const catIds = new Set((content.projectCategories ?? []).map((c) => c.id));
  if (project.categoryId && catIds.size > 0 && !catIds.has(project.categoryId)) {
    warnings.push(`La categoría asignada (${project.categoryId}) no existe en la taxonomía.`);
  }

  const serviceIds = new Set(content.services.map((s) => s.id));
  for (const sid of project.relatedServiceIds ?? []) {
    if (!serviceIds.has(sid)) {
      warnings.push(`El proyecto referencia el servicio inexistente "${sid}".`);
    }
  }

  const catalogIds = new Set(content.catalog.map((c) => c.id));
  for (const cid of project.relatedCatalogIds ?? []) {
    if (!catalogIds.has(cid)) {
      warnings.push(`El proyecto referencia el producto inexistente "${cid}".`);
    }
  }

  const projectIds = new Set(content.projects.map((p) => p.id));
  for (const pid of project.relatedProjectIds ?? []) {
    if (pid === project.id) continue;
    if (!projectIds.has(pid)) {
      warnings.push(`El proyecto referencia el proyecto inexistente "${pid}".`);
    }
  }

  return { errors, warnings };
}
