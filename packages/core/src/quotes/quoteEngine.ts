import type { StoragePort } from '../persistence/contracts';
import type {
  FormalQuoteDocument,
  QuoteAdminStorageV1,
  QuoteNumberingConfig,
} from '../types/quotes';
import { QUOTE_DOCUMENT_SCHEMA_VERSION } from '../types/quotes';
import type { PersistenceResult } from '../types/site';
import { DEFAULT_NUMBERING_CONFIG } from './quoteNumbering';

export { calculateQuoteTotals, QUOTE_CALCULATION_ORDER } from './quoteCalculations';
export {
  DEFAULT_NUMBERING_CONFIG,
  LOCAL_NUMBERING_WARNING,
  allocateNextFolio,
  createInternalDocumentId,
  findDuplicateFolios,
  formatLocalFolio,
  formatRevisionLabel,
} from './quoteNumbering';
export {
  detectQuoteCatalogIncompatibilities,
  validateFormalQuoteReadiness,
  validateImportedQuoteJson,
} from './quoteValidation';
export {
  buildQuoteLinesFromBuilder,
  consolidateQuoteLines,
  duplicateQuoteLine,
  migrateLegacyQuoteRequestToLines,
} from './quoteMigration';
export {
  buildCompanySnapshot,
  buildMailtoUrl,
  buildPlainTextRequestSummary,
  buildWhatsAppMessage,
  buildWhatsAppUrl,
  createEmptyCommercialConditions,
  createFormalQuoteFromRequest,
  createPreliminaryEstimateDocument,
  createQuoteRevision,
  createTechnicalRequestDocument,
  issueFormalQuote,
} from './quoteDocument';

export {
  calculateCommercialEstimate,
  evaluateConfiguration,
  validateConfigurationSchema,
} from '../ProductConfigurationEngine';

export const ADMIN_QUOTES_STORAGE_KEY = 'gmt_admin_quotes_dev_v1';
export const ADMIN_NUMBERING_STORAGE_KEY = 'gmt_quote_numbering_dev_v1';

export const LOCAL_STORAGE_SCOPE_WARNING =
  'Los documentos administrativos se guardan únicamente en localStorage de este navegador dentro de GMT Studio. No sustituyen un sistema comercial multiusuario ni se sincronizan entre equipos.';

export function loadAdminQuotesFromStorage(storage: StoragePort): {
  documents: FormalQuoteDocument[];
  error: string | null;
} {
  try {
    const raw = storage.getItem(ADMIN_QUOTES_STORAGE_KEY);
    if (!raw) return { documents: [], error: null };
    const parsed = JSON.parse(raw) as Partial<QuoteAdminStorageV1>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      parsed.schemaVersion !== QUOTE_DOCUMENT_SCHEMA_VERSION ||
      !Array.isArray(parsed.documents)
    ) {
      return {
        documents: [],
        error: 'El almacén local de cotizaciones administrativas tiene un formato incompatible.',
      };
    }
    return { documents: parsed.documents, error: null };
  } catch {
    return {
      documents: [],
      error: 'No se pudo leer el almacén local de cotizaciones administrativas.',
    };
  }
}

export function saveAdminQuotesToStorage(
  storage: StoragePort,
  documents: FormalQuoteDocument[]
): PersistenceResult {
  try {
    const payload: QuoteAdminStorageV1 = {
      schemaVersion: QUOTE_DOCUMENT_SCHEMA_VERSION,
      documents,
      updatedAt: new Date().toISOString(),
    };
    storage.setItem(ADMIN_QUOTES_STORAGE_KEY, JSON.stringify(payload));
    return { ok: true };
  } catch {
    return {
      ok: false,
      error:
        'No se pudieron guardar las cotizaciones en localStorage (espacio lleno o bloqueado). Exporta un respaldo JSON.',
    };
  }
}

export function loadNumberingConfigFromStorage(storage: StoragePort): QuoteNumberingConfig {
  try {
    const raw = storage.getItem(ADMIN_NUMBERING_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_NUMBERING_CONFIG };
    const parsed = JSON.parse(raw) as Partial<QuoteNumberingConfig>;
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_NUMBERING_CONFIG };
    return {
      ...DEFAULT_NUMBERING_CONFIG,
      ...parsed,
      padding:
        typeof parsed.padding === 'number' && Number.isFinite(parsed.padding)
          ? Math.max(1, Math.min(10, Math.floor(parsed.padding)))
          : DEFAULT_NUMBERING_CONFIG.padding,
      nextSequence:
        typeof parsed.nextSequence === 'number' && Number.isFinite(parsed.nextSequence)
          ? Math.max(1, Math.floor(parsed.nextSequence))
          : DEFAULT_NUMBERING_CONFIG.nextSequence,
    };
  } catch {
    return { ...DEFAULT_NUMBERING_CONFIG };
  }
}

export function saveNumberingConfigToStorage(
  storage: StoragePort,
  config: QuoteNumberingConfig
): PersistenceResult {
  try {
    storage.setItem(ADMIN_NUMBERING_STORAGE_KEY, JSON.stringify(config));
    return { ok: true };
  } catch {
    return { ok: false, error: 'No se pudo guardar la configuración de folios.' };
  }
}
