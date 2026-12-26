import type {
  CatalogCategoryNode,
  CatalogFamilyItem,
  CatalogItem,
  ProductCommercialStatus,
  ProductModality,
  ProductVariant,
  ProjectMediaItem,
  ProjectSpecGroup,
  SiteContent,
} from './types/site';
import { validateConfigurationSchema } from './ProductConfigurationEngine';
import { isValidNonNegativePrice } from './money';
import { isBase64DataUrl } from './projectHelpers';

export type CatalogSortOption = 'order' | 'name' | 'price_asc' | 'price_desc';

export interface CatalogFilterCriteria {
  query?: string;
  categoryId?: string;
  familyId?: string;
  modality?: ProductModality | 'all';
  featuredOnly?: boolean;
  sort?: CatalogSortOption;
}

export interface EffectiveVariantView {
  id: string;
  sku: string;
  name: string;
  attributes: Record<string, string>;
  priceMXN: number | null;
  available: boolean;
  commercialStatus: ProductCommercialStatus;
  leadTimeWeeks: number;
  specGroups: ProjectSpecGroup[];
  media: ProjectMediaItem[];
  inheritedPrice: boolean;
  inheritedSpecs: boolean;
  inheritedMedia: boolean;
}

export function getProductMediaBasePath(slug: string): string {
  const safeSlug = (slug || 'producto').trim().toLowerCase() || 'producto';
  return `/media/products/${safeSlug}/`;
}

export function getPublishedCatalog(items: CatalogItem[]): CatalogItem[] {
  return items
    .filter((item) => !item.publicationStatus || item.publicationStatus === 'published')
    .sort((a, b) => {
      const diff = (a.displayOrder ?? 999) - (b.displayOrder ?? 999);
      if (diff !== 0) return diff;
      return a.name.localeCompare(b.name, 'es');
    });
}

export function getProductModality(item: CatalogItem): ProductModality {
  return item.modality ?? 'standard';
}

export function getCatalogCategoryChildren(
  categories: CatalogCategoryNode[],
  parentId: string | null
): CatalogCategoryNode[] {
  return categories
    .filter((c) => (c.parentId ?? null) === parentId)
    .sort((a, b) => a.order - b.order);
}

export function getCatalogCategoryPath(
  categoryId: string | undefined,
  categories: CatalogCategoryNode[] = []
): CatalogCategoryNode[] {
  if (!categoryId) return [];
  const path: CatalogCategoryNode[] = [];
  const visited = new Set<string>();
  let current = categories.find((c) => c.id === categoryId);
  while (current && !visited.has(current.id)) {
    visited.add(current.id);
    path.unshift(current);
    current = current.parentId ? categories.find((c) => c.id === current!.parentId) : undefined;
  }
  return path;
}

export function collectDescendantCategoryIds(
  rootId: string,
  categories: CatalogCategoryNode[]
): Set<string> {
  const result = new Set<string>([rootId]);
  let expanded = true;
  while (expanded) {
    expanded = false;
    for (const cat of categories) {
      if (cat.parentId && result.has(cat.parentId) && !result.has(cat.id)) {
        result.add(cat.id);
        expanded = true;
      }
    }
  }
  return result;
}

export function resolveCatalogCategoryName(
  item: CatalogItem,
  categories: CatalogCategoryNode[] = []
): string {
  if (item.categoryId) {
    const match = categories.find((c) => c.id === item.categoryId);
    if (match) return match.name;
  }
  return item.category || 'Sin categoría';
}

export function resolveCatalogFamilyName(
  item: CatalogItem,
  families: CatalogFamilyItem[] = []
): string | undefined {
  if (!item.familyId) return undefined;
  return families.find((f) => f.id === item.familyId)?.name;
}

