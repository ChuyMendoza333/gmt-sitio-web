import type { FormalQuoteDocument, QuoteNumberingConfig } from '../types/quotes';

export const LOCAL_NUMBERING_WARNING =
  'Aviso: la numeración de folios es estrictamente local y NO garantiza unicidad entre diferentes equipos, navegadores o instalaciones.';

export const DEFAULT_NUMBERING_CONFIG: QuoteNumberingConfig = {
  prefix: 'GMT-COT',
  separator: '-',
  includeYear: true,
  padding: 4,
  nextSequence: 1,
  revisionPrefix: 'R',
};

export function createInternalDocumentId(prefix = 'doc'): string {
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${ts}-${rand}`;
}

export function formatLocalFolio(
  config: QuoteNumberingConfig,
  sequenceNumber: number,
  referenceDate?: string | Date
): string {
  const safeSeq = Math.max(1, Math.floor(Number.isFinite(sequenceNumber) ? sequenceNumber : 1));
  const safePad = Math.max(1, Math.min(10, Math.floor(config.padding || 4)));
  const sep = config.separator ?? '-';
  const parts: string[] = [];
  if (config.prefix.trim()) parts.push(config.prefix.trim().toUpperCase());
  if (config.includeYear) {
    const year =
      referenceDate === undefined
        ? new Date().getFullYear()
        : referenceDate instanceof Date
          ? referenceDate.getFullYear()
          : Number(referenceDate.slice(0, 4)) || new Date().getFullYear();
    parts.push(String(year));
  }
  parts.push(String(safeSeq).padStart(safePad, '0'));
  return parts.join(sep);
}

export function formatRevisionLabel(
  revisionNumber: number,
  config: Pick<QuoteNumberingConfig, 'revisionPrefix'> = DEFAULT_NUMBERING_CONFIG
): string {
  const safeRev = Math.max(0, Math.floor(Number.isFinite(revisionNumber) ? revisionNumber : 0));
  return `${(config.revisionPrefix || 'R').trim().toUpperCase()}${safeRev}`;
}

export function allocateNextFolio(
  config: QuoteNumberingConfig,
  existingDocs: Array<Pick<FormalQuoteDocument, 'folio'>>,
  referenceDate?: string | Date
): { folio: string; nextConfig: QuoteNumberingConfig } {
  const existingSet = new Set(existingDocs.map((d) => d.folio.trim().toUpperCase()));
  let seq = Math.max(1, Math.floor(Number.isFinite(config.nextSequence) ? config.nextSequence : 1));
  let candidate = formatLocalFolio(config, seq, referenceDate);

  let guard = 0;
  while (existingSet.has(candidate.toUpperCase()) && guard < 10_000) {
    seq += 1;
    candidate = formatLocalFolio(config, seq, referenceDate);
    guard += 1;
  }

  return {
    folio: candidate,
    nextConfig: {
      ...config,
      nextSequence: seq + 1,
    },
  };
}

export function findDuplicateFolios(
  documents: Array<Pick<FormalQuoteDocument, 'internalId' | 'folio'>>
): Array<{ folio: string; internalIds: string[] }> {
  const byFolio = new Map<string, Set<string>>();
  for (const doc of documents) {
    const key = doc.folio.trim().toUpperCase();
    if (!key) continue;
    if (!byFolio.has(key)) byFolio.set(key, new Set());
    byFolio.get(key)!.add(doc.internalId);
  }
  const duplicates: Array<{ folio: string; internalIds: string[] }> = [];
  for (const [folio, ids] of byFolio.entries()) {
    if (ids.size > 1) {
      duplicates.push({ folio, internalIds: Array.from(ids) });
    }
  }
  return duplicates;
}
