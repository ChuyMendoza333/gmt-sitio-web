import type { CatalogItem, ProjectItem, ServiceItem } from '../types/site';

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Normaliza un texto a formato de slug seguro para URL.
 * Uso exclusivo para generación inicial o edición explícita; nunca debe
 * ejecutarse automáticamente al modificar el título de un registro existente.
 */
export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function isValidSlug(slug: string): boolean {
  return SLUG_PATTERN.test(slug);
}

/**
 * Genera un slug único dentro de `usedSlugs` sin alterar los ya existentes.
 */
export function ensureUniqueSlug(
  preferred: string,
  usedSlugs: Set<string>,
  fallbackId: string
): string {
  const base = slugify(preferred) || slugify(fallbackId) || 'item';
  let candidate = base;
  let counter = 2;
  while (usedSlugs.has(candidate)) {
    candidate = `${base}-${counter}`;
    counter += 1;
  }
  usedSlugs.add(candidate);
  return candidate;
}

/**
 * Devuelve una lista con los slugs duplicados presentes en una colección.
 */
export function findDuplicateSlugs<T extends { slug?: string }>(items: T[]): string[] {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const item of items) {
    const slug = (item.slug ?? '').trim();
    if (!slug) continue;
    if (seen.has(slug)) {
      duplicates.add(slug);
    } else {
      seen.add(slug);
    }
  }
  return Array.from(duplicates);
}

export function validateSlugForSave<T extends { id: string; slug: string }>(
  items: T[],
  rawSlug: string,
  currentId: string
): { ok: true; slug: string } | { ok: false; error: string } {
  const normalized = slugify(rawSlug);
  if (!normalized || !isValidSlug(normalized)) {
    return {
      ok: false,
      error:
        'El slug debe contener solo letras minúsculas sin acentos, números y guiones (ej. celda-robotica-gmt).',
    };
  }
  const collision = items.find((item) => item.id !== currentId && item.slug === normalized);
  if (collision) {
    return {
      ok: false,
      error: `El slug "${normalized}" ya está en uso por otro registro. Elige una URL única.`,
    };
  }
  return { ok: true, slug: normalized };
}

export function getServiceSlug(service: ServiceItem): string {
  return service.slug || service.id;
}

export function getProjectSlug(project: ProjectItem): string {
  return project.slug || project.id;
}

export function getCatalogSlug(item: CatalogItem): string {
  return item.slug || item.id;
}

/**
 * Resuelve entidades exclusivamente por su slug persistente (los IDs internos
 * permanecen desacoplados de la estructura de URLs).
 */
export function findServiceBySlug(services: ServiceItem[], slug: string): ServiceItem | undefined {
  return services.find((s) => s.slug === slug);
}

export function findProjectBySlug(projects: ProjectItem[], slug: string): ProjectItem | undefined {
  return projects.find((p) => p.slug === slug);
}

export function findCatalogBySlug(items: CatalogItem[], slug: string): CatalogItem | undefined {
  return items.find((c) => c.slug === slug);
}
