import type {
  CatalogCategoryNode,
  CatalogFamilyItem,
  CatalogItem,
  CompanyInfo,
  ContentValidationResult,
  GalleryItem,
  ProjectCategoryItem,
  ProjectItem,
  ServiceCategoryItem,
  ServiceItem,
  SiteContent,
} from './types/site';
import { ensureUniqueSlug, findDuplicateSlugs, isValidSlug } from './utils/slug';
import { validateCatalogProductFields } from './catalogHelpers';
import { validateProjectFields } from './projectHelpers';

export const CONTENT_SCHEMA_VERSION = 5;

export interface NormalizedContentResult {
  content: SiteContent;
  warnings: string[];
}

export interface SiteContentDefaults {
  company?: CompanyInfo;
  serviceCategories?: ServiceCategoryItem[];
  services?: ServiceItem[];
  projectCategories?: ProjectCategoryItem[];
  projects?: ProjectItem[];
  catalogCategories?: CatalogCategoryNode[];
  catalogFamilies?: CatalogFamilyItem[];
  catalog?: CatalogItem[];
  gallery?: GalleryItem[];
  updatedAt?: string;
}

const EMPTY_COMPANY: CompanyInfo = {
  legalName: '',
  shortName: '',
  tagline: '',
  heroTitle: '',
  heroSubtitle: '',
  email: '',
  phone: '',
  whatsapp: '',
  city: '',
  country: '',
  schedule: '',
  githubRepoHint: '',
  cloudflareHint: '',
  seoTitle: '',
  seoDescription: '',
  adminPin: '',
};

export function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function createQuoteFolio(): string {
  const year = new Date().getFullYear();
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `GMT-${year}-${suffix}`;
}

export function getPublishedServices(services: ServiceItem[]): ServiceItem[] {
  return services
    .filter((s) => !s.status || s.status === 'published')
    .sort((a, b) => (a.displayOrder ?? 999) - (b.displayOrder ?? 999));
}

function normalizeCollectionSlugs<T extends { id: string; slug?: string }>(
  items: T[],
  getLabel: (item: T) => string,
  collectionName: string
): { items: Array<T & { slug: string }>; warnings: string[] } {
  const warnings: string[] = [];
  const duplicates = findDuplicateSlugs(items);
  if (duplicates.length > 0) {
    warnings.push(
      `Se detectaron slugs duplicados en ${collectionName} (${duplicates.join(', ')}). Revisa las URLs desde Studio.`
    );
  }

  const usedSlugs = new Set<string>();
  const normalized = items.map((item) => {
    const existingSlug = (item.slug ?? '').trim();
    if (existingSlug && !usedSlugs.has(existingSlug)) {
      usedSlugs.add(existingSlug);
      return { ...item, slug: existingSlug };
    }
    const generated = ensureUniqueSlug(existingSlug || getLabel(item), usedSlugs, item.id);
    if (!existingSlug) {
      warnings.push(
        `Se generó el slug inicial "${generated}" para "${getLabel(item)}" en ${collectionName}.`
      );
    }
    return { ...item, slug: generated };
  });

  return { items: normalized, warnings };
}

function normalizeServiceCategories(
  rawCategories: unknown,
  defaultCategories: ServiceCategoryItem[]
): { categories: ServiceCategoryItem[]; warnings: string[] } {
  const warnings: string[] = [];
  const source =
    Array.isArray(rawCategories) && rawCategories.length > 0
      ? (rawCategories as ServiceCategoryItem[])
      : defaultCategories;

  const usedCatSlugs = new Set<string>();
  const categories = source
    .map((cat, idx) => {
      const catSlug = ensureUniqueSlug(cat.slug || cat.name, usedCatSlugs, cat.id || `cat-srv-${idx + 1}`);
      const usedSubSlugs = new Set<string>();
      const subcategories = Array.isArray(cat.subcategories)
        ? cat.subcategories
            .map((sub, sIdx) => ({
              ...sub,
              id: sub.id || createId('sub'),
              name: (sub.name || '').trim() || `Subcategoría ${sIdx + 1}`,
              slug: ensureUniqueSlug(sub.slug || sub.name, usedSubSlugs, sub.id || `sub-${sIdx + 1}`),
              order: typeof sub.order === 'number' ? sub.order : sIdx + 1,
            }))
            .sort((a, b) => a.order - b.order)
        : [];

      return {
        ...cat,
        id: cat.id || createId('cat-srv'),
        name: (cat.name || '').trim() || `Categoría ${idx + 1}`,
        slug: catSlug,
        order: typeof cat.order === 'number' ? cat.order : idx + 1,
        subcategories,
      };
    })
    .sort((a, b) => a.order - b.order);

  if (!Array.isArray(rawCategories) && defaultCategories.length > 0) {
    warnings.push('Se cargó la taxonomía inicial de categorías de servicios.');
  }

  return { categories, warnings };
}

