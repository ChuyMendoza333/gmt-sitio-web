import {
  QUOTE_DOCUMENT_SCHEMA_VERSION,
  type FormalQuoteDocument,
  type QuoteImportValidationResult,
  type QuoteLineItem,
  type TechnicalRequestDocument,
} from '../types/quotes';
import type { CatalogItem, ServiceItem } from '../types/site';
import { evaluateConfiguration } from '../ProductConfigurationEngine';
import { isValidNonNegativePrice } from '../money';

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function hasForbiddenKeys(value: unknown, depth = 0): boolean {
  if (depth > 15 || value === null || typeof value !== 'object') return false;
  if (Array.isArray(value)) {
    return value.some((item) => hasForbiddenKeys(item, depth + 1));
  }
  for (const key of Object.keys(value as Record<string, unknown>)) {
    if (FORBIDDEN_KEYS.has(key)) return true;
    if (hasForbiddenKeys((value as Record<string, unknown>)[key], depth + 1)) return true;
  }
  return false;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validateLineShape(raw: unknown, idx: number, errors: string[]): raw is QuoteLineItem {
  if (!isPlainObject(raw)) {
    errors.push(`La partida #${idx + 1} no tiene un formato válido.`);
    return false;
  }
  if (typeof raw.id !== 'string' || !raw.id.trim()) {
    errors.push(`La partida #${idx + 1} carece de identificador interno.`);
  }
  if (typeof raw.title !== 'string' || !raw.title.trim()) {
    errors.push(`La partida #${idx + 1} no tiene título o descripción.`);
  }
  if (
    raw.kind !== 'product' &&
    raw.kind !== 'service' &&
    raw.kind !== 'custom' &&
    raw.kind !== 'accessory'
  ) {
    errors.push(`La partida #${idx + 1} tiene un tipo no permitido ("${String(raw.kind)}").`);
  }
  if (typeof raw.quantity !== 'number' || !Number.isFinite(raw.quantity) || raw.quantity < 1) {
    errors.push(`La partida #${idx + 1} tiene una cantidad inválida.`);
  }
  if (raw.unitPrice !== null && raw.unitPrice !== undefined && !isValidNonNegativePrice(raw.unitPrice)) {
    errors.push(`La partida #${idx + 1} tiene un precio unitario negativo o no finito.`);
  }
  if (raw.currency !== undefined && raw.currency !== 'MXN' && raw.currency !== 'USD') {
    errors.push(`La partida #${idx + 1} tiene una moneda no soportada ("${String(raw.currency)}").`);
  }
  if (raw.discount !== undefined) {
    if (
      !isPlainObject(raw.discount) ||
      (raw.discount.mode !== 'fixed' && raw.discount.mode !== 'percent') ||
      typeof raw.discount.value !== 'number' ||
      !Number.isFinite(raw.discount.value) ||
      raw.discount.value < 0
    ) {
      errors.push(`La partida #${idx + 1} contiene un descuento inválido.`);
    }
  }
  return errors.length === 0;
}

export function validateImportedQuoteJson(
  rawJson: string,
  options?: { allowFormalQuote?: boolean }
): QuoteImportValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!rawJson || !rawJson.trim()) {
    return { ok: false, errors: ['El contenido JSON está vacío.'], warnings };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, errors: ['El archivo no contiene JSON válido.'], warnings };
  }

  if (hasForbiddenKeys(parsed)) {
    return {
      ok: false,
      errors: ['El archivo JSON contiene claves de prototipo no permitidas y fue rechazado.'],
      warnings,
    };
  }

  if (!isPlainObject(parsed)) {
    return { ok: false, errors: ['El documento importado debe ser un objeto JSON.'], warnings };
  }

  const kind = parsed.kind;
  if (kind !== 'technical_request' && kind !== 'formal_quote') {
    return {
      ok: false,
      errors: [
        `Tipo de documento no reconocido ("${String(kind)}"). Se esperaba "technical_request" o "formal_quote".`,
      ],
      warnings,
    };
  }

  if (kind === 'formal_quote' && options?.allowFormalQuote === false) {
    return {
      ok: false,
      errors: ['No se permite importar o generar una cotización formal desde el cotizador público.'],
      warnings,
    };
  }

  if (parsed.schemaVersion !== QUOTE_DOCUMENT_SCHEMA_VERSION) {
    warnings.push(
      `Versión de esquema distinta a v${QUOTE_DOCUMENT_SCHEMA_VERSION} (recibida: ${String(parsed.schemaVersion ?? 'desconocida')}).`
    );
  }

  if (typeof parsed.internalId !== 'string' || !parsed.internalId.trim()) {
    errors.push('El documento carece de un identificador interno (internalId).');
  }

  if (!Array.isArray(parsed.lines)) {
    errors.push('El documento debe incluir una lista de partidas (lines).');
  } else {
    parsed.lines.forEach((line, idx) => {
      validateLineShape(line, idx, errors);
    });
  }

  if (kind === 'formal_quote') {
    if (typeof parsed.folio !== 'string' || !parsed.folio.trim()) {
      errors.push('La cotización formal debe incluir un folio.');
    }
    if (!isPlainObject(parsed.client) || !isPlainObject(parsed.companySnapshot)) {
      errors.push('La cotización formal debe incluir datos de cliente y de empresa.');
    }
    if (!isPlainObject(parsed.conditions)) {
      errors.push('La cotización formal debe incluir el bloque de condiciones comerciales.');
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors, warnings };
  }

  return {
    ok: true,
    errors: [],
    warnings,
    document: parsed as unknown as TechnicalRequestDocument | FormalQuoteDocument,
  };
}

