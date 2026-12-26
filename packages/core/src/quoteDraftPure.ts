import type { StoragePort } from './persistence/contracts';
import type {
  CatalogItem,
  PersistenceResult,
  QuoteCartItem,
  QuoteDraftCartEntry,
  QuoteDraftIssue,
  QuoteDraftServiceEntry,
  QuoteDraftStorageV3,
  QuoteSelectedService,
  ServiceItem,
  ServiceTechnicalResponses,
} from './types/site';
import {
  buildCartLineKey,
  calculateCommercialEstimate,
  evaluateConfiguration,
  formatConfigurationSummary,
  serializeConfigurationValues,
} from './ProductConfigurationEngine';
import { getEffectiveVariantView } from './catalogHelpers';
import { formatMXN } from './money';

export const QUOTE_DRAFT_SCHEMA_VERSION = 3;
export const QUOTE_DRAFT_STORAGE_KEY = 'gmt_quote_draft_v3';
export const LEGACY_QUOTE_DRAFT_V2_KEY = 'gmt_quote_draft_v2';
export const LEGACY_QUOTE_DRAFT_V1_KEY = 'gmt_quote_draft_v1';

interface LegacyQuoteDraftV1 {
  selectedServices?: unknown;
  cartItems?: unknown;
  prefillNotes?: unknown;
}