export function filterAndSortCatalog(
  items: CatalogItem[],
  criteria: CatalogFilterCriteria,
  categories: CatalogCategoryNode[] = [],
  families: CatalogFamilyItem[] = []
): CatalogItem[] {
  const q = (criteria.query ?? '').trim().toLowerCase();
  const catFilter = criteria.categoryId && criteria.categoryId !== 'Todo' ? criteria.categoryId : '';
  const famFilter = criteria.familyId && criteria.familyId !== 'Todas' ? criteria.familyId : '';
  const modFilter = criteria.modality && criteria.modality !== 'all' ? criteria.modality : '';
  const sort = criteria.sort ?? 'order';

  const matchingCategoryIds = catFilter
    ? collectDescendantCategoryIds(catFilter, categories)
    : null;

  const filtered = items.filter((item) => {
    if (criteria.featuredOnly && !item.featured) return false;
    if (modFilter && getProductModality(item) !== modFilter) return false;
    if (famFilter && item.familyId !== famFilter) return false;

    if (matchingCategoryIds) {
      const catName = resolveCatalogCategoryName(item, categories);
      const matches =
        (item.categoryId && matchingCategoryIds.has(item.categoryId)) ||
        (item.subcategoryId && matchingCategoryIds.has(item.subcategoryId)) ||
        catName === catFilter ||
        item.category === catFilter;
      if (!matches) return false;
    }

    if (q) {
      const catPathNames = getCatalogCategoryPath(item.categoryId, categories).map((c) => c.name);
      const familyName = resolveCatalogFamilyName(item, families) ?? '';
      const variantSkus = (item.variants ?? []).map((v) => `${v.sku} ${v.name}`);
      const haystack = [
        item.name,
        item.technicalName ?? '',
        item.sku,
        item.description,
        item.technicalDescription ?? '',
        item.category,
        familyName,
        ...catPathNames,
        ...(item.specs ?? []),
        ...(item.applications ?? []),
        ...variantSkus,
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
      case 'name':
        return a.name.localeCompare(b.name, 'es');
      case 'price_asc': {
        const pa = a.basePriceMXN ?? Number.POSITIVE_INFINITY;
        const pb = b.basePriceMXN ?? Number.POSITIVE_INFINITY;
        return pa - pb;
      }
      case 'price_desc': {
        const pa = a.basePriceMXN ?? -1;
        const pb = b.basePriceMXN ?? -1;
        return pb - pa;
      }
      case 'order':
      default: {
        const diff = (a.displayOrder ?? 999) - (b.displayOrder ?? 999);
        if (diff !== 0) return diff;
        return a.name.localeCompare(b.name, 'es');
      }
    }
  });

  return sorted;
}

export function buildVariantCombinationKey(attributes: Record<string, string>): string {
  return Object.entries(attributes)
    .map(([k, v]) => [k.trim().toLowerCase(), String(v ?? '').trim().toLowerCase()] as const)
    .filter(([k, v]) => Boolean(k) && Boolean(v))
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join('|');
}

export function findDuplicateVariantCombinations(variants: ProductVariant[]): string[] {
  const seen = new Set<string>();
  const duplicates: string[] = [];
  for (const variant of variants) {
    const key = buildVariantCombinationKey(variant.attributes);
    if (!key) continue;
    if (seen.has(key)) {
      duplicates.push(key);
    } else {
      seen.add(key);
    }
  }
  return duplicates;
}

export function getEffectiveVariantView(
  product: CatalogItem,
  variant: ProductVariant
): EffectiveVariantView {
  const inheritedPrice = variant.priceMXN === undefined;
  const inheritedSpecs = !variant.specGroups || variant.specGroups.length === 0;
  const inheritedMedia = !variant.media || variant.media.length === 0;

  return {
    id: variant.id,
    sku: variant.sku || product.sku,
    name: variant.name,
    attributes: variant.attributes,
    priceMXN: inheritedPrice ? product.basePriceMXN : variant.priceMXN!,
    available: variant.available ?? product.available,
    commercialStatus:
      variant.commercialStatus ??
      product.commercialStatus ??
      (product.available ? 'available' : 'temporary_unavailable'),
    leadTimeWeeks: variant.leadTimeWeeks ?? product.leadTimeWeeks,
    specGroups: inheritedSpecs ? (product.specGroups ?? []) : variant.specGroups!,
    media: inheritedMedia ? (product.media ?? []) : variant.media!,
    inheritedPrice,
    inheritedSpecs,
    inheritedMedia,
  };
}

export function getRelatedCatalogItems(
  item: CatalogItem,
  allCatalog: CatalogItem[],
  ids: string[] | undefined
): CatalogItem[] {
  if (!ids || ids.length === 0) return [];
  const published = getPublishedCatalog(allCatalog);
  const idSet = new Set(ids);
  return published.filter((c) => c.id !== item.id && idSet.has(c.id));
}

export function buildCatalogMediaManifest(items: CatalogItem[]): {
  generatedAt: string;
  baseDirectory: '/media/products/';
  note: string;
  products: Array<{
    productId: string;
    productSlug: string;
    sku: string;
    name: string;
    basePath: string;
    coverImageUrl: string;
    resources: Array<{ id: string; type: string; path: string; title: string }>;
    documents: Array<{ id: string; label: string; url: string }>;
  }>;
} {
  return {
    generatedAt: new Date().toISOString(),
    baseDirectory: '/media/products/',
    note: 'Coloca los archivos indicados dentro de public/media/products/{slug}/ antes de ejecutar npm run build.',
    products: items.map((p) => ({
      productId: p.id,
      productSlug: p.slug,
      sku: p.sku,
      name: p.name,
      basePath: getProductMediaBasePath(p.slug),
      coverImageUrl: p.imageUrl,
      resources: [...(p.media ?? [])]
        .sort((a, b) => a.order - b.order)
        .map((m) => ({
          id: m.id,
          type: m.type,
          path: m.path,
          title: m.title,
        })),
      documents: (p.documentation ?? []).map((d) => ({
        id: d.id,
        label: d.label,
        url: d.url,
      })),
    })),
  };
}

export function validateCatalogProductFields(
  item: CatalogItem,
  content: Pick<SiteContent, 'catalogCategories' | 'catalogFamilies' | 'services' | 'projects' | 'catalog'>
): { errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!item.name.trim()) {
    errors.push('El nombre comercial del producto es obligatorio.');
  }
  if (!item.sku.trim()) {
    errors.push('El SKU del producto es obligatorio.');
  }
  if (isBase64DataUrl(item.imageUrl)) {
    errors.push(
      'La imagen de portada no debe usar Base64. Coloca el archivo en public/media/products/{slug}/ y usa su ruta.'
    );
  }
  if (item.basePriceMXN !== null && !isValidNonNegativePrice(item.basePriceMXN)) {
    errors.push('El precio base debe ser un número finito mayor o igual a 0 o dejarse vacío.');
  }
  if (
    item.promoPriceMXN !== undefined &&
    item.promoPriceMXN !== null &&
    !isValidNonNegativePrice(item.promoPriceMXN)
  ) {
    errors.push('El precio promocional debe ser un número finito mayor o igual a 0.');
  }

  const variants = item.variants ?? [];
  const seenVariantIds = new Set<string>();
  const seenVariantSkus = new Set<string>();
  for (const v of variants) {
    if (seenVariantIds.has(v.id)) {
      errors.push(`ID de variante duplicado ("${v.id}").`);
    }
    seenVariantIds.add(v.id);
    const vSku = v.sku.trim().toUpperCase();
    if (!vSku) {
      errors.push(`La variante "${v.name || v.id}" requiere SKU.`);
    } else if (seenVariantSkus.has(vSku)) {
      errors.push(`SKU de variante duplicado ("${vSku}").`);
    }
    seenVariantSkus.add(vSku);
    for (const m of v.media ?? []) {
      if (isBase64DataUrl(m.path) || isBase64DataUrl(m.coverImageUrl)) {
        errors.push(`Un recurso multimedia de la variante "${v.name}" contiene Base64.`);
      }
    }
  }
  const dupCombos = findDuplicateVariantCombinations(variants);
  for (const combo of dupCombos) {
    errors.push(`Combinación de atributos de variante duplicada: ${combo}.`);
  }

  for (const m of item.media ?? []) {
    if (isBase64DataUrl(m.path) || isBase64DataUrl(m.coverImageUrl)) {
      errors.push(`El recurso multimedia "${m.title || m.id}" contiene datos Base64.`);
    }
  }
  for (const d of item.documentation ?? []) {
    if (isBase64DataUrl(d.url)) {
      errors.push(`El documento "${d.label || d.id}" contiene datos Base64.`);
    }
  }

  if (item.configuration) {
    const cfgReport = validateConfigurationSchema(item.configuration, content.catalog);
    errors.push(...cfgReport.errors);
    warnings.push(...cfgReport.warnings);
  }

  const catIds = new Set((content.catalogCategories ?? []).map((c) => c.id));
  if (item.categoryId && catIds.size > 0 && !catIds.has(item.categoryId)) {
    warnings.push(`La categoría asignada (${item.categoryId}) no existe en la taxonomía del catálogo.`);
  }
  const famIds = new Set((content.catalogFamilies ?? []).map((f) => f.id));
  if (item.familyId && famIds.size > 0 && !famIds.has(item.familyId)) {
    warnings.push(`La familia asignada (${item.familyId}) no existe en el catálogo.`);
  }

  const serviceIds = new Set(content.services.map((s) => s.id));
  for (const sid of item.relatedServiceIds ?? []) {
    if (!serviceIds.has(sid)) {
      warnings.push(`El producto referencia el servicio inexistente "${sid}".`);
    }
  }
  const projectIds = new Set(content.projects.map((p) => p.id));
  for (const pid of item.relatedProjectIds ?? []) {
    if (!projectIds.has(pid)) {
      warnings.push(`El producto referencia el proyecto inexistente "${pid}".`);
    }
  }
  const catalogIds = new Set(content.catalog.map((c) => c.id));
  for (const cid of [...(item.compatibleCatalogIds ?? []), ...(item.accessoryCatalogIds ?? [])]) {
    if (cid === item.id) continue;
    if (!catalogIds.has(cid)) {
      warnings.push(`El producto referencia otro artículo inexistente ("${cid}").`);
    }
  }

  return { errors, warnings };
}