export function detectQuoteCatalogIncompatibilities(
  lines: QuoteLineItem[],
  catalog: CatalogItem[],
  services: ServiceItem[]
): string[] {
  const warnings: string[] = [];

  for (const line of lines) {
    if (line.kind === 'service' && line.sourceId) {
      const srv = services.find((s) => s.id === line.sourceId);
      if (!srv) {
        warnings.push(`El servicio "${line.title}" (${line.sourceId}) ya no existe en el catálogo actual.`);
      } else if (srv.status && srv.status !== 'published') {
        warnings.push(`El servicio "${line.title}" no está publicado actualmente.`);
      }
      continue;
    }

    if (line.kind === 'product' && line.sourceId) {
      const prod = catalog.find((c) => c.id === line.sourceId);
      if (!prod) {
        warnings.push(`El producto "${line.title}" (${line.sourceId}) ya no existe en el catálogo actual.`);
        continue;
      }
      if (prod.publicationStatus && prod.publicationStatus !== 'published') {
        warnings.push(`El producto "${prod.name}" no está publicado actualmente.`);
      }
      if (line.variantId) {
        const variant = prod.variants?.find((v) => v.id === line.variantId);
        if (!variant) {
          warnings.push(`La variante "${line.variantLabel || line.variantId}" de "${prod.name}" ya no existe.`);
        }
      }
      if (line.configurationValues && prod.configuration) {
        const evalRes = evaluateConfiguration(prod.configuration, line.configurationValues);
        if (!evalRes.isValid) {
          warnings.push(
            `La configuración de "${prod.name}" presenta ${evalRes.errors.length} observación(es) bajo las reglas actuales.`
          );
        }
      }
      if (
        line.unitPrice !== null &&
        prod.basePriceMXN !== null &&
        !line.variantId &&
        !line.configurationValues &&
        line.priceSource === 'catalog' &&
        line.unitPrice !== prod.basePriceMXN
      ) {
        warnings.push(
          `El precio de catálogo de "${prod.name}" cambió respecto al valor guardado en esta partida.`
        );
      }
    }
  }

  return warnings;
}

export function validateFormalQuoteReadiness(doc: FormalQuoteDocument): {
  canIssue: boolean;
  errors: string[];
  warnings: string[];
} {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!doc.folio.trim()) errors.push('Asigna un folio comercial antes de emitir.');
  if (!doc.client.clientName.trim()) errors.push('Indica el nombre del contacto del cliente.');
  if (!doc.client.company.trim()) errors.push('Indica la empresa o razón social del cliente.');
  if (doc.lines.length === 0) errors.push('Agrega al menos una partida antes de emitir.');
  if (doc.totals.hasPendingPrices) {
    errors.push('Existen partidas o costos adicionales con precio pendiente de autorizar.');
  }
  if (doc.totals.hasCurrencyMismatch) {
    errors.push('Existen partidas con monedas distintas a la moneda del documento.');
  }
  if (doc.totals.invalidValueReasons.length > 0) {
    errors.push(...doc.totals.invalidValueReasons);
  }
  if (doc.conditions.taxRatePercent === null) {
    warnings.push('No se ha configurado tasa de impuesto; se emitirá sin impuesto calculado.');
  }
  if (!doc.validUntil && doc.conditions.validityDays === null) {
    warnings.push('No se ha definido vigencia de la cotización.');
  }
  if (doc.totals.requiresEngineeringReview) {
    warnings.push('Al menos una partida tenía marca de revisión de ingeniería.');
  }

  return { canIssue: errors.length === 0, errors, warnings };
}
