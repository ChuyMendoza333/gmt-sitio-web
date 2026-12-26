import type {
  ProductConfigurationValues,
  ProductCurrency,
  QuoteSourceProjectRef,
  ServiceTechnicalResponses,
} from './site';

export const QUOTE_DOCUMENT_SCHEMA_VERSION = 1;

/**
 * Separación estricta de documentos comerciales (V0.5):
 * - technical_request: generada por el visitante (NO constituye cotización formal).
 * - preliminary_estimate: referencia económica sujeta a revisión técnica y comercial.
 * - formal_quote: emitida exclusivamente desde el entorno administrativo local de GMT.
 */
export type QuoteDocumentKind =
  | 'technical_request'
  | 'preliminary_estimate'
  | 'formal_quote';

/**
 * Estados explícitos del ciclo administrativo local (nunca se simulan confirmaciones externas).
 */
export type QuoteLifecycleStatus =
  | 'draft'
  | 'pending_review'
  | 'technical_review'
  | 'pending_price'
  | 'ready_to_issue'
  | 'issued'
  | 'accepted'
  | 'rejected'
  | 'expired'
  | 'cancelled';

export const QUOTE_LIFECYCLE_LABELS: Record<QuoteLifecycleStatus, string> = {
  draft: 'Borrador',
  pending_review: 'Pendiente de revisión',
  technical_review: 'En revisión técnica',
  pending_price: 'Pendiente de precio',
  ready_to_issue: 'Lista para emitir',
  issued: 'Emitida',
  accepted: 'Aceptada',
  rejected: 'Rechazada',
  expired: 'Vencida',
  cancelled: 'Cancelada',
};

export const QUOTE_LIFECYCLE_ORDER: QuoteLifecycleStatus[] = [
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
];

export type QuoteLineKind =
  | 'product'
  | 'service'
  | 'custom'
  | 'accessory'
  | 'additional_cost';

export type QuotePriceSource =
  | 'catalog'
  | 'configured'
  | 'service'
  | 'manual_authorized'
  | 'pending';

export type QuoteDiscountMode = 'fixed' | 'percent';

export interface QuoteDiscountSpec {
  mode: QuoteDiscountMode;
  value: number;
  label?: string;
}

export interface QuoteLineItem {
  /** Identificador interno único de la partida dentro del documento. */
  id: string;
  /** Clave estable para distinguir variantes/configuraciones distintas del mismo producto. */
  lineKey: string;
  kind: Exclude<QuoteLineKind, 'additional_cost'>;
  /** ID persistente de origen (catalogId o serviceId) si aplica. */
  sourceId?: string;
  variantId?: string;
  variantLabel?: string;
  sku?: string;
  title: string;
  technicalDescription?: string;
  quantity: number;
  currency: ProductCurrency;
  /**
   * Precio unitario en unidad mayor (ej. MXN/USD):
   * - `null` = pendiente de determinar (NUNCA se interpreta como 0).
   * - `0` = precio cero explícitamente autorizado.
   */
  unitPrice: number | null;
  priceSource: QuotePriceSource;
  discount?: QuoteDiscountSpec;
  configurationValues?: ProductConfigurationValues;
  configurationSummary?: Array<{ label: string; value: string }>;
  technicalResponses?: ServiceTechnicalResponses;
  selectedAccessoryIds?: string[];
  requiresEngineeringReview?: boolean;
  engineeringNotes?: string;
  isTaxable?: boolean;
  /** Instantánea informativa de catálogo para detectar cambios posteriores. */
  catalogSnapshotAt?: string;
}

export interface QuoteAdditionalCost {
  id: string;
  label: string;
  /** `null` = pendiente de definir; `0` = sin cargo explícito. */
  amount: number | null;
  isTaxable?: boolean;
}

export interface QuoteClientContact {
  clientName: string;
  company: string;
  rfc?: string;
  email: string;
  phone: string;
  sector: string;
  urgency: string;
  projectReference?: string;
  notes?: string;
}

export interface QuoteCompanySnapshot {
  legalName: string;
  shortName: string;
  email: string;
  phone: string;
  whatsapp: string;
  city: string;
  country: string;
  schedule?: string;
}

/**
 * Condiciones comerciales de una cotización formal.
 * Ningún valor porcentual o plazo se impone como política autorizada por defecto.
 */
export interface QuoteCommercialConditions {
  currency: ProductCurrency;
  /** Tasa de impuesto porcentual (ej. 16). `null` = sin impuesto configurado / por definir. */
  taxRatePercent: number | null;
  taxLabel?: string;
  /** Porcentaje de anticipo (ej. 50). `null` = sin anticipo configurado / por definir. */
  advancePercent: number | null;
  paymentTerms?: string;
  validityDays: number | null;
  validUntil?: string;
  deliveryTime?: string;
  warranty?: string;
  scope?: string;
  exclusions?: string;
  observations?: string;
  commercialTerms?: string;
}