function normalizeProjectCategories(
  rawCategories: unknown,
  defaultCategories: ProjectCategoryItem[]
): { categories: ProjectCategoryItem[]; warnings: string[] } {
  const warnings: string[] = [];
  const source =
    Array.isArray(rawCategories) && rawCategories.length > 0
      ? (rawCategories as ProjectCategoryItem[])
      : defaultCategories;

  const usedSlugs = new Set<string>();
  const categories = source
    .map((cat, idx) => ({
      ...cat,
      id: cat.id || createId('cat-prj'),
      name: (cat.name || '').trim() || `Categoría ${idx + 1}`,
      slug: ensureUniqueSlug(cat.slug || cat.name, usedSlugs, cat.id || `cat-prj-${idx + 1}`),
      order: typeof cat.order === 'number' ? cat.order : idx + 1,
    }))
    .sort((a, b) => a.order - b.order);

  if (!Array.isArray(rawCategories) && defaultCategories.length > 0) {
    warnings.push('Se cargó la taxonomía inicial de categorías de proyectos.');
  }

  return { categories, warnings };
}

function normalizeCatalogCategories(
  rawCategories: unknown,
  defaultCategories: CatalogCategoryNode[]
): { categories: CatalogCategoryNode[]; warnings: string[] } {
  const warnings: string[] = [];
  const source =
    Array.isArray(rawCategories) && rawCategories.length > 0
      ? (rawCategories as CatalogCategoryNode[])
      : defaultCategories;

  const usedSlugs = new Set<string>();
  const categories = source
    .map((cat, idx) => ({
      ...cat,
      id: cat.id || createId('cat-prod'),
      name: (cat.name || '').trim() || `Categoría ${idx + 1}`,
      slug: ensureUniqueSlug(cat.slug || cat.name, usedSlugs, cat.id || `cat-prod-${idx + 1}`),
      parentId: cat.parentId ?? null,
      order: typeof cat.order === 'number' ? cat.order : idx + 1,
    }))
    .sort((a, b) => a.order - b.order);

  if (!Array.isArray(rawCategories) && defaultCategories.length > 0) {
    warnings.push('Se cargó la taxonomía inicial de categorías del catálogo.');
  }

  return { categories, warnings };
}

function normalizeCatalogFamilies(
  rawFamilies: unknown,
  defaultFamilies: CatalogFamilyItem[]
): CatalogFamilyItem[] {
  if (!Array.isArray(rawFamilies)) return defaultFamilies;
  const usedSlugs = new Set<string>();
  return (rawFamilies as CatalogFamilyItem[])
    .map((fam, idx) => ({
      ...fam,
      id: fam.id || createId('fam-prod'),
      name: (fam.name || '').trim() || `Familia ${idx + 1}`,
      slug: ensureUniqueSlug(fam.slug || fam.name, usedSlugs, fam.id || `fam-prod-${idx + 1}`),
      order: typeof fam.order === 'number' ? fam.order : idx + 1,
    }))
    .sort((a, b) => a.order - b.order);
}

/**
 * Normaliza el contenido asegurando esquema v5, taxonomías y slugs únicos
 * de forma pura (sin acoplarse a datos estáticos concretos).
 */