export interface LoadedQuoteDraft {
  selectedServices: QuoteDraftServiceEntry[];
  cartItems: QuoteDraftCartEntry[];
  issues: QuoteDraftIssue[];
  storageError: string | null;
  migratedFromLegacy: boolean;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function isValidNullablePrice(value: unknown): value is number | null {
  return value === null || isValidNumber(value);
}

function sanitizeResponses(raw: unknown): ServiceTechnicalResponses {
  if (!isPlainObject(raw)) return {};
  const clean: ServiceTechnicalResponses = {};
  for (const [k, v] of Object.entries(raw)) {
    if (!k.trim()) continue;
    if (
      typeof v === 'string' ||
      (typeof v === 'number' && Number.isFinite(v)) ||
      typeof v === 'boolean' ||
      (Array.isArray(v) && v.every((item) => typeof item === 'string'))
    ) {
      clean[k] = Array.isArray(v) ? [...v] : v;
    } else if (isPlainObject(v) && typeof v.value === 'string' && typeof v.unit === 'string') {
      clean[k] = { value: v.value, unit: v.unit };
    }
  }
  return clean;
}

function formatPriceLabel(price: number | null | undefined): string {
  if (price === undefined) return 'sin referencia previa';
  if (price === null) return 'Bajo cotización';
  return `${formatMXN(price)} MXN`;
}

function normalizePositiveQuantity(raw: unknown): number | null {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return null;
  const rounded = Math.floor(raw);
  return rounded >= 1 ? rounded : null;
}

function migrateLegacyV1(
  raw: LegacyQuoteDraftV1,
  services: ServiceItem[],
  catalog: CatalogItem[]
): {
  selectedServices: QuoteDraftServiceEntry[];
  cartItems: QuoteDraftCartEntry[];
  issues: QuoteDraftIssue[];
} {
  const issues: QuoteDraftIssue[] = [
    {
      id: 'draft-migrated-v1',
      kind: 'draft_migrated',
      message:
        'Tu borrador anterior se migró al nuevo formato basado en identificadores estables. Verifica tu selección antes de continuar.',
    },
  ];

  const selectedServices: QuoteDraftServiceEntry[] = [];
  const seenServiceIds = new Set<string>();

  if (Array.isArray(raw.selectedServices)) {
    for (const entry of raw.selectedServices) {
      if (typeof entry !== 'string' || !entry.trim()) continue;
      const needle = entry.trim();
      const matched = services.find((s) => s.id === needle || s.title === needle);
      if (matched) {
        if (!seenServiceIds.has(matched.id)) {
          seenServiceIds.add(matched.id);
          selectedServices.push({
            serviceId: matched.id,
            priceSnapshotMXN: matched.indicativeRateMXN,
            titleSnapshot: matched.title,
            technicalResponses: {},
          });
        }
      } else {
        const fallbackId = `legacy:${needle}`;
        if (!seenServiceIds.has(fallbackId)) {
          seenServiceIds.add(fallbackId);
          selectedServices.push({
            serviceId: fallbackId,
            titleSnapshot: needle,
            technicalResponses: {},
          });
        }
      }
    }
  }

  const cartItems: QuoteDraftCartEntry[] = [];
  const seenCatalogIds = new Set<string>();

  if (Array.isArray(raw.cartItems)) {
    for (const entry of raw.cartItems) {
      if (!isPlainObject(entry)) continue;
      const catalogId = typeof entry.catalogId === 'string' ? entry.catalogId.trim() : '';
      const quantity = normalizePositiveQuantity(entry.quantity);
      if (!catalogId || quantity === null) continue;
      if (seenCatalogIds.has(catalogId)) {
        const existing = cartItems.find((c) => c.catalogId === catalogId);
        if (existing) existing.quantity += quantity;
        continue;
      }
      seenCatalogIds.add(catalogId);
      const current = catalog.find((c) => c.id === catalogId);
      cartItems.push({
        catalogId,
        quantity,
        priceSnapshotMXN: isValidNullablePrice(entry.unitPriceMXN)
          ? entry.unitPriceMXN
          : current?.basePriceMXN,
        nameSnapshot:
          typeof entry.name === 'string' && entry.name.trim()
            ? entry.name.trim()
            : current?.name,
        skuSnapshot:
          typeof entry.sku === 'string' && entry.sku.trim()
            ? entry.sku.trim()
            : current?.sku,
      });
    }
  }

  if (typeof raw.prefillNotes === 'string' && raw.prefillNotes.trim()) {
    issues.push({
      id: 'draft-pii-notes-dropped',
      kind: 'draft_migrated',
      message:
        'Por privacidad, las notas libres del borrador anterior no se conservan de forma permanente en el almacenamiento local.',
    });
  }

  return { selectedServices, cartItems, issues };
}

function parseEntries(raw: Record<string, unknown>): {
  selectedServices: QuoteDraftServiceEntry[];
  cartItems: QuoteDraftCartEntry[];
  malformedCount: number;
} {
  let malformedCount = 0;
  const selectedServices: QuoteDraftServiceEntry[] = [];
  const seenServiceIds = new Set<string>();

  if (Array.isArray(raw.selectedServices)) {
    for (const entry of raw.selectedServices) {
      if (!isPlainObject(entry) || typeof entry.serviceId !== 'string' || !entry.serviceId.trim()) {
        malformedCount += 1;
        continue;
      }
      const serviceId = entry.serviceId.trim();
      if (seenServiceIds.has(serviceId)) continue;
      seenServiceIds.add(serviceId);
      selectedServices.push({
        serviceId,
        priceSnapshotMXN: isValidNumber(entry.priceSnapshotMXN)
          ? entry.priceSnapshotMXN
          : undefined,
        titleSnapshot:
          typeof entry.titleSnapshot === 'string' ? entry.titleSnapshot : undefined,
        technicalResponses: sanitizeResponses(entry.technicalResponses),
      });
    }
  } else if (raw.selectedServices !== undefined) {
    malformedCount += 1;
  }

  const cartItems: QuoteDraftCartEntry[] = [];
  const seenLineKeys = new Set<string>();

  if (Array.isArray(raw.cartItems)) {
    for (const entry of raw.cartItems) {
      if (!isPlainObject(entry) || typeof entry.catalogId !== 'string' || !entry.catalogId.trim()) {
        malformedCount += 1;
        continue;
      }
      const quantity = normalizePositiveQuantity(entry.quantity);
      if (quantity === null) {
        malformedCount += 1;
        continue;
      }
      const catalogId = entry.catalogId.trim();
      const variantId =
        typeof entry.variantId === 'string' && entry.variantId.trim()
          ? entry.variantId.trim()
          : undefined;
      const configurationValues = entry.configurationValues
        ? sanitizeResponses(entry.configurationValues)
        : undefined;
      const lineKey =
        typeof entry.lineKey === 'string' && entry.lineKey.trim()
          ? entry.lineKey.trim()
          : buildCartLineKey(catalogId, variantId, configurationValues);
      if (seenLineKeys.has(lineKey)) {
        const existing = cartItems.find((c) => (c.lineKey ?? c.catalogId) === lineKey);
        if (existing) existing.quantity += quantity;
        continue;
      }
      seenLineKeys.add(lineKey);
      const selectedAccessoryIds = Array.isArray(entry.selectedAccessoryIds)
        ? entry.selectedAccessoryIds.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
        : undefined;
      cartItems.push({
        catalogId,
        variantId,
        lineKey,
        quantity,
        priceSnapshotMXN: isValidNullablePrice(entry.priceSnapshotMXN)
          ? entry.priceSnapshotMXN
          : undefined,
        nameSnapshot:
          typeof entry.nameSnapshot === 'string' ? entry.nameSnapshot : undefined,
        skuSnapshot:
          typeof entry.skuSnapshot === 'string' ? entry.skuSnapshot : undefined,
        variantLabelSnapshot:
          typeof entry.variantLabelSnapshot === 'string' ? entry.variantLabelSnapshot : undefined,
        configurationValues,
        selectedAccessoryIds:
          selectedAccessoryIds && selectedAccessoryIds.length > 0 ? selectedAccessoryIds : undefined,
        requiresEngineeringReview:
          typeof entry.requiresEngineeringReview === 'boolean'
            ? entry.requiresEngineeringReview
            : undefined,
      });
    }
  } else if (raw.cartItems !== undefined) {
    malformedCount += 1;
  }

  return { selectedServices, cartItems, malformedCount };
}

export function evaluateDraftIssues(
  selectedServices: QuoteDraftServiceEntry[],
  cartItems: QuoteDraftCartEntry[],
  services: ServiceItem[],
  catalog: CatalogItem[],
  options?: { referenceDate?: string | Date }
): QuoteDraftIssue[] {
  const issues: QuoteDraftIssue[] = [];

  for (const entry of selectedServices) {
    const current = services.find((s) => s.id === entry.serviceId);
    if (!current) {
      const label = entry.titleSnapshot || entry.serviceId.replace(/^legacy:/, '');
      issues.push({
        id: `srv-removed-${entry.serviceId}`,
        kind: 'service_removed',
        itemId: entry.serviceId,
        message: `El servicio "${label}" ya no se encuentra en el catálogo vigente. Puedes eliminarlo manualmente del borrador.`,
      });
      continue;
    }

    if (current.status && current.status !== 'published') {
      issues.push({
        id: `srv-unpub-${entry.serviceId}`,
        kind: 'service_unpublished',
        itemId: entry.serviceId,
        message: `El servicio "${current.title}" no se encuentra publicado actualmente.`,
      });
    }

    if (
      entry.priceSnapshotMXN !== undefined &&
      entry.priceSnapshotMXN !== current.indicativeRateMXN
    ) {
      issues.push({
        id: `srv-price-${entry.serviceId}`,
        kind: 'service_price_changed',
        itemId: entry.serviceId,
        message: `La tarifa indicativa de "${current.title}" cambió de ${formatPriceLabel(entry.priceSnapshotMXN)} a ${formatPriceLabel(current.indicativeRateMXN)}.`,
      });
    }
  }

  for (const entry of cartItems) {
    const key = entry.lineKey ?? entry.catalogId;
    const current = catalog.find((c) => c.id === entry.catalogId);
    if (!current) {
      const label = entry.nameSnapshot || entry.skuSnapshot || entry.catalogId;
      issues.push({
        id: `cat-removed-${key}`,
        kind: 'product_removed',
        itemId: entry.catalogId,
        message: `El equipo "${label}" fue retirado del catálogo vigente. Puedes eliminarlo manualmente del borrador.`,
      });
      continue;
    }

    if (current.publicationStatus && current.publicationStatus !== 'published') {
      issues.push({
        id: `cat-unpub-${key}`,
        kind: 'product_unpublished',
        itemId: entry.catalogId,
        message: `El producto "${current.name}" (${current.sku}) no se encuentra publicado actualmente.`,
      });
    }

    const matchedVariant = entry.variantId
      ? current.variants?.find((v) => v.id === entry.variantId)
      : undefined;

    if (entry.variantId && !matchedVariant) {
      issues.push({
        id: `var-removed-${key}`,
        kind: 'variant_removed',
        itemId: entry.catalogId,
        message: `La variante "${entry.variantLabelSnapshot || entry.variantId}" de "${current.name}" ya no existe en el catálogo.`,
      });
    }

    const effective = matchedVariant ? getEffectiveVariantView(current, matchedVariant) : null;
    const effectiveAvailable = effective ? effective.available : current.available;
    const effectivePrice = effective ? effective.priceMXN : current.basePriceMXN;

    if (!effectiveAvailable) {
      issues.push({
        id: `cat-unavail-${key}`,
        kind: 'product_unavailable',
        itemId: entry.catalogId,
        message: `El equipo "${current.name}"${effective ? ` — ${effective.name}` : ''} (${effective?.sku ?? current.sku}) figura actualmente como no disponible.`,
      });
    }

    if (entry.configurationValues && current.configuration) {
      for (const [paramId, savedVal] of Object.entries(entry.configurationValues)) {
        const paramDef = current.configuration.parameters.find((p) => p.id === paramId);
        if (!paramDef) {
          issues.push({
            id: `cfg-param-removed-${key}-${paramId}`,
            kind: 'configuration_option_removed',
            itemId: entry.catalogId,
            message: `Un parámetro guardado ("${paramId}") en "${current.name}" ya no existe en el configurador vigente. Conservamos tu borrador para revisión.`,
          });
          continue;
        }
        if (
          (paramDef.type === 'single_select' || paramDef.type === 'multi_select') &&
          paramDef.options
        ) {
          const validValues = new Set(paramDef.options.map((o) => o.value));
          const savedList = Array.isArray(savedVal)
            ? savedVal
            : typeof savedVal === 'string' && savedVal.trim() !== ''
              ? [savedVal]
              : [];
          for (const optVal of savedList) {
            if (!validValues.has(optVal)) {
              issues.push({
                id: `cfg-opt-removed-${key}-${paramId}-${optVal}`,
                kind: 'configuration_option_removed',
                itemId: entry.catalogId,
                message: `La opción guardada "${optVal}" del parámetro "${paramDef.name}" en "${current.name}" ya no existe en el catálogo vigente.`,
              });
            }
          }
        }
      }

      const evalRes = evaluateConfiguration(current.configuration, entry.configurationValues);
      if (!evalRes.isValid) {
        issues.push({
          id: `cfg-rules-invalid-${key}`,
          kind: 'configuration_rules_changed',
          itemId: entry.catalogId,
          message: `Las reglas actuales de "${current.name}" ya no validan la configuración guardada (${evalRes.errors.length} observación(es)). Revísala antes de continuar.`,
        });
      } else if (
        entry.requiresEngineeringReview === false &&
        evalRes.requiresEngineeringReview
      ) {
        issues.push({
          id: `cfg-rules-review-${key}`,
          kind: 'configuration_rules_changed',
          itemId: entry.catalogId,
          message: `Por actualización de reglas técnicas, la configuración guardada de "${current.name}" ahora requiere revisión de ingeniería.`,
        });
      }

      if (entry.priceSnapshotMXN !== undefined && (!entry.variantId || Boolean(matchedVariant))) {
        const estimate = calculateCommercialEstimate({
          product: current,
          variant: matchedVariant ?? null,
          schema: current.configuration,
          values: entry.configurationValues,
          quantity: entry.quantity,
          selectedAccessoryIds: entry.selectedAccessoryIds,
          catalog,
          services,
          evaluation: evalRes,
          referenceDate: options?.referenceDate,
        });
        const recalculatedUnitPrice = estimate.mode === 'priced' ? estimate.unitPrice : null;
        if (
          entry.priceSnapshotMXN !== undefined &&
          entry.priceSnapshotMXN !== recalculatedUnitPrice
        ) {
          issues.push({
            id: `cat-price-${key}`,
            kind: 'product_price_changed',
            itemId: entry.catalogId,
            message: `El precio de referencia de "${current.name}" (${effective?.sku ?? current.sku}) cambió de ${formatPriceLabel(entry.priceSnapshotMXN)} a ${formatPriceLabel(recalculatedUnitPrice)}.`,
          });
        }
      }
    } else if (
      !entry.configurationValues &&
      entry.priceSnapshotMXN !== undefined &&
      entry.priceSnapshotMXN !== effectivePrice
    ) {
      issues.push({
        id: `cat-price-${key}`,
        kind: 'product_price_changed',
        itemId: entry.catalogId,
        message: `El precio de referencia de "${current.name}" (${effective?.sku ?? current.sku}) cambió de ${formatPriceLabel(entry.priceSnapshotMXN)} a ${formatPriceLabel(effectivePrice)}.`,
      });
    }
  }

  return issues;
}

export function updateDraftCartEntryConfiguration(
  cartItems: QuoteDraftCartEntry[],
  targetLineKey: string,
  updates: {
    configurationValues: NonNullable<QuoteDraftCartEntry['configurationValues']>;
    variantId?: string;
    selectedAccessoryIds?: string[];
    priceSnapshotMXN?: number | null;
    requiresEngineeringReview?: boolean;
    quantity?: number;
  }
): QuoteDraftCartEntry[] {
  const index = cartItems.findIndex((c) => (c.lineKey ?? c.catalogId) === targetLineKey);
  if (index === -1) return [...cartItems];

  const existing = cartItems[index];
  const cleanValues = serializeConfigurationValues(updates.configurationValues);
  const nextVariantId = updates.variantId !== undefined ? updates.variantId : existing.variantId;
  const nextLineKey = buildCartLineKey(existing.catalogId, nextVariantId, cleanValues);
  const nextQty =
    updates.quantity !== undefined && Number.isFinite(updates.quantity)
      ? Math.max(1, Math.floor(updates.quantity))
      : existing.quantity;

  const updatedEntry: QuoteDraftCartEntry = {
    ...existing,
    variantId: nextVariantId,
    lineKey: nextLineKey,
    quantity: nextQty,
    configurationValues: cleanValues,
    selectedAccessoryIds: updates.selectedAccessoryIds ?? existing.selectedAccessoryIds,
    priceSnapshotMXN:
      updates.priceSnapshotMXN !== undefined ? updates.priceSnapshotMXN : existing.priceSnapshotMXN,
    requiresEngineeringReview:
      updates.requiresEngineeringReview !== undefined
        ? updates.requiresEngineeringReview
        : existing.requiresEngineeringReview,
  };

  const withoutTarget = cartItems.filter((_, i) => i !== index);
  const collisionIndex = withoutTarget.findIndex(
    (c) => (c.lineKey ?? c.catalogId) === nextLineKey
  );
  if (collisionIndex !== -1) {
    return withoutTarget.map((entry, i) =>
      i === collisionIndex ? { ...entry, quantity: entry.quantity + nextQty } : entry
    );
  }

  return [
    ...withoutTarget.slice(0, index),
    updatedEntry,
    ...withoutTarget.slice(index),
  ];
}

export function resolveSelectedServices(
  entries: QuoteDraftServiceEntry[],
  services: ServiceItem[]
): QuoteSelectedService[] {
  return entries.map((entry) => {
    const current = services.find((s) => s.id === entry.serviceId);
    if (!current) {
      return {
        serviceId: entry.serviceId,
        index: '—',
        title: entry.titleSnapshot || entry.serviceId.replace(/^legacy:/, ''),
        indicativeRateMXN: 0,
        isRemoved: true,
        isUnpublished: false,
        previousPriceMXN: entry.priceSnapshotMXN,
        priceChanged: false,
        technicalResponses: entry.technicalResponses ?? {},
      };
    }

    return {
      serviceId: current.id,
      index: current.index,
      title: current.title,
      indicativeRateMXN: current.indicativeRateMXN,
      isRemoved: false,
      isUnpublished: Boolean(current.status && current.status !== 'published'),
      previousPriceMXN: entry.priceSnapshotMXN,
      priceChanged:
        entry.priceSnapshotMXN !== undefined &&
        entry.priceSnapshotMXN !== current.indicativeRateMXN,
      technicalResponses: entry.technicalResponses ?? {},
    };
  });
}

export function resolveQuoteCart(
  entries: QuoteDraftCartEntry[],
  catalog: CatalogItem[]
): QuoteCartItem[] {
  return entries.map((entry) => {
    const current = catalog.find((c) => c.id === entry.catalogId);
    const lineKey = entry.lineKey ?? entry.catalogId;
    if (!current) {
      return {
        catalogId: entry.catalogId,
        lineKey,
        variantId: entry.variantId,
        variantLabel: entry.variantLabelSnapshot,
        sku: entry.skuSnapshot || 'NO-DISPONIBLE',
        name: entry.nameSnapshot || entry.catalogId,
        quantity: entry.quantity,
        unitPriceMXN: null,
        available: false,
        isRemoved: true,
        previousPriceMXN: entry.priceSnapshotMXN,
        priceChanged: false,
        configurationValues: entry.configurationValues,
        selectedAccessoryIds: entry.selectedAccessoryIds,
        requiresEngineeringReview: entry.requiresEngineeringReview,
      };
    }

    const matchedVariant = entry.variantId
      ? current.variants?.find((v) => v.id === entry.variantId)
      : undefined;
    const effective = matchedVariant ? getEffectiveVariantView(current, matchedVariant) : null;
    const variantMissing = Boolean(entry.variantId && !matchedVariant);
    const effectivePrice = entry.configurationValues
      ? (entry.priceSnapshotMXN ?? (effective ? effective.priceMXN : current.basePriceMXN))
      : effective
        ? effective.priceMXN
        : current.basePriceMXN;
    const configurationSummary =
      entry.configurationValues && current.configuration
        ? formatConfigurationSummary(current.configuration, entry.configurationValues, { catalog })
        : undefined;

    return {
      catalogId: current.id,
      lineKey,
      variantId: entry.variantId,
      variantLabel: effective?.name ?? entry.variantLabelSnapshot,
      sku: effective?.sku ?? current.sku,
      name: current.name,
      quantity: entry.quantity,
      unitPriceMXN: variantMissing ? null : effectivePrice,
      available: variantMissing ? false : effective ? effective.available : current.available,
      isRemoved: variantMissing,
      isUnpublished: Boolean(current.publicationStatus && current.publicationStatus !== 'published'),
      previousPriceMXN: entry.priceSnapshotMXN,
      priceChanged:
        !entry.configurationValues &&
        !variantMissing &&
        entry.priceSnapshotMXN !== undefined &&
        entry.priceSnapshotMXN !== effectivePrice,
      configurationValues: entry.configurationValues,
      configurationSummary,
      selectedAccessoryIds: entry.selectedAccessoryIds,
      requiresEngineeringReview:
        entry.requiresEngineeringReview || Boolean(current.configuration?.alwaysRequiresEngineeringReview),
      isPreliminaryEstimate:
        Boolean(entry.requiresEngineeringReview || current.configuration?.alwaysRequiresEngineeringReview) &&
        effectivePrice !== null,
    };
  });
}

export function saveQuoteDraftToStorage(
  storage: StoragePort,
  selectedServices: QuoteDraftServiceEntry[],
  cartItems: QuoteDraftCartEntry[]
): PersistenceResult {
  try {
    const payload: QuoteDraftStorageV3 = {
      schemaVersion: QUOTE_DRAFT_SCHEMA_VERSION,
      selectedServices,
      cartItems,
      updatedAt: new Date().toISOString(),
    };
    storage.setItem(QUOTE_DRAFT_STORAGE_KEY, JSON.stringify(payload));
    return { ok: true };
  } catch {
    return {
      ok: false,
      error:
        'No se pudo guardar el borrador del cotizador en este navegador (espacio lleno o almacenamiento bloqueado).',
    };
  }
}

export function clearQuoteDraftFromStorage(storage: StoragePort): PersistenceResult {
  try {
    storage.removeItem(QUOTE_DRAFT_STORAGE_KEY);
    storage.removeItem(LEGACY_QUOTE_DRAFT_V2_KEY);
    storage.removeItem(LEGACY_QUOTE_DRAFT_V1_KEY);
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: 'No se pudo limpiar el borrador almacenado en este navegador.',
    };
  }
}

