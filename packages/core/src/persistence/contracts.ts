import type { FormalQuoteDocument, QuoteNumberingConfig } from '../types/quotes';
import type {
  CatalogItem,
  PersistenceResult,
  QuoteDraftCartEntry,
  QuoteDraftIssue,
  QuoteDraftServiceEntry,
  QuoteRequest,
  ServiceItem,
  SiteContent,
} from '../types/site';

/**
 * Contrato mínimo de almacenamiento clave-valor sin acoplamiento a `window.localStorage`.
 */
export interface StoragePort {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface LoadedSiteContentResult {
  content: SiteContent;
  hasDraft: boolean;
  warnings: string[];
  storageError: string | null;
}

export interface LoadedQuoteDraftResult {
  selectedServices: QuoteDraftServiceEntry[];
  cartItems: QuoteDraftCartEntry[];
  issues: QuoteDraftIssue[];
  storageError: string | null;
  migratedFromLegacy: boolean;
}

export interface ContentRepository {
  hasLocalDraft(): boolean;
  loadWithMeta(): LoadedSiteContentResult;
  save(content: SiteContent): PersistenceResult;
  reset(): { content: SiteContent; result: PersistenceResult };
}

export interface QuoteDraftRepository {
  load(services: ServiceItem[], catalog: CatalogItem[]): LoadedQuoteDraftResult;
  save(
    selectedServices: QuoteDraftServiceEntry[],
    cartItems: QuoteDraftCartEntry[]
  ): PersistenceResult;
  clear(): PersistenceResult;
  purgeLegacyPersonalData(): void;
}

export interface AdminQuotesRepository {
  loadDocuments(): { documents: FormalQuoteDocument[]; error: string | null };
  saveDocuments(documents: FormalQuoteDocument[]): PersistenceResult;
  loadNumberingConfig(): QuoteNumberingConfig;
  saveNumberingConfig(config: QuoteNumberingConfig): PersistenceResult;
}

export interface FileExportPort {
  downloadTextFile(filename: string, content: string, mime?: string): void;
  downloadJsonFile(filename: string, data: unknown): void;
  saveJsonToLocalFile(filename: string, data: unknown): Promise<'saved' | 'downloaded' | 'cancelled'>;
  readImageFileAsDataUrl(file: File, maxBytes?: number): Promise<string>;
  downloadQuotesCsv(quotes: QuoteRequest[]): void;
}

export interface SeparatedStudioStoreMeta {
  key: string;
  label: string;
  purpose: string;
  itemCount: number;
  hasData: boolean;
  error: string | null;
}