export function normalizeSiteContent(
  raw: Partial<SiteContent>,
  defaults?: SiteContentDefaults
): NormalizedContentResult {
  const warnings: string[] = [];

  const categoriesRes = normalizeServiceCategories(
    raw.serviceCategories,
    defaults?.serviceCategories ?? []
  );
  const projectCategoriesRes = normalizeProjectCategories(
    raw.projectCategories,
    defaults?.projectCategories ?? []
  );
  const catalogCategoriesRes = normalizeCatalogCategories(
    raw.catalogCategories,
    defaults?.catalogCategories ?? []
  );
  const catalogFamilies = normalizeCatalogFamilies(
    raw.catalogFamilies,
    defaults?.catalogFamilies ?? []
  );

  const servicesRaw = Array.isArray(raw.services)
    ? (raw.services as ServiceItem[])
    : (defaults?.services ?? []);
  const projectsRaw = Array.isArray(raw.projects)
    ? (raw.projects as ProjectItem[])
    : (defaults?.projects ?? []);
  const catalogRaw = Array.isArray(raw.catalog)
    ? (raw.catalog as CatalogItem[])
    : (defaults?.catalog ?? []);

  const servicesRes = normalizeCollectionSlugs(servicesRaw, (s) => s.title, 'servicios');
  const projectsRes = normalizeCollectionSlugs(projectsRaw, (p) => p.title, 'proyectos');
  const catalogRes = normalizeCollectionSlugs(catalogRaw, (c) => c.name, 'catálogo');

  const normalizedServices = servicesRes.items.map((srv, idx) => ({
    ...srv,
    status: srv.status ?? 'published',
    displayOrder: typeof srv.displayOrder === 'number' ? srv.displayOrder : idx + 1,
  }));

  const normalizedProjects = projectsRes.items.map((prj, idx) => ({
    ...prj,
    publicationStatus: prj.publicationStatus ?? 'published',
    displayOrder: typeof prj.displayOrder === 'number' ? prj.displayOrder : idx + 1,
    specs: Array.isArray(prj.specs) ? prj.specs : [],
  }));

  const normalizedCatalog = catalogRes.items.map((item, idx) => ({
    ...item,
    modality: item.modality ?? 'standard',
    publicationStatus: item.publicationStatus ?? 'published',
    displayOrder: typeof item.displayOrder === 'number' ? item.displayOrder : idx + 1,
    specs: Array.isArray(item.specs) ? item.specs : [],
  }));

  warnings.push(
    ...categoriesRes.warnings,
    ...projectCategoriesRes.warnings,
    ...catalogCategoriesRes.warnings,
    ...servicesRes.warnings,
    ...projectsRes.warnings,
    ...catalogRes.warnings
  );

  const baseCompany = defaults?.company ?? EMPTY_COMPANY;
  const content: SiteContent = {
    schemaVersion: CONTENT_SCHEMA_VERSION,
    company: { ...baseCompany, ...(raw.company || {}) },
    serviceCategories: categoriesRes.categories,
    services: normalizedServices,
    projectCategories: projectCategoriesRes.categories,
    projects: normalizedProjects,
    catalogCategories: catalogCategoriesRes.categories,
    catalogFamilies,
    catalog: normalizedCatalog,
    gallery: Array.isArray(raw.gallery) ? raw.gallery : (defaults?.gallery ?? []),
    updatedAt:
      typeof raw.updatedAt === 'string'
        ? raw.updatedAt
        : (defaults?.updatedAt ?? new Date().toISOString()),
  };

  return { content, warnings };
}

