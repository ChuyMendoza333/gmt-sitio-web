import {
  QUOTE_DOCUMENT_SCHEMA_VERSION,
  type FormalQuoteDocument,
  type PreliminaryEstimateDocument,
  type QuoteAdditionalCost,
  type QuoteClientContact,
  type QuoteCommercialConditions,
  type QuoteCompanySnapshot,
  type QuoteDiscountSpec,
  type QuoteLineItem,
  type QuoteRevisionSnapshot,
  type TechnicalRequestDocument,
} from '../types/quotes';
import type { CompanyInfo, ProductCurrency, QuoteSourceProjectRef } from '../types/site';
import { formatMinorCurrency, toMinorUnits } from '../money';
import { calculateQuoteTotals } from './quoteCalculations';
import { createInternalDocumentId, formatRevisionLabel } from './quoteNumbering';

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function buildCompanySnapshot(company: CompanyInfo): QuoteCompanySnapshot {
  return {
    legalName: company.legalName,
    shortName: company.shortName,
    email: company.email,
    phone: company.phone,
    whatsapp: company.whatsapp,
    city: company.city,
    country: company.country,
    schedule: company.schedule,
  };
}

export function createEmptyCommercialConditions(
  currency: ProductCurrency = 'MXN'
): QuoteCommercialConditions {
  return {
    currency,
    taxRatePercent: null,
    advancePercent: null,
    validityDays: null,
  };
}

export function createTechnicalRequestDocument(params: {
  lines: QuoteLineItem[];
  client?: Partial<QuoteClientContact>;
  generalRequirements?: string;
  sourceProject?: QuoteSourceProjectRef;
  currency?: ProductCurrency;
  warnings?: string[];
}): TechnicalRequestDocument {
  const currency = params.currency ?? 'MXN';
  const clonedLines = deepClone(params.lines);
  const referenceTotals = calculateQuoteTotals({
    lines: clonedLines,
    conditions: createEmptyCommercialConditions(currency),
  });

  const warnings = [...(params.warnings ?? [])];
  if (referenceTotals.hasPendingPrices) {
    warnings.push('Existen partidas con precio pendiente de determinar por GMT.');
  }
  if (referenceTotals.requiresEngineeringReview) {
    warnings.push('La solicitud incluye partidas que requieren revisión de ingeniería.');
  }

  return {
    schemaVersion: QUOTE_DOCUMENT_SCHEMA_VERSION,
    kind: 'technical_request',
    internalId: createInternalDocumentId('req'),
    requestReference: `SOL-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    createdAt: new Date().toISOString(),
    disclaimer:
      'Esta solicitud técnica fue generada localmente por el visitante para recopilar requerimientos. NO constituye una cotización formal de GMT ni implica que haya sido enviada o recibida.',
    client: params.client ? deepClone(params.client) : undefined,
    sourceProject: params.sourceProject ? deepClone(params.sourceProject) : undefined,
    lines: clonedLines,
    generalRequirements: params.generalRequirements?.trim() || undefined,
    warnings,
    requiresEngineeringReview: referenceTotals.requiresEngineeringReview,
    referenceTotals,
  };
}

export function createPreliminaryEstimateDocument(params: {
  lines: QuoteLineItem[];
  additionalCosts?: QuoteAdditionalCost[];
  globalDiscount?: QuoteDiscountSpec;
  conditions?: QuoteCommercialConditions;
  warnings?: string[];
}): PreliminaryEstimateDocument {
  const clonedLines = deepClone(params.lines);
  const clonedCosts = deepClone(params.additionalCosts ?? []);
  const conditions = deepClone(params.conditions ?? createEmptyCommercialConditions('MXN'));
  const totals = calculateQuoteTotals({
    lines: clonedLines,
    additionalCosts: clonedCosts,
    globalDiscount: params.globalDiscount,
    conditions,
  });

  return {
    schemaVersion: QUOTE_DOCUMENT_SCHEMA_VERSION,
    kind: 'preliminary_estimate',
    internalId: createInternalDocumentId('est'),
    reference: `EST-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    createdAt: new Date().toISOString(),
    disclaimer:
      'Estimación preliminar basada únicamente en referencias económicas disponibles. Sujeta a validación técnica, revisión de ingeniería y autorización comercial de GMT.',
    lines: clonedLines,
    additionalCosts: clonedCosts,
    globalDiscount: params.globalDiscount ? deepClone(params.globalDiscount) : undefined,
    conditions,
    totals,
    requiresEngineeringReview: totals.requiresEngineeringReview,
    warnings: [...(params.warnings ?? [])],
  };
}

