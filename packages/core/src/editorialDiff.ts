import type { SiteContent } from './types/site';

export type EditorialDiffSectionId =
  | 'company'
  | 'serviceCategories'
  | 'services'
  | 'projectCategories'
  | 'projects'
  | 'catalogCategories'
  | 'catalogFamilies'
  | 'catalog'
  | 'gallery';

export type EditorialChangeKind = 'added' | 'modified' | 'removed';

export interface EditorialEntityChange {
  section: EditorialDiffSectionId;
  entityId: string;
  label: string;
  changeKind: EditorialChangeKind;
  changedFields: string[];
  publishedSummary?: string;
  draftSummary?: string;
}

export interface EditorialSectionDiffSummary {
  section: EditorialDiffSectionId;
  title: string;
  added: number;
  modified: number;
  removed: number;
  unchanged: number;
  changes: EditorialEntityChange[];
}

export interface EditorialDiffReport {
  hasPendingChanges: boolean;
  totalAdded: number;
  totalModified: number;
  totalRemoved: number;
  totalChanged: number;
  sections: EditorialSectionDiffSummary[];
  changes: EditorialEntityChange[];
}

const COMPANY_FIELD_LABELS: Array<[keyof SiteContent['company'], string]> = [
  ['legalName', 'Razón social'],
  ['shortName', 'Nombre corto'],
  ['tagline', 'Eslogan'],
  ['heroTitle', 'Título principal'],
  ['heroSubtitle', 'Subtítulo principal'],
  ['email', 'Correo electrónico'],
  ['phone', 'Teléfono'],
  ['whatsapp', 'WhatsApp'],
  ['city', 'Ciudad'],
  ['country', 'País'],
  ['schedule', 'Horario'],
  ['githubRepoHint', 'Referencia repositorio'],
  ['cloudflareHint', 'Referencia publicación'],
  ['seoTitle', 'Título SEO'],
  ['seoDescription', 'Descripción SEO'],
  ['adminPin', 'PIN local de presentación'],
];