export function validateSiteContentForExport(content: SiteContent): ContentValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const categories = content.serviceCategories ?? [];
  const catIds = new Set(categories.map((c) => c.id));
  const projectIds = new Set(content.projects.map((p) => p.id));
  const catalogIds = new Set(content.catalog.map((c) => c.id));

  for (const dup of findDuplicateSlugs(categories)) {
    errors.push(`Slug duplicado en categorías de servicios: "${dup}".`);
  }
  for (const dup of findDuplicateSlugs(content.services)) {
    errors.push(`Slug duplicado en servicios: "${dup}".`);
  }
  for (const dup of findDuplicateSlugs(content.projects)) {
    errors.push(`Slug duplicado en proyectos: "${dup}".`);
  }
  for (const dup of findDuplicateSlugs(content.catalog)) {
    errors.push(`Slug duplicado en catálogo: "${dup}".`);
  }

  for (const srv of content.services) {
    if (!srv.title.trim()) errors.push(`El servicio (${srv.id}) no tiene título.`);
    if (!isValidSlug(srv.slug)) {
      errors.push(`Slug inválido en servicio "${srv.title || srv.id}": "${srv.slug}".`);
    }
    if (srv.categoryId && !catIds.has(srv.categoryId)) {
      warnings.push(`El servicio "${srv.title}" referencia una categoría inexistente (${srv.categoryId}).`);
    }
    if (Array.isArray(srv.relatedProjectIds)) {
      for (const pid of srv.relatedProjectIds) {
        if (!projectIds.has(pid)) {
          warnings.push(`El servicio "${srv.title}" referencia el proyecto inexistente "${pid}".`);
        }
      }
    }
    if (Array.isArray(srv.relatedCatalogIds)) {
      for (const cid of srv.relatedCatalogIds) {
        if (!catalogIds.has(cid)) {
          warnings.push(`El servicio "${srv.title}" referencia el producto inexistente "${cid}".`);
        }
      }
    }
    if (Array.isArray(srv.customFields)) {
      const seenFieldIds = new Set<string>();
      for (const field of srv.customFields) {
        if (!field.id.trim() || !field.label.trim()) {
          errors.push(`Un campo personalizado en "${srv.title}" no tiene ID o etiqueta.`);
          continue;
        }
        if (seenFieldIds.has(field.id)) {
          errors.push(`ID de campo técnico duplicado ("${field.id}") en "${srv.title}".`);
        }
        seenFieldIds.add(field.id);
        if (
          (field.type === 'select' || field.type === 'multiselect') &&
          (!field.options || field.options.length === 0)
        ) {
          warnings.push(`El campo "${field.label}" (${srv.title}) es de selección pero no tiene opciones.`);
        }
      }
    }
  }

  const projectCategories = content.projectCategories ?? [];
  for (const dup of findDuplicateSlugs(projectCategories)) {
    errors.push(`Slug duplicado en categorías de proyectos: "${dup}".`);
  }

  for (const prj of content.projects) {
    if (!isValidSlug(prj.slug)) {
      errors.push(`Slug inválido en proyecto "${prj.title || prj.id}": "${prj.slug}".`);
    }
    const prjCheck = validateProjectFields(prj, content);
    for (const err of prjCheck.errors) {
      errors.push(`Proyecto "${prj.title || prj.id}": ${err}`);
    }
    for (const warn of prjCheck.warnings) {
      warnings.push(`Proyecto "${prj.title || prj.id}": ${warn}`);
    }
  }

  const catalogCategories = content.catalogCategories ?? [];
  for (const dup of findDuplicateSlugs(catalogCategories)) {
    errors.push(`Slug duplicado en categorías del catálogo: "${dup}".`);
  }
  const catalogFamilies = content.catalogFamilies ?? [];
  for (const dup of findDuplicateSlugs(catalogFamilies)) {
    errors.push(`Slug duplicado en familias del catálogo: "${dup}".`);
  }

  for (const item of content.catalog) {
    if (!isValidSlug(item.slug)) {
      errors.push(`Slug inválido en equipo "${item.name || item.id}": "${item.slug}".`);
    }
    const itemCheck = validateCatalogProductFields(item, content);
    for (const err of itemCheck.errors) {
      errors.push(`Producto "${item.name || item.id}": ${err}`);
    }
    for (const warn of itemCheck.warnings) {
      warnings.push(`Producto "${item.name || item.id}": ${warn}`);
    }
  }

  return { errors, warnings };
}