export function loadQuoteDraftFromStorage(
  storage: StoragePort,
  services: ServiceItem[],
  catalog: CatalogItem[]
): LoadedQuoteDraft {
  try {
    const rawV3 = storage.getItem(QUOTE_DRAFT_STORAGE_KEY);
    if (rawV3 !== null) {
      const parsed: unknown = JSON.parse(rawV3);
      if (!isPlainObject(parsed) || parsed.schemaVersion !== QUOTE_DRAFT_SCHEMA_VERSION) {
        return {
          selectedServices: [],
          cartItems: [],
          issues: [
            {
              id: 'draft-invalid-schema',
              kind: 'draft_invalid',
              message:
                'El borrador guardado en este navegador tiene un formato incompatible y no se aplicó automáticamente.',
            },
          ],
          storageError: null,
          migratedFromLegacy: false,
        };
      }

      const { selectedServices, cartItems, malformedCount } = parseEntries(parsed);
      const issues = evaluateDraftIssues(selectedServices, cartItems, services, catalog);
      if (malformedCount > 0) {
        issues.unshift({
          id: 'draft-malformed-entries',
          kind: 'draft_invalid',
          message: `Se detectaron ${malformedCount} entrada(s) dañada(s) o con cantidad inválida en el borrador almacenado y fueron omitidas por seguridad.`,
        });
      }

      return {
        selectedServices,
        cartItems,
        issues,
        storageError: null,
        migratedFromLegacy: false,
      };
    }

    const rawV2 = storage.getItem(LEGACY_QUOTE_DRAFT_V2_KEY);
    if (rawV2 !== null) {
      const parsed: unknown = JSON.parse(rawV2);
      if (isPlainObject(parsed)) {
        const { selectedServices, cartItems, malformedCount } = parseEntries(parsed);
        const evalIssues = evaluateDraftIssues(selectedServices, cartItems, services, catalog);
        const issues: QuoteDraftIssue[] = [
          {
            id: 'draft-migrated-v2',
            kind: 'draft_migrated',
            message:
              'Tu borrador v2 se actualizó al esquema v3 compatible con parámetros técnicos por servicio.',
          },
          ...evalIssues,
        ];
        if (malformedCount > 0) {
          issues.unshift({
            id: 'draft-malformed-v2',
            kind: 'draft_invalid',
            message: `Se omitieron ${malformedCount} entrada(s) dañada(s) al migrar el borrador.`,
          });
        }
        const saveRes = saveQuoteDraftToStorage(storage, selectedServices, cartItems);
        if (saveRes.ok) {
          try {
            storage.removeItem(LEGACY_QUOTE_DRAFT_V2_KEY);
          } catch {
            // Ignorar
          }
        }
        return {
          selectedServices,
          cartItems,
          issues,
          storageError: saveRes.ok ? null : saveRes.error,
          migratedFromLegacy: true,
        };
      }
    }

    const rawV1 = storage.getItem(LEGACY_QUOTE_DRAFT_V1_KEY);
    if (rawV1 !== null) {
      const parsed: unknown = JSON.parse(rawV1);
      if (!isPlainObject(parsed)) {
        return {
          selectedServices: [],
          cartItems: [],
          issues: [
            {
              id: 'draft-legacy-invalid',
              kind: 'draft_invalid',
              message:
                'No fue posible leer el borrador anterior guardado en este navegador.',
            },
          ],
          storageError: null,
          migratedFromLegacy: false,
        };
      }

      const migrated = migrateLegacyV1(parsed as LegacyQuoteDraftV1, services, catalog);
      const evalIssues = evaluateDraftIssues(
        migrated.selectedServices,
        migrated.cartItems,
        services,
        catalog
      );

      const saveRes = saveQuoteDraftToStorage(
        storage,
        migrated.selectedServices,
        migrated.cartItems
      );
      if (saveRes.ok) {
        try {
          storage.removeItem(LEGACY_QUOTE_DRAFT_V1_KEY);
        } catch {
          // Ignorar
        }
      }

      return {
        selectedServices: migrated.selectedServices,
        cartItems: migrated.cartItems,
        issues: [...migrated.issues, ...evalIssues],
        storageError: saveRes.ok ? null : saveRes.error,
        migratedFromLegacy: true,
      };
    }

    return {
      selectedServices: [],
      cartItems: [],
      issues: [],
      storageError: null,
      migratedFromLegacy: false,
    };
  } catch {
    return {
      selectedServices: [],
      cartItems: [],
      issues: [
        {
          id: 'draft-parse-error',
          kind: 'draft_invalid',
          message:
            'No se pudo recuperar el borrador del cotizador desde el almacenamiento local del navegador.',
        },
      ],
      storageError: 'El almacenamiento local no está disponible o contiene datos corruptos.',
      migratedFromLegacy: false,
    };
  }
}