export interface QuoteCalculationLineBreakdown {
  lineId: string;
  unitPriceMinor: number | null;
  grossSubtotalMinor: number | null;
  discountMinor: number;
  netSubtotalMinor: number | null;
  isPendingPrice: boolean;
}

export interface QuoteCalculationResult {
  currency: ProductCurrency;
  lineBreakdowns: QuoteCalculationLineBreakdown[];
  knownSubtotalMinor: number;
  knownSubtotal: number;
  linesDiscountMinor: number;
  linesDiscount: number;
  globalDiscountMinor: number;
  globalDiscount: number;
  additionalCostsKnownMinor: number;
  additionalCostsKnown: number;
  taxableBaseMinor: number;
  taxRatePercent: number | null;
  taxAmountMinor: number | null;
  taxAmount: number | null;
  totalMinor: number;
  total: number;
  advancePercent: number | null;
  advanceAmountMinor: number | null;
  advanceAmount: number | null;
  balanceAmountMinor: number | null;
  balanceAmount: number | null;
  hasPendingPrices: boolean;
  pendingLineIds: string[];
  pendingAdditionalCostIds: string[];
  hasCurrencyMismatch: boolean;
  currencyMismatchReasons: string[];
  invalidValueReasons: string[];
  requiresEngineeringReview: boolean;
  /** Nunca es true si existen precios pendientes, errores, diferencia de moneda o revisión de ingeniería pendiente. */
  isDefinitive: boolean;
}

export interface QuoteNumberingConfig {
  prefix: string;
  separator: string;
  includeYear: boolean;
  padding: number;
  nextSequence: number;
  revisionPrefix: string;
}

export interface QuoteRevisionSnapshot {
  revisionNumber: number;
  folio: string;
  kind: QuoteDocumentKind;
  status: QuoteLifecycleStatus;
  createdAt: string;
  issuedAt?: string;
  reason?: string;
  companySnapshot: QuoteCompanySnapshot;
  client: QuoteClientContact;
  lines: QuoteLineItem[];
  additionalCosts: QuoteAdditionalCost[];
  globalDiscount?: QuoteDiscountSpec;
  conditions: QuoteCommercialConditions;
  totals: QuoteCalculationResult;
}

/**
 * Solicitud técnica generada por el visitante (NO constituye cotización formal).
 */
export interface TechnicalRequestDocument {
  schemaVersion: 1;
  kind: 'technical_request';
  internalId: string;
  /** Referencia local informativa del visitante (no sustituye folio comercial emitido por GMT). */
  requestReference: string;
  createdAt: string;
  disclaimer: string;
  client?: Partial<QuoteClientContact>;
  sourceProject?: QuoteSourceProjectRef;
  lines: QuoteLineItem[];
  generalRequirements?: string;
  warnings: string[];
  requiresEngineeringReview: boolean;
  referenceTotals: QuoteCalculationResult;
}

/**
 * Estimación preliminar (referencia económica sujeta a revisión técnica y comercial).
 */
export interface PreliminaryEstimateDocument {
  schemaVersion: 1;
  kind: 'preliminary_estimate';
  internalId: string;
  reference: string;
  createdAt: string;
  disclaimer: string;
  lines: QuoteLineItem[];
  additionalCosts: QuoteAdditionalCost[];
  globalDiscount?: QuoteDiscountSpec;
  conditions: QuoteCommercialConditions;
  totals: QuoteCalculationResult;
  requiresEngineeringReview: boolean;
  warnings: string[];
}

/**
 * Cotización formal administrada exclusivamente desde el entorno administrativo local de GMT.
 */
export interface FormalQuoteDocument {
  schemaVersion: 1;
  kind: 'formal_quote';
  /** Identificador interno independiente del folio comercial. */
  internalId: string;
  folio: string;
  revisionNumber: number;
  status: QuoteLifecycleStatus;
  createdAt: string;
  updatedAt: string;
  issuedAt?: string;
  validUntil?: string;
  /** true cuando el documento ya fue emitido y su contenido está congelado como instantánea. */
  isFrozenSnapshot: boolean;
  sourceRequestId?: string;
  sourceProject?: QuoteSourceProjectRef;
  companySnapshot: QuoteCompanySnapshot;
  client: QuoteClientContact;
  projectReference?: string;
  lines: QuoteLineItem[];
  additionalCosts: QuoteAdditionalCost[];
  globalDiscount?: QuoteDiscountSpec;
  conditions: QuoteCommercialConditions;
  totals: QuoteCalculationResult;
  revisions: QuoteRevisionSnapshot[];
  warnings: string[];
  adminObservations?: string;
}

export interface QuoteImportValidationResult {
  ok: boolean;
  errors: string[];
  warnings: string[];
  document?: TechnicalRequestDocument | FormalQuoteDocument;
}

export interface QuoteAdminStorageV1 {
  schemaVersion: 1;
  documents: FormalQuoteDocument[];
  updatedAt: string;
}