function stableJson(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableJson(item)).join(',')}]`;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj)
    .filter((k) => obj[k] !== undefined)
    .sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${stableJson(obj[k])}`).join(',')}}`;
}

function listChangedObjectKeys(
  prevObj: Record<string, unknown>,
  nextObj: Record<string, unknown>,
  ignoredKeys: string[] = []
): string[] {
  const keys = new Set([...Object.keys(prevObj), ...Object.keys(nextObj)]);
  const ignored = new Set(ignoredKeys);
  const changed: string[] = [];
  for (const key of Array.from(keys).sort()) {
    if (ignored.has(key)) continue;
    if (stableJson(prevObj[key]) !== stableJson(nextObj[key])) {
      changed.push(key);
    }
  }
  return changed;
}

function compareCollectionById<T extends { id: string }>(
  section: EditorialDiffSectionId,
  title: string,
  publishedItems: T[] | undefined,
  draftItems: T[] | undefined,
  getLabel: (item: T) => string,
  getSummary?: (item: T) => string
): EditorialSectionDiffSummary {
  const pubList = publishedItems ?? [];
  const draftList = draftItems ?? [];
  const pubMap = new Map(pubList.map((item) => [item.id, item]));
  const draftMap = new Map(draftList.map((item) => [item.id, item]));

  const changes: EditorialEntityChange[] = [];
  let added = 0;
  let modified = 0;
  let removed = 0;
  let unchanged = 0;

  for (const draftItem of draftList) {
    const pubItem = pubMap.get(draftItem.id);
    if (!pubItem) {
      added += 1;
      changes.push({
        section,
        entityId: draftItem.id,
        label: getLabel(draftItem),
        changeKind: 'added',
        changedFields: ['Nuevo registro'],
        draftSummary: getSummary?.(draftItem),
      });
      continue;
    }

    const changedFields = listChangedObjectKeys(
      pubItem as unknown as Record<string, unknown>,
      draftItem as unknown as Record<string, unknown>
    );
    if (changedFields.length > 0) {
      modified += 1;
      changes.push({
        section,
        entityId: draftItem.id,
        label: getLabel(draftItem),
        changeKind: 'modified',
        changedFields,
        publishedSummary: getSummary?.(pubItem),
        draftSummary: getSummary?.(draftItem),
      });
    } else {
      unchanged += 1;
    }
  }

  for (const pubItem of pubList) {
    if (!draftMap.has(pubItem.id)) {
      removed += 1;
      changes.push({
        section,
        entityId: pubItem.id,
        label: getLabel(pubItem),
        changeKind: 'removed',
        changedFields: ['Eliminado del borrador'],
        publishedSummary: getSummary?.(pubItem),
      });
    }
  }

  return {
    section,
    title,
    added,
    modified,
    removed,
    unchanged,
    changes,
  };
}

/**
 * Compara el contenido público publicado contra el borrador editorial de Studio.
 * No muta entradas y agrupa los cambios por sección e identificador persistente.
 */
export function compareSiteContent(
  published: SiteContent,
  draft: SiteContent
): EditorialDiffReport {
  const companyChanges: EditorialEntityChange[] = [];
  const changedCompanyFields: string[] = [];

  for (const [key, label] of COMPANY_FIELD_LABELS) {
    const prevVal = published.company?.[key] ?? '';
    const nextVal = draft.company?.[key] ?? '';
    if (prevVal !== nextVal) {
      changedCompanyFields.push(label);
    }
  }

  if (changedCompanyFields.length > 0) {
    companyChanges.push({
      section: 'company',
      entityId: 'company-profile',
      label: draft.company.shortName || published.company.shortName || 'Perfil corporativo',
      changeKind: 'modified',
      changedFields: changedCompanyFields,
      publishedSummary: published.company.seoTitle || published.company.legalName,
      draftSummary: draft.company.seoTitle || draft.company.legalName,
    });
  }

  const companySection: EditorialSectionDiffSummary = {
    section: 'company',
    title: 'Empresa, portada y SEO público',
    added: 0,
    modified: companyChanges.length,
    removed: 0,
    unchanged: companyChanges.length === 0 ? 1 : 0,
    changes: companyChanges,
  };

  const sections: EditorialSectionDiffSummary[] = [
    companySection,
    compareCollectionById(
      'serviceCategories',
      'Categorías de servicios',
      published.serviceCategories,
      draft.serviceCategories,
      (item) => item.name
    ),
    compareCollectionById(
      'services',
      'Servicios de ingeniería',
      published.services,
      draft.services,
      (item) => `${item.index} · ${item.title}`,
      (item) => `${item.slug} (${item.status ?? 'published'})`
    ),
    compareCollectionById(
      'projectCategories',
      'Categorías de proyectos',
      published.projectCategories,
      draft.projectCategories,
      (item) => item.name
    ),
    compareCollectionById(
      'projects',
      'Proyectos y casos de estudio',
      published.projects,
      draft.projects,
      (item) => item.title,
      (item) => `${item.slug} (${item.publicationStatus ?? 'published'})`
    ),
    compareCollectionById(
      'catalogCategories',
      'Categorías del catálogo',
      published.catalogCategories,
      draft.catalogCategories,
      (item) => item.name
    ),
    compareCollectionById(
      'catalogFamilies',
      'Familias del catálogo',
      published.catalogFamilies,
      draft.catalogFamilies,
      (item) => item.name
    ),
    compareCollectionById(
      'catalog',
      'Productos del catálogo',
      published.catalog,
      draft.catalog,
      (item) => `${item.sku} · ${item.name}`,
      (item) => `${item.slug} (${item.publicationStatus ?? 'published'})`
    ),
    compareCollectionById(
      'gallery',
      'Galería institucional',
      published.gallery,
      draft.gallery,
      (item) => item.title
    ),
  ];

  const totalAdded = sections.reduce((sum, s) => sum + s.added, 0);
  const totalModified = sections.reduce((sum, s) => sum + s.modified, 0);
  const totalRemoved = sections.reduce((sum, s) => sum + s.removed, 0);
  const totalChanged = totalAdded + totalModified + totalRemoved;

  return {
    hasPendingChanges: totalChanged > 0,
    totalAdded,
    totalModified,
    totalRemoved,
    totalChanged,
    sections,
    changes: sections.flatMap((s) => s.changes),
  };
}
