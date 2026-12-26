import { z } from 'zod';
import { QUOTE_DOCUMENT_SCHEMA_VERSION } from '../types/quotes';

export const ADMIN_BACKUP_SCHEMA_VERSION = 1;

export const STUDIO_LOCAL_CONFIG_SCHEMA_VERSION = 1;

export const DANGEROUS_OBJECT_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function hasDangerousPrototypeKeys(value: unknown, depth = 0): boolean {
  if (depth > 25 || value === null || typeof value !== 'object') {
    return false;
  }
  if (Array.isArray(value)) {
    return value.some((item) => hasDangerousPrototypeKeys(item, depth + 1));
  }
  const obj = value as Record<string, unknown>;
  for (const key of Object.keys(obj)) {
    if (DANGEROUS_OBJECT_KEYS.has(key)) {
      return true;
    }
    if (hasDangerousPrototypeKeys(obj[key], depth + 1)) {
      return true;
    }
  }
  return false;
}

const NonEmptyTextSchema = z.string().trim().min(1);

export const StudioLocalConfigSchema = z
  .object({
    schemaVersion: z.literal(STUDIO_LOCAL_CONFIG_SCHEMA_VERSION),
    operatorLabel: z.string().optional(),
    preferredExportMode: z.enum(['bundle', 'site-content-json']).optional(),
    lastPublishedImportAt: z.string().optional(),
    lastPublishedSchemaVersion: z.number().int().optional(),
    lastBackupExportAt: z.string().optional(),
    updatedAt: z.string(),
  })
  .strict();

export const QuoteNumberingConfigSchema = z
  .object({
    prefix: NonEmptyTextSchema,
    separator: z.string().min(1).max(3),
    includeYear: z.boolean(),
    padding: z.number().int().min(1).max(10),
    nextSequence: z.number().int().min(1),
    revisionPrefix: NonEmptyTextSchema,
  })
  .strict();

export const QuoteClientContactSchema = z
  .object({
    clientName: z.string(),
    company: z.string(),
    rfc: z.string().optional(),
    email: z.string(),
    phone: z.string(),
    sector: z.string(),
    urgency: z.string(),
    projectReference: z.string().optional(),
    notes: z.string().optional(),
  })
  .passthrough();

export const QuoteCompanySnapshotSchema = z
  .object({
    legalName: z.string(),
    shortName: z.string(),
    email: z.string(),
    phone: z.string(),
    whatsapp: z.string(),
    city: z.string(),
    country: z.string(),
    schedule: z.string().optional(),
  })
  .passthrough();

export const QuoteLineItemSchema = z
  .object({
    id: NonEmptyTextSchema,
    lineKey: NonEmptyTextSchema,
    kind: z.enum(['product', 'service', 'custom', 'accessory']),
    sourceId: z.string().optional(),
    variantId: z.string().optional(),
    variantLabel: z.string().optional(),
    sku: z.string().optional(),
    title: NonEmptyTextSchema,
    technicalDescription: z.string().optional(),
    quantity: z.number().finite().positive(),
    currency: z.enum(['MXN', 'USD']),
    unitPrice: z.number().finite().nonnegative().nullable(),
    priceSource: z.enum(['catalog', 'configured', 'service', 'manual_authorized', 'pending']),
  })
  .passthrough();

export const QuoteAdditionalCostSchema = z
  .object({
    id: NonEmptyTextSchema,
    label: z.string(),
    amount: z.number().finite().nonnegative().nullable(),
    isTaxable: z.boolean().optional(),
  })
  .passthrough();

export const QuoteCommercialConditionsSchema = z
  .object({
    currency: z.enum(['MXN', 'USD']),
    taxRatePercent: z.number().finite().min(0).max(100).nullable(),
    taxLabel: z.string().optional(),
    advancePercent: z.number().finite().min(0).max(100).nullable(),
    paymentTerms: z.string().optional(),
    validityDays: z.number().finite().nonnegative().nullable(),
    validUntil: z.string().optional(),
    deliveryTime: z.string().optional(),
    warranty: z.string().optional(),
    scope: z.string().optional(),
    exclusions: z.string().optional(),
    observations: z.string().optional(),
    commercialTerms: z.string().optional(),
  })
  .passthrough();

export const QuoteCalculationResultSchema = z
  .object({
    currency: z.enum(['MXN', 'USD']),
    knownSubtotal: z.number().finite(),
    total: z.number().finite(),
    isDefinitive: z.boolean(),
  })
  .passthrough();

export const QuoteLifecycleStatusSchema = z.enum([
  'draft',
  'pending_review',
  'technical_review',
  'pending_price',
  'ready_to_issue',
  'issued',
  'accepted',
  'rejected',
  'expired',
  'cancelled',
]);