export function createFormalQuoteFromRequest(params: {
  folio: string;
  company: CompanyInfo;
  request?: TechnicalRequestDocument;
  lines?: QuoteLineItem[];
  client?: Partial<QuoteClientContact>;
  currency?: ProductCurrency;
}): FormalQuoteDocument {
  const now = new Date().toISOString();
  const currency = params.currency ?? params.request?.referenceTotals.currency ?? 'MXN';
  const sourceLines = deepClone(params.lines ?? params.request?.lines ?? []);
  const conditions = createEmptyCommercialConditions(currency);
  const totals = calculateQuoteTotals({ lines: sourceLines, conditions });

  const client: QuoteClientContact = {
    clientName: params.client?.clientName ?? params.request?.client?.clientName ?? '',
    company: params.client?.company ?? params.request?.client?.company ?? '',
    rfc: params.client?.rfc ?? params.request?.client?.rfc,
    email: params.client?.email ?? params.request?.client?.email ?? '',
    phone: params.client?.phone ?? params.request?.client?.phone ?? '',
    sector: params.client?.sector ?? params.request?.client?.sector ?? '',
    urgency: params.client?.urgency ?? params.request?.client?.urgency ?? '',
    projectReference:
      params.client?.projectReference ??
      params.request?.client?.projectReference ??
      params.request?.sourceProject?.projectTitle,
    notes: params.client?.notes ?? params.request?.generalRequirements,
  };

  return {
    schemaVersion: QUOTE_DOCUMENT_SCHEMA_VERSION,
    kind: 'formal_quote',
    internalId: createInternalDocumentId('cot'),
    folio: params.folio,
    revisionNumber: 0,
    status: totals.requiresEngineeringReview
      ? 'technical_review'
      : totals.hasPendingPrices
        ? 'pending_price'
        : 'pending_review',
    createdAt: now,
    updatedAt: now,
    isFrozenSnapshot: false,
    sourceRequestId: params.request?.internalId,
    sourceProject: params.request?.sourceProject ? deepClone(params.request.sourceProject) : undefined,
    companySnapshot: buildCompanySnapshot(params.company),
    client,
    projectReference: client.projectReference,
    lines: sourceLines,
    additionalCosts: [],
    conditions,
    totals,
    revisions: [],
    warnings: params.request ? [...params.request.warnings] : [],
  };
}

export function issueFormalQuote(
  doc: FormalQuoteDocument,
  reason = 'Emisión inicial'
): FormalQuoteDocument {
  const now = new Date().toISOString();
  const totals = calculateQuoteTotals({
    lines: doc.lines,
    additionalCosts: doc.additionalCosts,
    globalDiscount: doc.globalDiscount,
    conditions: doc.conditions,
  });

  const validUntil =
    doc.conditions.validUntil ||
    (doc.conditions.validityDays !== null && doc.conditions.validityDays > 0
      ? new Date(Date.now() + doc.conditions.validityDays * 86_400_000).toISOString().slice(0, 10)
      : doc.validUntil);

  const snapshot: QuoteRevisionSnapshot = deepClone({
    revisionNumber: doc.revisionNumber,
    folio: doc.folio,
    kind: 'formal_quote',
    status: 'issued',
    createdAt: doc.createdAt,
    issuedAt: now,
    reason,
    companySnapshot: doc.companySnapshot,
    client: doc.client,
    lines: doc.lines,
    additionalCosts: doc.additionalCosts,
    globalDiscount: doc.globalDiscount,
    conditions: { ...doc.conditions, validUntil },
    totals,
  });

  return {
    ...deepClone(doc),
    status: 'issued',
    updatedAt: now,
    issuedAt: now,
    validUntil,
    isFrozenSnapshot: true,
    conditions: { ...deepClone(doc.conditions), validUntil },
    totals,
    revisions: [...deepClone(doc.revisions), snapshot],
  };
}

export function createQuoteRevision(
  original: FormalQuoteDocument,
  reason = 'Nueva revisión comercial'
): FormalQuoteDocument {
  const now = new Date().toISOString();
  const cloned = deepClone(original);
  const nextRevision = cloned.revisionNumber + 1;

  const archivedSnapshot: QuoteRevisionSnapshot =
    cloned.revisions.some((r) => r.revisionNumber === cloned.revisionNumber)
      ? cloned.revisions[cloned.revisions.length - 1]
      : deepClone({
          revisionNumber: cloned.revisionNumber,
          folio: cloned.folio,
          kind: cloned.kind,
          status: cloned.status,
          createdAt: cloned.updatedAt,
          issuedAt: cloned.issuedAt,
          reason: `Respaldo previo a ${formatRevisionLabel(nextRevision)}`,
          companySnapshot: cloned.companySnapshot,
          client: cloned.client,
          lines: cloned.lines,
          additionalCosts: cloned.additionalCosts,
          globalDiscount: cloned.globalDiscount,
          conditions: cloned.conditions,
          totals: cloned.totals,
        });

  const revisions = cloned.revisions.some((r) => r.revisionNumber === cloned.revisionNumber)
    ? cloned.revisions
    : [...cloned.revisions, archivedSnapshot];

  return {
    ...cloned,
    revisionNumber: nextRevision,
    status: 'draft',
    isFrozenSnapshot: false,
    issuedAt: undefined,
    updatedAt: now,
    revisions,
    adminObservations: reason
      ? [cloned.adminObservations, `[${formatRevisionLabel(nextRevision)}] ${reason}`]
          .filter(Boolean)
          .join('\n')
      : cloned.adminObservations,
  };
}

