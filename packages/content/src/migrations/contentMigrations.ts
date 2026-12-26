import {
  CONTENT_SCHEMA_VERSION,
  ensureUniqueSlug,
  type CatalogItem,
  type ProjectItem,
  type ServiceItem,
  type SiteContent,
  type SiteContentDefaults,
} from '@gmt/core';
import { GMT_CONTENT_DEFAULTS } from '../contentDefaults';
import {
  validatePublicContent,
  type PublicContentValidationReport,
} from '../validation/validatePublicContent';

export interface PublicContentMigrationResult {
  ok: boolean;
  fromVersion: number;
  toVersion: number;
  migrationsApplied: string[];
  warnings: string[];
  errors: string[];
  content?: SiteContent;
  validation?: PublicContentValidationReport;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function ensureInitialSlugsOnly<T extends { id: string; slug?: string }>(
  items: T[],
  getLabel: (item: T) => string,
  sectionLabel: string,
  warnings: string[]
): Array<T & { slug: string }> {
  const used = new Set<string>();
  return items.map((item) => {
    const existing = typeof item.slug === 'string' ? item.slug.trim() : '';
    if (existing) {
      used.add(existing);
      return { ...item, slug: existing };
    }
    const generated = ensureUniqueSlug(getLabel(item), used, item.id);
    warnings.push(
      `Migración: se generó slug inicial "${generated}" para "${getLabel(item)}" en ${sectionLabel}.`
    );
    return { ...item, slug: generated };
  });
}

/**
 * Ejecuta migraciones explícitas y versionadas (v1 → v5) sobre contenido público.
 * Nunca corrige silenciosamente precios inválidos, duplicados ni referencias rotas,
 * y somete el resultado a `validatePublicContent`.
 */
export function migratePublicSiteContent(
  rawInput: unknown,
  defaults: SiteContentDefaults = GMT_CONTENT_DEFAULTS
): PublicContentMigrationResult {
  if (!isPlainObject(rawInput)) {
    return {
      ok: false,
      fromVersion: 0,
      toVersion: CONTENT_SCHEMA_VERSION,
      migrationsApplied: [],
      warnings: [],
      errors: ['El archivo de contenido público debe ser un objeto JSON válido.'],
    };
  }

  const rawVersion = rawInput.schemaVersion ?? 1;
  if (
    typeof rawVersion !== 'number' ||
    !Number.isInteger(rawVersion) ||
    rawVersion < 1 ||
    rawVersion > CONTENT_SCHEMA_VERSION
  ) {
    return {
      ok: false,
      fromVersion: typeof rawVersion === 'number' ? rawVersion : 0,
      toVersion: CONTENT_SCHEMA_VERSION,
      migrationsApplied: [],
      warnings: [],
      errors: [
        `Versión de esquema de contenido no soportada: ${String(rawInput.schemaVersion)}. Versiones válidas: 1..${CONTENT_SCHEMA_VERSION}.`,
      ],
    };
  }

  if (!isPlainObject(rawInput.company)) {
    return {
      ok: false,
      fromVersion: rawVersion,
      toVersion: CONTENT_SCHEMA_VERSION,
      migrationsApplied: [],
      warnings: [],
      errors: ['Falta el bloque obligatorio "company" en el contenido público.'],
    };
  }

  if (!Array.isArray(rawInput.services) || !Array.isArray(rawInput.projects) || !Array.isArray(rawInput.catalog)) {
    return {
      ok: false,
      fromVersion: rawVersion,
      toVersion: CONTENT_SCHEMA_VERSION,
      migrationsApplied: [],
      warnings: [],
      errors: ['Las colecciones "services", "projects" y "catalog" deben estar presentes como arreglos.'],
    };
  }

  const migrationsApplied: string[] = [];
  const warnings: string[] = [];

  // Clon superficial seguro por nivel sin mutar la entrada original
  let working: Record<string, unknown> = {
    ...rawInput,
    company: { ...rawInput.company },
    services: [...rawInput.services],
    projects: [...rawInput.projects],
    catalog: [...rawInput.catalog],
    gallery: Array.isArray(rawInput.gallery) ? [...rawInput.gallery] : [...(defaults.gallery ?? [])],
  };

  let currentVersion = rawVersion;

  if (currentVersion < 2) {
    working.services = ensureInitialSlugsOnly(
      working.services as ServiceItem[],
      (s) => s.title ?? s.id,
      'servicios',
      warnings
    );
    working.projects = ensureInitialSlugsOnly(
      working.projects as ProjectItem[],
      (p) => p.title ?? p.id,
      'proyectos',
      warnings
    );
    working.catalog = ensureInitialSlugsOnly(
      working.catalog as CatalogItem[],
      (c) => c.name ?? c.id,
      'catálogo',
      warnings
    );
    working.schemaVersion = 2;
    currentVersion = 2;
    migrationsApplied.push('v1→v2: asignación de slugs iniciales persistentes');
  }

  if (currentVersion < 3) {
    if (!Array.isArray(working.serviceCategories)) {
      working.serviceCategories = defaults.serviceCategories ?? [];
      warnings.push('Migración v2→v3: se incorporó taxonomía base de categorías de servicios.');
    }
    working.services = (working.services as ServiceItem[]).map((srv, idx) => ({
      ...srv,
      status: srv.status ?? 'published',
      displayOrder: typeof srv.displayOrder === 'number' ? srv.displayOrder : idx + 1,
    }));
    working.schemaVersion = 3;
    currentVersion = 3;
    migrationsApplied.push('v2→v3: taxonomía y estado de publicación en servicios');
  }

  if (currentVersion < 4) {
    if (!Array.isArray(working.projectCategories)) {
      working.projectCategories = defaults.projectCategories ?? [];
      warnings.push('Migración v3→v4: se incorporó taxonomía base de categorías de proyectos.');
    }
    working.projects = (working.projects as ProjectItem[]).map((prj, idx) => ({
      ...prj,
      publicationStatus: prj.publicationStatus ?? 'published',
      displayOrder: typeof prj.displayOrder === 'number' ? prj.displayOrder : idx + 1,
      specs: Array.isArray(prj.specs) ? prj.specs : [],
    }));
    working.schemaVersion = 4;
    currentVersion = 4;
    migrationsApplied.push('v3→v4: taxonomía y estado de publicación en proyectos');
  }

  if (currentVersion < 5) {
    if (!Array.isArray(working.catalogCategories)) {
      working.catalogCategories = defaults.catalogCategories ?? [];
      warnings.push('Migración v4→v5: se incorporó taxonomía base de categorías de catálogo.');
    }
    if (!Array.isArray(working.catalogFamilies)) {
      working.catalogFamilies = defaults.catalogFamilies ?? [];
    }
    working.catalog = (working.catalog as CatalogItem[]).map((item, idx) => ({
      ...item,
      modality: item.modality ?? 'standard',
      publicationStatus: item.publicationStatus ?? 'published',
      displayOrder: typeof item.displayOrder === 'number' ? item.displayOrder : idx + 1,
      specs: Array.isArray(item.specs) ? item.specs : [],
    }));
    working.schemaVersion = 5;
    currentVersion = 5;
    migrationsApplied.push('v4→v5: modalidades comerciales y taxonomía de catálogo');
  }

  if (typeof working.updatedAt !== 'string' || !working.updatedAt.trim()) {
    working.updatedAt = defaults.updatedAt ?? new Date().toISOString();
  }

  const validation = validatePublicContent(working);
  const combinedWarnings = [...warnings, ...validation.warnings];

  if (!validation.valid) {
    return {
      ok: false,
      fromVersion: rawVersion,
      toVersion: currentVersion,
      migrationsApplied,
      warnings: combinedWarnings,
      errors: validation.errors,
      validation,
    };
  }

  return {
    ok: true,
    fromVersion: rawVersion,
    toVersion: currentVersion,
    migrationsApplied,
    warnings: combinedWarnings,
    errors: [],
    content: working as unknown as SiteContent,
    validation,
  };
}
