import {
  CONTENT_SCHEMA_VERSION,
  isBase64DataUrl,
  validateConfigurationSchema,
  validateTechnicalFormSchema,
  type SiteContent,
} from '@gmt/core';
import { buildPublicMediaManifest, type PublicMediaManifestDocument } from '../mediaManifest';
import {
  PublicSiteConfigSchema,
  PublicSiteContentSchema,
} from '../schemas/publicContentSchemas';
import { validatePublicSeoMetadata } from '../seoMetadata';

export type ValidationEntityScope =
  | 'schema'
  | 'company'
  | 'taxonomies'
  | 'services'
  | 'projects'
  | 'catalog'
  | 'gallery'
  | 'media'
  | 'security';

export interface EntityValidationIssue {
  scope: ValidationEntityScope;
  entityId?: string;
  entityLabel?: string;
  path?: string;
  severity: 'error' | 'warning';
  message: string;
}

export interface PublicContentValidationReport {
  valid: boolean;
  schemaVersion: number;
  checkedAt: string;
  errors: string[];
  warnings: string[];
  issues: EntityValidationIssue[];
  byScope: Record<ValidationEntityScope, { errors: string[]; warnings: string[] }>;
}

export interface PublishableContentPackage {
  packageVersion: 1;
  schemaVersion: number;
  exportedAt: string;
  content: SiteContent;
  mediaManifest: PublicMediaManifestDocument;
  validationReport: {
    valid: true;
    checkedAt: string;
    errors: [];
    warnings: string[];
  };
}

const DISALLOWED_PRIVATE_KEYS = new Set([
  'adminQuotes',
  'adminBackups',
  'documents',
  'quoteRequests',
  'requests',
  'clients',
  'numberingConfig',
  'revisions',
  '__proto__',
  'constructor',
  'prototype',
]);

function hasDisallowedKeysDeep(
  value: unknown,
  path = ''
): string | null {
  if (!value || typeof value !== 'object') return null;
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      const hit = hasDisallowedKeysDeep(value[i], `${path}[${i}]`);
      if (hit) return hit;
    }
    return null;
  }
  const obj = value as Record<string, unknown>;
  for (const key of Object.keys(obj)) {
    if (
      key === '__proto__' ||
      key === 'constructor' ||
      key === 'prototype' ||
      (path === '' && DISALLOWED_PRIVATE_KEYS.has(key))
    ) {
      return path ? `${path}.${key}` : key;
    }
    const hit = hasDisallowedKeysDeep(obj[key], path ? `${path}.${key}` : key);
    if (hit) return hit;
  }
  return null;
}

function createEmptyScopeBuckets(): Record<
  ValidationEntityScope,
  { errors: string[]; warnings: string[] }
> {
  return {
    schema: { errors: [], warnings: [] },
    company: { errors: [], warnings: [] },
    taxonomies: { errors: [], warnings: [] },
    services: { errors: [], warnings: [] },
    projects: { errors: [], warnings: [] },
    catalog: { errors: [], warnings: [] },
    gallery: { errors: [], warnings: [] },
    media: { errors: [], warnings: [] },
    security: { errors: [], warnings: [] },
  };
}

function collectDuplicateValues<T>(
  items: T[],
  getKey: (item: T) => string | undefined
): string[] {
  const seen = new Set<string>();
  const dups = new Set<string>();
  for (const item of items) {
    const val = getKey(item)?.trim();
    if (!val) continue;
    if (seen.has(val)) dups.add(val);
    else seen.add(val);
  }
  return Array.from(dups);
}

export function validatePublicSiteConfig(rawConfig: unknown): {
  valid: boolean;
  errors: string[];
} {
  const parsed = PublicSiteConfigSchema.safeParse(rawConfig);
  if (parsed.success) return { valid: true, errors: [] };
  return {
    valid: false,
    errors: parsed.error.issues.map(
      (issue) => `site.config.json (${issue.path.join('.') || 'raíz'}): ${issue.message}`
    ),
  };
}

