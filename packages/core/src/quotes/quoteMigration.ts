import type { QuoteLineItem, QuotePriceSource } from '../types/quotes';
import type {
  CatalogItem,
  ProductCurrency,
  QuoteCartItem,
  QuoteRequest,
  QuoteSelectedService,
  ServiceItem,
} from '../types/site';
import { buildCartLineKey, evaluateConfiguration } from '../ProductConfigurationEngine';
import { createInternalDocumentId } from './quoteNumbering';

function inferPriceSource(item: QuoteCartItem): QuotePriceSource {
  if (item.unitPriceMXN === null) return 'pending';
  if (item.configurationValues) return 'configured';
  return 'catalog';
}

export function buildQuoteLinesFromBuilder(params: {
  selectedServices: QuoteSelectedService[];
  cartItems: QuoteCartItem[];
  servicesCatalog: ServiceItem[];
  catalog: CatalogItem[];
  technicalSummary?: Array<{
    serviceId: string;
    serviceTitle: string;
    parameters: Array<{ label: string; value: string }>;
  }>;
  defaultCurrency?: ProductCurrency;
}): QuoteLineItem[] {
  const {
    selectedServices,
    cartItems,
    servicesCatalog,
    catalog,
    technicalSummary = [],
    defaultCurrency = 'MXN',
  } = params;
  const lines: QuoteLineItem[] = [];
  const snapshotAt = new Date().toISOString();

  for (const srv of selectedServices) {
    if (srv.isRemoved || srv.isUnpublished) continue;
    const def = servicesCatalog.find((s) => s.id === srv.serviceId);
    const summary = technicalSummary.find((t) => t.serviceId === srv.serviceId);
    const isZeroIndicative = srv.indicativeRateMXN <= 0;

    lines.push({
      id: createInternalDocumentId('line-srv'),
      lineKey: `service:${srv.serviceId}`,
      kind: 'service',
      sourceId: srv.serviceId,
      sku: def?.index ? `SRV-${def.index}` : undefined,
      title: srv.title,
      technicalDescription: def?.summary,
      quantity: 1,
      currency: 'MXN',
      unitPrice: isZeroIndicative ? null : srv.indicativeRateMXN,
      priceSource: isZeroIndicative ? 'pending' : 'service',
      technicalResponses: srv.technicalResponses ? { ...srv.technicalResponses } : undefined,
      configurationSummary: summary?.parameters,
      isTaxable: true,
      catalogSnapshotAt: snapshotAt,
    });
  }

  for (const item of cartItems) {
    if (item.isRemoved || !item.available) continue;
    const def = catalog.find((c) => c.id === item.catalogId);
    const currency: ProductCurrency = def?.currency ?? defaultCurrency;
    const lineKey =
      item.lineKey || buildCartLineKey(item.catalogId, item.variantId, item.configurationValues);
    const requiresReview = Boolean(
      item.requiresEngineeringReview ||
        (def?.configuration &&
          item.configurationValues &&
          evaluateConfiguration(def.configuration, item.configurationValues).requiresEngineeringReview)
    );

    lines.push({
      id: createInternalDocumentId('line-cat'),
      lineKey,
      kind: 'product',
      sourceId: item.catalogId,
      variantId: item.variantId,
      variantLabel: item.variantLabel,
      sku: item.sku,
      title: item.variantLabel ? `${item.name} — ${item.variantLabel}` : item.name,
      technicalDescription: def?.description,
      quantity: Math.max(1, Math.floor(Number.isFinite(item.quantity) ? item.quantity : 1)),
      currency,
      unitPrice: item.unitPriceMXN,
      priceSource: inferPriceSource(item),
      configurationValues: item.configurationValues ? { ...item.configurationValues } : undefined,
      configurationSummary: item.configurationSummary ? [...item.configurationSummary] : undefined,
      selectedAccessoryIds: item.selectedAccessoryIds ? [...item.selectedAccessoryIds] : undefined,
      requiresEngineeringReview: requiresReview,
      isTaxable: true,
      catalogSnapshotAt: snapshotAt,
    });
  }

  return lines;
}

export function consolidateQuoteLines(lines: QuoteLineItem[]): QuoteLineItem[] {
  const result: QuoteLineItem[] = [];
  const indexBySignature = new Map<string, number>();

  for (const line of lines) {
    const signature = [
      line.kind,
      line.lineKey,
      line.currency,
      line.unitPrice === null ? 'PENDING' : String(line.unitPrice),
      line.discount ? `${line.discount.mode}:${line.discount.value}` : 'NODISC',
    ].join('||');

    const existingIdx = indexBySignature.get(signature);
    if (existingIdx !== undefined) {
      const existing = result[existingIdx];
      result[existingIdx] = {
        ...existing,
        quantity: existing.quantity + Math.max(1, Math.floor(line.quantity || 1)),
      };
    } else {
      indexBySignature.set(signature, result.length);
      result.push({
        ...line,
        configurationValues: line.configurationValues ? { ...line.configurationValues } : undefined,
        configurationSummary: line.configurationSummary ? [...line.configurationSummary] : undefined,
        selectedAccessoryIds: line.selectedAccessoryIds ? [...line.selectedAccessoryIds] : undefined,
        technicalResponses: line.technicalResponses ? { ...line.technicalResponses } : undefined,
      });
    }
  }

  return result;
}

export function duplicateQuoteLine(line: QuoteLineItem): QuoteLineItem {
  const suffix = createInternalDocumentId('dup');
  return {
    ...line,
    id: createInternalDocumentId('line'),
    lineKey: `${line.lineKey}|copy:${suffix}`,
    configurationValues: line.configurationValues ? { ...line.configurationValues } : undefined,
    configurationSummary: line.configurationSummary ? [...line.configurationSummary] : undefined,
    selectedAccessoryIds: line.selectedAccessoryIds ? [...line.selectedAccessoryIds] : undefined,
    technicalResponses: line.technicalResponses ? { ...line.technicalResponses } : undefined,
  };
}

export function migrateLegacyQuoteRequestToLines(legacy: QuoteRequest): QuoteLineItem[] {
  const lines: QuoteLineItem[] = [];

  legacy.selectedServiceIds.forEach((serviceId, idx) => {
    const title = legacy.selectedServices[idx] || serviceId;
    const tech = legacy.technicalSummary?.find((t) => t.serviceId === serviceId);
    lines.push({
      id: createInternalDocumentId('mig-srv'),
      lineKey: `service:${serviceId}`,
      kind: 'service',
      sourceId: serviceId,
      title,
      quantity: 1,
      currency: 'MXN',
      unitPrice: null,
      priceSource: 'pending',
      configurationSummary: tech?.parameters,
      isTaxable: true,
    });
  });

  for (const item of legacy.cartItems) {
    lines.push({
      id: createInternalDocumentId('mig-cat'),
      lineKey: buildCartLineKey(item.catalogId, item.variantId),
      kind: 'product',
      sourceId: item.catalogId,
      variantId: item.variantId,
      sku: item.sku,
      title: item.name,
      quantity: Math.max(1, Math.floor(item.quantity || 1)),
      currency: 'MXN',
      unitPrice: item.unitPriceMXN,
      priceSource: item.unitPriceMXN === null ? 'pending' : 'catalog',
      configurationSummary: item.configurationSummary,
      requiresEngineeringReview: item.requiresEngineeringReview,
      isTaxable: true,
    });
  }

  return lines;
}