export const QuoteRevisionSnapshotSchema = z
  .object({
    revisionNumber: z.number().int().min(0),
    folio: NonEmptyTextSchema,
    kind: z.enum(['technical_request', 'preliminary_estimate', 'formal_quote']),
    status: QuoteLifecycleStatusSchema,
    createdAt: NonEmptyTextSchema,
    issuedAt: z.string().optional(),
    reason: z.string().optional(),
    companySnapshot: QuoteCompanySnapshotSchema,
    client: QuoteClientContactSchema,
    lines: z.array(QuoteLineItemSchema),
    additionalCosts: z.array(QuoteAdditionalCostSchema),
    conditions: QuoteCommercialConditionsSchema,
    totals: QuoteCalculationResultSchema,
  })
  .passthrough();

export const FormalQuoteDocumentSchema = z
  .object({
    schemaVersion: z.literal(QUOTE_DOCUMENT_SCHEMA_VERSION),
    kind: z.literal('formal_quote'),
    internalId: NonEmptyTextSchema,
    folio: NonEmptyTextSchema,
    revisionNumber: z.number().int().min(0),
    status: QuoteLifecycleStatusSchema,
    createdAt: NonEmptyTextSchema,
    updatedAt: NonEmptyTextSchema,
    issuedAt: z.string().optional(),
    validUntil: z.string().optional(),
    isFrozenSnapshot: z.boolean(),
    sourceRequestId: z.string().optional(),
    companySnapshot: QuoteCompanySnapshotSchema,
    client: QuoteClientContactSchema,
    projectReference: z.string().optional(),
    lines: z.array(QuoteLineItemSchema),
    additionalCosts: z.array(QuoteAdditionalCostSchema),
    conditions: QuoteCommercialConditionsSchema,
    totals: QuoteCalculationResultSchema,
    revisions: z.array(QuoteRevisionSnapshotSchema),
    warnings: z.array(z.string()),
    adminObservations: z.string().optional(),
  })
  .passthrough();

export const TechnicalRequestDocumentSchema = z
  .object({
    schemaVersion: z.literal(1),
    kind: z.literal('technical_request'),
    internalId: NonEmptyTextSchema,
    requestReference: NonEmptyTextSchema,
    createdAt: NonEmptyTextSchema,
    disclaimer: z.string(),
    client: QuoteClientContactSchema.partial().optional(),
    lines: z.array(QuoteLineItemSchema),
    generalRequirements: z.string().optional(),
    warnings: z.array(z.string()),
    requiresEngineeringReview: z.boolean(),
    referenceTotals: QuoteCalculationResultSchema,
  })
  .passthrough();

export const LegacyQuoteRequestSchema = z
  .object({
    id: NonEmptyTextSchema,
    createdAt: NonEmptyTextSchema,
    folio: NonEmptyTextSchema,
    clientName: z.string(),
    company: z.string(),
    email: z.string(),
    phone: z.string(),
    sector: z.string(),
    urgency: z.string(),
    selectedServiceIds: z.array(z.string()),
    selectedServices: z.array(z.string()),
    cartItems: z.array(z.record(z.string(), z.unknown())),
    notes: z.string(),
    estimatedTotalMXN: z.number().finite(),
    hasCustomPricingItems: z.boolean(),
    status: z.enum(['Nueva', 'En revisión', 'Cotizada', 'Cerrada']),
  })
  .passthrough();

export const AdminTechnicalRequestRecordSchema = z
  .object({
    id: NonEmptyTextSchema,
    reference: NonEmptyTextSchema,
    sourceKind: z.enum(['technical_request_v1', 'legacy_quote_request']),
    importedAt: NonEmptyTextSchema,
    convertedQuoteInternalId: z.string().optional(),
    technicalRequest: TechnicalRequestDocumentSchema.optional(),
    legacyRequest: LegacyQuoteRequestSchema.optional(),
  })
  .refine(
    (item) => Boolean(item.technicalRequest || item.legacyRequest),
    'Cada registro de solicitud debe incluir `technicalRequest` o `legacyRequest`.'
  );

export const QuoteRevisionHistoryRecordSchema = z
  .object({
    quoteInternalId: NonEmptyTextSchema,
    folio: NonEmptyTextSchema,
    revisions: z.array(QuoteRevisionSnapshotSchema),
    updatedAt: NonEmptyTextSchema,
  })
  .strict();

export const AdminBackupStoresSchema = z
  .object({
    editorialDraft: z.record(z.string(), z.unknown()).nullable(),
    publishedBaseline: z.record(z.string(), z.unknown()).nullable().optional(),
    studioConfig: StudioLocalConfigSchema.nullable(),
    requests: z.array(AdminTechnicalRequestRecordSchema),
    quotes: z.array(FormalQuoteDocumentSchema),
    numberingConfig: QuoteNumberingConfigSchema,
    quoteRevisions: z.array(QuoteRevisionHistoryRecordSchema),
  })
  .strict();

export const AdminBackupArchiveV1Schema = z
  .object({
    backupFormat: z.literal('gmt-studio-admin-backup'),
    schemaVersion: z.literal(ADMIN_BACKUP_SCHEMA_VERSION),
    appVersion: NonEmptyTextSchema,
    exportedAt: NonEmptyTextSchema,
    origin: z.string().optional(),
    notes: z.string().optional(),
    stores: AdminBackupStoresSchema,
  })
  .strict();