export function validatePublicContent(
  rawContent: unknown,
  rawSiteConfig?: unknown
): PublicContentValidationReport {
  const issues: EntityValidationIssue[] = [];
  const checkedAt = new Date().toISOString();

  const pushIssue = (issue: EntityValidationIssue) => {
    issues.push(issue);
  };

  if (rawSiteConfig !== undefined) {
    const cfgCheck = validatePublicSiteConfig(rawSiteConfig);
    for (const err of cfgCheck.errors) {
      pushIssue({ scope: 'schema', severity: 'error', message: err });
    }
  }

  const disallowedPath = hasDisallowedKeysDeep(rawContent);
  if (disallowedPath) {
    pushIssue({
      scope: 'security',
      path: disallowedPath,
      severity: 'error',
      message: `Se detectó una clave administrativa, privada o peligrosa no permitida en contenido público ("${disallowedPath}").`,
    });
  }

  const parsed = PublicSiteContentSchema.safeParse(rawContent);
  if (!parsed.success) {
    for (const zodIssue of parsed.error.issues) {
      const pathStr = zodIssue.path.join('.') || 'raíz';
      let scope: ValidationEntityScope = 'schema';
      const head = String(zodIssue.path[0] ?? '');
      if (head === 'company') scope = 'company';
      else if (head === 'services') scope = 'services';
      else if (head === 'projects') scope = 'projects';
      else if (head === 'catalog') scope = 'catalog';
      else if (head === 'gallery') scope = 'gallery';
      else if (
        head === 'serviceCategories' ||
        head === 'projectCategories' ||
        head === 'catalogCategories' ||
        head === 'catalogFamilies'
      ) {
        scope = 'taxonomies';
      }

      pushIssue({
        scope,
        path: pathStr,
        severity: 'error',
        message: `Error de esquema en "${pathStr}": ${zodIssue.message}`,
      });
    }
  }

  if (parsed.success) {
    const content = parsed.data as SiteContent;

    // 1. Empresa y SEO
    const seoCheck = validatePublicSeoMetadata(content);
    for (const err of seoCheck.errors) {
      pushIssue({ scope: 'company', entityId: 'company', entityLabel: content.company.shortName, severity: 'error', message: err });
    }
    for (const warn of seoCheck.warnings) {
      pushIssue({ scope: 'company', entityId: 'company', entityLabel: content.company.shortName, severity: 'warning', message: warn });
    }

    // 2. Taxonomías: IDs y slugs únicos
    const serviceCategories = content.serviceCategories ?? [];
    for (const dupId of collectDuplicateValues(serviceCategories, (c) => c.id)) {
      pushIssue({ scope: 'taxonomies', entityId: dupId, severity: 'error', message: `ID duplicado en categorías de servicios: "${dupId}".` });
    }
    for (const dupSlug of collectDuplicateValues(serviceCategories, (c) => c.slug)) {
      pushIssue({ scope: 'taxonomies', severity: 'error', message: `Slug duplicado en categorías de servicios: "${dupSlug}".` });
    }

    const serviceCatMap = new Map(serviceCategories.map((c) => [c.id, c]));
    const allServiceSubIds = new Set<string>();
    for (const cat of serviceCategories) {
      for (const dupSubId of collectDuplicateValues(cat.subcategories, (s) => s.id)) {
        pushIssue({ scope: 'taxonomies', entityId: cat.id, entityLabel: cat.name, severity: 'error', message: `ID duplicado en subcategorías de "${cat.name}": "${dupSubId}".` });
      }
      for (const dupSubSlug of collectDuplicateValues(cat.subcategories, (s) => s.slug)) {
        pushIssue({ scope: 'taxonomies', entityId: cat.id, entityLabel: cat.name, severity: 'error', message: `Slug duplicado en subcategorías de "${cat.name}": "${dupSubSlug}".` });
      }
      for (const sub of cat.subcategories) {
        if (allServiceSubIds.has(sub.id)) {
          pushIssue({ scope: 'taxonomies', entityId: sub.id, severity: 'error', message: `ID de subcategoría repetido entre categorías de servicios: "${sub.id}".` });
        }
        allServiceSubIds.add(sub.id);
      }
    }

    const projectCategories = content.projectCategories ?? [];
    for (const dupId of collectDuplicateValues(projectCategories, (c) => c.id)) {
      pushIssue({ scope: 'taxonomies', entityId: dupId, severity: 'error', message: `ID duplicado en categorías de proyectos: "${dupId}".` });
    }
    for (const dupSlug of collectDuplicateValues(projectCategories, (c) => c.slug)) {
      pushIssue({ scope: 'taxonomies', severity: 'error', message: `Slug duplicado en categorías de proyectos: "${dupSlug}".` });
    }
    const projectCatIds = new Set(projectCategories.map((c) => c.id));

    const catalogCategories = content.catalogCategories ?? [];
    for (const dupId of collectDuplicateValues(catalogCategories, (c) => c.id)) {
      pushIssue({ scope: 'taxonomies', entityId: dupId, severity: 'error', message: `ID duplicado en categorías del catálogo: "${dupId}".` });
    }
    for (const dupSlug of collectDuplicateValues(catalogCategories, (c) => c.slug)) {
      pushIssue({ scope: 'taxonomies', severity: 'error', message: `Slug duplicado en categorías del catálogo: "${dupSlug}".` });
    }
    const catalogCatIds = new Set(catalogCategories.map((c) => c.id));
    for (const cat of catalogCategories) {
      if (cat.parentId && !catalogCatIds.has(cat.parentId)) {
        pushIssue({
          scope: 'taxonomies',
          entityId: cat.id,
          entityLabel: cat.name,
          severity: 'error',
          message: `La categoría "${cat.name}" referencia un parentId inexistente ("${cat.parentId}").`,
        });
      }
      if (cat.parentId === cat.id) {
        pushIssue({
          scope: 'taxonomies',
          entityId: cat.id,
          entityLabel: cat.name,
          severity: 'error',
          message: `La categoría "${cat.name}" se referencia a sí misma como parentId.`,
        });
      }
    }

    const catalogFamilies = content.catalogFamilies ?? [];
    for (const dupId of collectDuplicateValues(catalogFamilies, (f) => f.id)) {
      pushIssue({ scope: 'taxonomies', entityId: dupId, severity: 'error', message: `ID duplicado en familias del catálogo: "${dupId}".` });
    }
    for (const dupSlug of collectDuplicateValues(catalogFamilies, (f) => f.slug)) {
      pushIssue({ scope: 'taxonomies', severity: 'error', message: `Slug duplicado en familias del catálogo: "${dupSlug}".` });
    }
    const catalogFamIds = new Set(catalogFamilies.map((f) => f.id));
    for (const fam of catalogFamilies) {
      if (fam.categoryId && !catalogCatIds.has(fam.categoryId)) {
        pushIssue({
          scope: 'taxonomies',
          entityId: fam.id,
          entityLabel: fam.name,
          severity: 'error',
          message: `La familia "${fam.name}" referencia una categoría inexistente ("${fam.categoryId}").`,
        });
      }
    }

    // Mapas por ID para validación cruzada
    const serviceMap = new Map(content.services.map((s) => [s.id, s]));
    const projectMap = new Map(content.projects.map((p) => [p.id, p]));
    const catalogMap = new Map(content.catalog.map((c) => [c.id, c]));

    // 3. Servicios
    for (const dupId of collectDuplicateValues(content.services, (s) => s.id)) {
      pushIssue({ scope: 'services', entityId: dupId, severity: 'error', message: `ID duplicado en servicios: "${dupId}".` });
    }
    for (const dupSlug of collectDuplicateValues(content.services, (s) => s.slug)) {
      pushIssue({ scope: 'services', severity: 'error', message: `Slug duplicado en servicios: "${dupSlug}".` });
    }
    for (const srv of content.services) {
      const isPub = !srv.status || srv.status === 'published';
      if (srv.categoryId && !serviceCatMap.has(srv.categoryId)) {
        pushIssue({
          scope: 'services',
          entityId: srv.id,
          entityLabel: srv.title,
          severity: 'error',
          message: `El servicio "${srv.title}" referencia una categoría inexistente ("${srv.categoryId}").`,
        });
      }
      if (srv.subcategoryId) {
        const ownerCat = srv.categoryId ? serviceCatMap.get(srv.categoryId) : undefined;
        const belongsToCat = ownerCat?.subcategories.some((sub) => sub.id === srv.subcategoryId);
        if (!ownerCat || !belongsToCat) {
          pushIssue({
            scope: 'services',
            entityId: srv.id,
            entityLabel: srv.title,
            severity: 'error',
            message: `El servicio "${srv.title}" referencia una subcategoría inválida o ajena a su categoría ("${srv.subcategoryId}").`,
          });
        }
      }
      for (const pid of srv.relatedProjectIds ?? []) {
        const target = projectMap.get(pid);
        if (!target) {
          pushIssue({
            scope: 'services',
            entityId: srv.id,
            entityLabel: srv.title,
            severity: 'error',
            message: `El servicio "${srv.title}" referencia el proyecto inexistente "${pid}".`,
          });
        } else if (isPub && target.publicationStatus && target.publicationStatus !== 'published') {
          pushIssue({
            scope: 'services',
            entityId: srv.id,
            entityLabel: srv.title,
            severity: 'warning',
            message: `El servicio publicado "${srv.title}" enlaza al proyecto "${target.title}" (${target.publicationStatus}).`,
          });
        }
      }
      for (const cid of srv.relatedCatalogIds ?? []) {
        const target = catalogMap.get(cid);
        if (!target) {
          pushIssue({
            scope: 'services',
            entityId: srv.id,
            entityLabel: srv.title,
            severity: 'error',
            message: `El servicio "${srv.title}" referencia el producto inexistente "${cid}".`,
          });
        } else if (isPub && target.publicationStatus && target.publicationStatus !== 'published') {
          pushIssue({
            scope: 'services',
            entityId: srv.id,
            entityLabel: srv.title,
            severity: 'warning',
            message: `El servicio publicado "${srv.title}" enlaza al producto "${target.name}" (${target.publicationStatus}).`,
          });
        }
      }
      if (srv.customFields && srv.customFields.length > 0) {
        const formReport = validateTechnicalFormSchema(srv.customFields);
        for (const err of [...formReport.errors, ...formReport.circularDependencies, ...formReport.brokenReferences]) {
          pushIssue({
            scope: 'services',
            entityId: srv.id,
            entityLabel: srv.title,
            severity: 'error',
            message: `Formulario técnico de "${srv.title}": ${err}`,
          });
        }
        for (const warn of formReport.warnings) {
          pushIssue({
            scope: 'services',
            entityId: srv.id,
            entityLabel: srv.title,
            severity: 'warning',
            message: `Formulario técnico de "${srv.title}": ${warn}`,
          });
        }
      }
    }

    // 4. Proyectos
    for (const dupId of collectDuplicateValues(content.projects, (p) => p.id)) {
      pushIssue({ scope: 'projects', entityId: dupId, severity: 'error', message: `ID duplicado en proyectos: "${dupId}".` });
    }
    for (const dupSlug of collectDuplicateValues(content.projects, (p) => p.slug)) {
      pushIssue({ scope: 'projects', severity: 'error', message: `Slug duplicado en proyectos: "${dupSlug}".` });
    }
    for (const prj of content.projects) {
      const isPub = !prj.publicationStatus || prj.publicationStatus === 'published';
      if (prj.categoryId && !projectCatIds.has(prj.categoryId)) {
        pushIssue({
          scope: 'projects',
          entityId: prj.id,
          entityLabel: prj.title,
          severity: 'error',
          message: `El proyecto "${prj.title}" referencia la categoría inexistente "${prj.categoryId}".`,
        });
      }
      for (const areaId of prj.technologyAreaIds ?? []) {
        if (!projectCatIds.has(areaId)) {
          pushIssue({
            scope: 'projects',
            entityId: prj.id,
            entityLabel: prj.title,
            severity: 'error',
            message: `El proyecto "${prj.title}" referencia el área tecnológica inexistente "${areaId}".`,
          });
        }
      }
      for (const dupSpecId of collectDuplicateValues(prj.specGroups ?? [], (g) => g.id)) {
        pushIssue({ scope: 'projects', entityId: prj.id, entityLabel: prj.title, severity: 'error', message: `ID de grupo técnico duplicado ("${dupSpecId}") en "${prj.title}".` });
      }
      for (const dupMediaId of collectDuplicateValues(prj.media ?? [], (m) => m.id)) {
        pushIssue({ scope: 'projects', entityId: prj.id, entityLabel: prj.title, severity: 'error', message: `ID multimedia duplicado ("${dupMediaId}") en "${prj.title}".` });
      }
      const prjMediaIds = new Set((prj.media ?? []).map((m) => m.id));
      for (const dupTimelineId of collectDuplicateValues(prj.timeline ?? [], (t) => t.id)) {
        pushIssue({ scope: 'projects', entityId: prj.id, entityLabel: prj.title, severity: 'error', message: `ID de etapa duplicado ("${dupTimelineId}") en "${prj.title}".` });
      }
      for (const stage of prj.timeline ?? []) {
        for (const mid of stage.mediaIds ?? []) {
          if (!prjMediaIds.has(mid)) {
            pushIssue({
              scope: 'projects',
              entityId: prj.id,
              entityLabel: prj.title,
              severity: 'error',
              message: `La etapa "${stage.title}" de "${prj.title}" referencia el recurso multimedia inexistente "${mid}".`,
            });
          }
        }
      }
      for (const sid of prj.relatedServiceIds ?? []) {
        const target = serviceMap.get(sid);
        if (!target) {
          pushIssue({
            scope: 'projects',
            entityId: prj.id,
            entityLabel: prj.title,
            severity: 'error',
            message: `El proyecto "${prj.title}" referencia el servicio inexistente "${sid}".`,
          });
        } else if (isPub && target.status && target.status !== 'published') {
          pushIssue({
            scope: 'projects',
            entityId: prj.id,
            entityLabel: prj.title,
            severity: 'warning',
            message: `El proyecto publicado "${prj.title}" enlaza al servicio "${target.title}" (${target.status}).`,
          });
        }
      }
      for (const cid of prj.relatedCatalogIds ?? []) {
        const target = catalogMap.get(cid);
        if (!target) {
          pushIssue({
            scope: 'projects',
            entityId: prj.id,
            entityLabel: prj.title,
            severity: 'error',
            message: `El proyecto "${prj.title}" referencia el producto inexistente "${cid}".`,
          });
        } else if (isPub && target.publicationStatus && target.publicationStatus !== 'published') {
          pushIssue({
            scope: 'projects',
            entityId: prj.id,
            entityLabel: prj.title,
            severity: 'warning',
            message: `El proyecto publicado "${prj.title}" enlaza al producto "${target.name}" (${target.publicationStatus}).`,
          });
        }
      }
      for (const rpid of prj.relatedProjectIds ?? []) {
        if (rpid === prj.id) {
          pushIssue({
            scope: 'projects',
            entityId: prj.id,
            entityLabel: prj.title,
            severity: 'warning',
            message: `El proyecto "${prj.title}" se referencia a sí mismo en proyectos relacionados.`,
          });
          continue;
        }
        if (!projectMap.has(rpid)) {
          pushIssue({
            scope: 'projects',
            entityId: prj.id,
            entityLabel: prj.title,
            severity: 'error',
            message: `El proyecto "${prj.title}" referencia el proyecto inexistente "${rpid}".`,
          });
        }
      }
    }

    // 5. Catálogo, variantes y motor declarativo
    for (const dupId of collectDuplicateValues(content.catalog, (c) => c.id)) {
      pushIssue({ scope: 'catalog', entityId: dupId, severity: 'error', message: `ID duplicado en catálogo: "${dupId}".` });
    }
    for (const dupSlug of collectDuplicateValues(content.catalog, (c) => c.slug)) {
      pushIssue({ scope: 'catalog', severity: 'error', message: `Slug duplicado en catálogo: "${dupSlug}".` });
    }
    for (const dupSku of collectDuplicateValues(content.catalog, (c) => c.sku)) {
      pushIssue({ scope: 'catalog', severity: 'error', message: `SKU duplicado en catálogo: "${dupSku}".` });
    }

    for (const item of content.catalog) {
      const isPub = !item.publicationStatus || item.publicationStatus === 'published';
      if (item.categoryId && !catalogCatIds.has(item.categoryId)) {
        pushIssue({
          scope: 'catalog',
          entityId: item.id,
          entityLabel: item.name,
          severity: 'error',
          message: `El producto "${item.name}" referencia una categoría inexistente ("${item.categoryId}").`,
        });
      }
      if (item.subcategoryId && !catalogCatIds.has(item.subcategoryId)) {
        pushIssue({
          scope: 'catalog',
          entityId: item.id,
          entityLabel: item.name,
          severity: 'error',
          message: `El producto "${item.name}" referencia una subcategoría inexistente ("${item.subcategoryId}").`,
        });
      }
      if (item.familyId && !catalogFamIds.has(item.familyId)) {
        pushIssue({
          scope: 'catalog',
          entityId: item.id,
          entityLabel: item.name,
          severity: 'error',
          message: `El producto "${item.name}" referencia una familia inexistente ("${item.familyId}").`,
        });
      }
      if (item.variants && item.variants.length > 0) {
        for (const dupVId of collectDuplicateValues(item.variants, (v) => v.id)) {
          pushIssue({ scope: 'catalog', entityId: item.id, entityLabel: item.name, severity: 'error', message: `ID de variante duplicado ("${dupVId}") en "${item.name}".` });
        }
        for (const dupVSku of collectDuplicateValues(item.variants, (v) => v.sku)) {
          pushIssue({ scope: 'catalog', entityId: item.id, entityLabel: item.name, severity: 'error', message: `SKU de variante duplicado ("${dupVSku}") en "${item.name}".` });
        }
      }
      if (item.modality === 'configurable' && !item.configuration) {
        pushIssue({
          scope: 'catalog',
          entityId: item.id,
          entityLabel: item.name,
          severity: 'warning',
          message: `El producto "${item.name}" está marcado como configurable pero aún no define parámetros.`,
        });
      }
      if (item.configuration) {
        const cfgReport = validateConfigurationSchema(item.configuration, content.catalog);
        for (const err of [...cfgReport.errors, ...cfgReport.circularDependencies, ...cfgReport.brokenReferences]) {
          pushIssue({
            scope: 'catalog',
            entityId: item.id,
            entityLabel: item.name,
            severity: 'error',
            message: `Configurador de "${item.name}": ${err}`,
          });
        }
        for (const warn of cfgReport.warnings) {
          pushIssue({
            scope: 'catalog',
            entityId: item.id,
            entityLabel: item.name,
            severity: 'warning',
            message: `Configurador de "${item.name}": ${warn}`,
          });
        }
      }

      for (const sid of item.relatedServiceIds ?? []) {
        if (!serviceMap.has(sid)) {
          pushIssue({
            scope: 'catalog',
            entityId: item.id,
            entityLabel: item.name,
            severity: 'error',
            message: `El producto "${item.name}" referencia el servicio inexistente "${sid}".`,
          });
        }
      }
      for (const pid of item.relatedProjectIds ?? []) {
        if (!projectMap.has(pid)) {
          pushIssue({
            scope: 'catalog',
            entityId: item.id,
            entityLabel: item.name,
            severity: 'error',
            message: `El producto "${item.name}" referencia el proyecto inexistente "${pid}".`,
          });
        }
      }
      for (const cid of [...(item.compatibleCatalogIds ?? []), ...(item.accessoryCatalogIds ?? [])]) {
        if (cid === item.id) continue;
        const target = catalogMap.get(cid);
        if (!target) {
          pushIssue({
            scope: 'catalog',
            entityId: item.id,
            entityLabel: item.name,
            severity: 'error',
            message: `El producto "${item.name}" referencia otro artículo inexistente ("${cid}").`,
          });
        } else if (isPub && target.publicationStatus && target.publicationStatus !== 'published') {
          pushIssue({
            scope: 'catalog',
            entityId: item.id,
            entityLabel: item.name,
            severity: 'warning',
            message: `El producto publicado "${item.name}" enlaza al artículo "${target.name}" (${target.publicationStatus}).`,
          });
        }
      }
    }

    // 6. Galería
    for (const dupId of collectDuplicateValues(content.gallery, (g) => g.id)) {
      pushIssue({ scope: 'gallery', entityId: dupId, severity: 'error', message: `ID duplicado en galería: "${dupId}".` });
    }

    // 7. Manifiesto multimedia y detección adicional de rutas inválidas/vacías
    const manifest = buildPublicMediaManifest(content, checkedAt);
    for (const entry of manifest.entries) {
      if (!entry.path.trim()) {
        pushIssue({
          scope: 'media',
          entityId: entry.entityId,
          entityLabel: entry.title,
          severity: 'warning',
          message: `Recurso "${entry.title}" sin ruta de archivo asignada.`,
        });
      } else if (isBase64DataUrl(entry.path) || (entry.coverImageUrl && isBase64DataUrl(entry.coverImageUrl))) {
        pushIssue({
          scope: 'media',
          entityId: entry.entityId,
          entityLabel: entry.title,
          severity: 'error',
          message: `El recurso "${entry.title}" utiliza Base64 no permitido en contenido publicable.`,
        });
      }
    }
  }

  const byScope = createEmptyScopeBuckets();
  const errors: string[] = [];
  const warnings: string[] = [];

  for (const issue of issues) {
    if (issue.severity === 'error') {
      errors.push(issue.message);
      byScope[issue.scope].errors.push(issue.message);
    } else {
      warnings.push(issue.message);
      byScope[issue.scope].warnings.push(issue.message);
    }
  }

  const schemaVersion =
    rawContent &&
    typeof rawContent === 'object' &&
    typeof (rawContent as { schemaVersion?: unknown }).schemaVersion === 'number'
      ? (rawContent as { schemaVersion: number }).schemaVersion
      : CONTENT_SCHEMA_VERSION;

  return {
    valid: errors.length === 0,
    schemaVersion,
    checkedAt,
    errors,
    warnings,
    issues,
    byScope,
  };
}

export function buildPublishableContentPackage(
  content: SiteContent,
  siteConfig?: unknown
):
  | { ok: true; package: PublishableContentPackage; report: PublicContentValidationReport }
  | { ok: false; report: PublicContentValidationReport } {
  const report = validatePublicContent(content, siteConfig);
  if (!report.valid) {
    return { ok: false, report };
  }

  const exportedAt = new Date().toISOString();
  const mediaManifest = buildPublicMediaManifest(content, exportedAt);

  return {
    ok: true,
    report,
    package: {
      packageVersion: 1,
      schemaVersion: content.schemaVersion ?? CONTENT_SCHEMA_VERSION,
      exportedAt,
      content,
      mediaManifest,
      validationReport: {
        valid: true,
        checkedAt: report.checkedAt,
        errors: [],
        warnings: report.warnings,
      },
    },
  };
}