function formatMoneyOrPending(amount: number | null, currency: ProductCurrency): string {
  if (amount === null) return 'Pendiente de cotización';
  const minor = toMinorUnits(amount);
  return minor !== null ? formatMinorCurrency(minor, currency, { showDecimals: false }) : 'Pendiente';
}

export function buildPlainTextRequestSummary(
  doc: TechnicalRequestDocument,
  company: Pick<CompanyInfo, 'legalName' | 'email' | 'phone'>
): string {
  const lines: string[] = [];
  lines.push(`SOLICITUD TÉCNICA DE PROYECTO — ${company.legalName}`);
  lines.push(`Referencia local: ${doc.requestReference}`);
  lines.push(`Fecha: ${new Date(doc.createdAt).toLocaleString('es-MX')}`);
  lines.push(doc.disclaimer);
  lines.push('');

  if (doc.client && (doc.client.clientName || doc.client.company)) {
    lines.push('--- CONTACTO (NO ALMACENADO EN EL NAVEGADOR) ---');
    if (doc.client.clientName) lines.push(`Nombre: ${doc.client.clientName}`);
    if (doc.client.company) lines.push(`Empresa: ${doc.client.company}`);
    if (doc.client.email) lines.push(`Correo: ${doc.client.email}`);
    if (doc.client.phone) lines.push(`Teléfono: ${doc.client.phone}`);
    if (doc.client.sector) lines.push(`Sector: ${doc.client.sector}`);
    if (doc.client.urgency) lines.push(`Horizonte: ${doc.client.urgency}`);
    lines.push('');
  }

  lines.push('--- PARTIDAS SOLICITADAS ---');
  if (doc.lines.length === 0) {
    lines.push('(Sin partidas seleccionadas)');
  } else {
    for (const item of doc.lines) {
      const priceLabel = formatMoneyOrPending(item.unitPrice, item.currency);
      const revFlag = item.requiresEngineeringReview ? ' [Requiere revisión de ingeniería]' : '';
      lines.push(
        `• [${item.kind === 'service' ? 'SERVICIO' : 'EQUIPO'}] ${item.sku ? `${item.sku} — ` : ''}${item.title} x${item.quantity} (${priceLabel})${revFlag}`
      );
      for (const p of item.configurationSummary ?? []) {
        lines.push(`   - ${p.label}: ${p.value}`);
      }
    }
  }
  lines.push('');

  if (doc.generalRequirements?.trim()) {
    lines.push('--- REQUISITOS GENERALES ---');
    lines.push(doc.generalRequirements.trim());
    lines.push('');
  }

  lines.push('--- REFERENCIA ECONÓMICA ---');
  lines.push(
    `Subtotal conocido (${doc.referenceTotals.currency}): ${formatMinorCurrency(
      doc.referenceTotals.knownSubtotalMinor,
      doc.referenceTotals.currency
    )}${doc.referenceTotals.hasPendingPrices ? ' (+ partidas pendientes de cotizar)' : ''}`
  );
  if (doc.requiresEngineeringReview) {
    lines.push('Nota: sujeto a revisión técnica de ingeniería antes de emisión formal.');
  }
  return lines.join('\n');
}

export function buildWhatsAppMessage(doc: TechnicalRequestDocument, companyShortName: string): string {
  const srvCount = doc.lines.filter((l) => l.kind === 'service').length;
  const prodCount = doc.lines.filter((l) => l.kind !== 'service').length;
  const parts = [
    `Hola ${companyShortName}, preparé una solicitud técnica local (${doc.requestReference}).`,
    `Resumen: ${srvCount} servicio(s) y ${prodCount} partida(s) de catálogo.`,
  ];
  if (doc.requiresEngineeringReview) {
    parts.push('Incluye partidas que requieren revisión de ingeniería.');
  }
  parts.push('Compartiré el documento completo por este medio o correo.');
  return parts.join(' ');
}

export function buildWhatsAppUrl(rawWhatsapp: string | undefined, message: string): string | null {
  const digits = (rawWhatsapp ?? '').replace(/\D/g, '');
  if (digits.length < 10) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildMailtoUrl(
  rawEmail: string | undefined,
  subject: string,
  body: string
): string | null {
  const email = (rawEmail ?? '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
