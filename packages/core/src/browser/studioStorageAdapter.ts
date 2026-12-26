import type {
  AdminQuotesRepository,
  ContentRepository,
  LoadedSiteContentResult,
  SeparatedStudioStoreMeta,
} from '../persistence/contracts';
import type { SiteContentDefaults } from '../contentLifecycle';
import { CONTENT_SCHEMA_VERSION, normalizeSiteContent } from '../contentLifecycle';
import {
  loadAdminQuotesFromStorage,
  loadNumberingConfigFromStorage,
  saveAdminQuotesToStorage,
  saveNumberingConfigToStorage,
} from '../quotes/quoteEngine';
import {
  STUDIO_STORE_KEYS,
  applyAdminBackupRestore,
  createDefaultStudioLocalConfig,
  loadQuoteRevisionsFromStorage,
  loadStudioLocalConfigFromStorage,
  loadTechnicalRequestsFromStorage,
  saveQuoteRevisionsToStorage,
  saveStudioLocalConfigToStorage,
  saveTechnicalRequestsToStorage,
  syncQuoteRevisionHistoryRecords,
  type AdminBackupPreview,
  type AdminBackupStoresSnapshot,
  type AdminTechnicalRequestRecord,
  type BackupRestoreMode,
  type QuoteRevisionHistoryRecord,
  type StudioLocalConfig,
} from '../studio/adminBackup';
import type {
  FormalQuoteDocument,
  QuoteNumberingConfig,
  TechnicalRequestDocument,
} from '../types/quotes';
import type { PersistenceResult, QuoteRequest, SiteContent } from '../types/site';
import { getBrowserStoragePort } from './localStorageAdapter';

export const CONTENT_STORAGE_KEY = STUDIO_STORE_KEYS.editorialDraft;
export const LEGACY_CONTENT_STORAGE_KEYS = [...STUDIO_STORE_KEYS.legacyEditorialDrafts];

export function hasLocalContentDraft(): boolean {
  try {
    const storage = getBrowserStoragePort();
    return (
      storage.getItem(CONTENT_STORAGE_KEY) !== null ||
      LEGACY_CONTENT_STORAGE_KEYS.some((key) => storage.getItem(key) !== null)
    );
  } catch {
    return false;
  }
}

export function saveSiteContent(content: SiteContent): PersistenceResult {
  try {
    const next: SiteContent = {
      ...content,
      schemaVersion: CONTENT_SCHEMA_VERSION,
      updatedAt: new Date().toISOString(),
    };
    getBrowserStoragePort().setItem(CONTENT_STORAGE_KEY, JSON.stringify(next));
    return { ok: true };
  } catch {
    return {
      ok: false,
      error:
        'No se pudo guardar el borrador editorial en localStorage (espacio insuficiente o almacenamiento bloqueado). Exporta el paquete de contenido o respaldo JSON para no perder cambios.',
    };
  }
}

export function loadSiteContentWithMeta(
  defaults: SiteContentDefaults
): LoadedSiteContentResult {
  const published = normalizeSiteContent(defaults, defaults).content;

  try {
    const storage = getBrowserStoragePort();
    const currentRaw = storage.getItem(CONTENT_STORAGE_KEY);
    let raw = currentRaw;
    let migratedFromLegacy = false;

    if (!raw) {
      for (const legacyKey of LEGACY_CONTENT_STORAGE_KEYS) {
        const legacyRaw = storage.getItem(legacyKey);
        if (legacyRaw) {
          raw = legacyRaw;
          migratedFromLegacy = true;
          break;
        }
      }
    }

    if (!raw) {
      return {
        content: published,
        hasDraft: false,
        warnings: [],
        storageError: null,
      };
    }

    const parsed = JSON.parse(raw) as Partial<SiteContent>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {
        content: published,
        hasDraft: false,
        warnings: [],
        storageError:
          'El borrador editorial local tiene un formato inválido. Se cargó el contenido publicado.',
      };
    }

    const normalized = normalizeSiteContent(parsed, defaults);
    const warnings = [...normalized.warnings];
    if (migratedFromLegacy) {
      warnings.unshift(
        'Se migró el borrador editorial local al almacén separado de Studio (schema v5). Exporta el contenido validado cuando estés listo.'
      );
      saveSiteContent(normalized.content);
    }

    return {
      content: normalized.content,
      hasDraft: true,
      warnings,
      storageError: null,
    };
  } catch {
    return {
      content: published,
      hasDraft: false,
      warnings: [],
      storageError:
        'No se pudo leer el borrador editorial en localStorage. Se cargó el contenido publicado.',
    };
  }
}

export function resetSiteContent(defaults: SiteContentDefaults): {
  content: SiteContent;
  result: PersistenceResult;
} {
  const published = normalizeSiteContent(defaults, defaults).content;
  try {
    const storage = getBrowserStoragePort();
    storage.removeItem(CONTENT_STORAGE_KEY);
    for (const legacyKey of LEGACY_CONTENT_STORAGE_KEYS) {
      storage.removeItem(legacyKey);
    }
    return { content: published, result: { ok: true } };
  } catch {
    return {
      content: published,
      result: {
        ok: false,
        error: 'No se pudo eliminar el borrador editorial de localStorage.',
      },
    };
  }
}

export function createLocalStorageContentRepository(
  defaults: SiteContentDefaults
): ContentRepository {
  return {
    hasLocalDraft: hasLocalContentDraft,
    loadWithMeta: () => loadSiteContentWithMeta(defaults),
    save: (content) => saveSiteContent(content),
    reset: () => resetSiteContent(defaults),
  };
}

export function loadStudioLocalConfig(): { config: StudioLocalConfig; error: string | null } {
  try {
    return loadStudioLocalConfigFromStorage(getBrowserStoragePort());
  } catch {
    return {
      config: createDefaultStudioLocalConfig(),
      error: 'No se pudo leer la configuración local de Studio.',
    };
  }
}

export function saveStudioLocalConfig(config: StudioLocalConfig): PersistenceResult {
  try {
    return saveStudioLocalConfigToStorage(getBrowserStoragePort(), config);
  } catch {
    return {
      ok: false,
      error: 'No se pudo guardar la configuración local de Studio en localStorage.',
    };
  }
}

export function loadAdminTechnicalRequests(): {
  requests: AdminTechnicalRequestRecord[];
  migratedFromLegacy: boolean;
  error: string | null;
} {
  try {
    return loadTechnicalRequestsFromStorage(getBrowserStoragePort());
  } catch {
    return {
      requests: [],
      migratedFromLegacy: false,
      error: 'No se pudieron leer las solicitudes técnicas importadas.',
    };
  }
}

export function saveAdminTechnicalRequests(
  requests: AdminTechnicalRequestRecord[]
): PersistenceResult {
  try {
    return saveTechnicalRequestsToStorage(getBrowserStoragePort(), requests);
  } catch {
    return {
      ok: false,
      error: 'No se pudieron guardar las solicitudes técnicas en localStorage.',
    };
  }
}

function isTechnicalRequestDoc(
  doc: TechnicalRequestDocument | QuoteRequest
): doc is TechnicalRequestDocument {
  return 'kind' in doc && doc.kind === 'technical_request';
}

export function registerImportedTechnicalRequest(
  doc: TechnicalRequestDocument | QuoteRequest,
  convertedQuoteInternalId?: string
): PersistenceResult {
  const { requests } = loadAdminTechnicalRequests();
  const isV1 = isTechnicalRequestDoc(doc);
  const id = isV1 ? doc.internalId : doc.id;
  const reference = isV1 ? doc.requestReference : doc.folio;
  const record: AdminTechnicalRequestRecord = isV1
    ? {
        id,
        reference,
        sourceKind: 'technical_request_v1',
        importedAt: new Date().toISOString(),
        convertedQuoteInternalId,
        technicalRequest: doc,
      }
    : {
        id,
        reference,
        sourceKind: 'legacy_quote_request',
        importedAt: new Date().toISOString(),
        convertedQuoteInternalId,
        legacyRequest: doc,
      };
  const next = [record, ...requests.filter((item) => item.id !== id)];
  return saveAdminTechnicalRequests(next);
}

export function loadQuoteRevisionHistory(): {
  records: QuoteRevisionHistoryRecord[];
  error: string | null;
} {
  try {
    return loadQuoteRevisionsFromStorage(getBrowserStoragePort());
  } catch {
    return {
      records: [],
      error: 'No se pudo leer el historial de revisiones de cotizaciones.',
    };
  }
}

export function saveQuoteRevisionHistory(
  records: QuoteRevisionHistoryRecord[]
): PersistenceResult {
  try {
    return saveQuoteRevisionsToStorage(getBrowserStoragePort(), records);
  } catch {
    return {
      ok: false,
      error: 'No se pudo guardar el historial de revisiones en localStorage.',
    };
  }
}

export function loadAdminQuotes(): { documents: FormalQuoteDocument[]; error: string | null } {
  try {
    return loadAdminQuotesFromStorage(getBrowserStoragePort());
  } catch {
    return {
      documents: [],
      error: 'No se pudo leer el almacén local de cotizaciones administrativas.',
    };
  }
}

export function saveAdminQuotes(documents: FormalQuoteDocument[]): PersistenceResult {
  try {
    const storage = getBrowserStoragePort();
    const res = saveAdminQuotesToStorage(storage, documents);
    if (!res.ok) return res;

    // Mantiene sincronizado el almacén separado de revisiones históricas
    const existingRevs = loadQuoteRevisionsFromStorage(storage).records;
    const syncedRevs = syncQuoteRevisionHistoryRecords(documents, existingRevs);
    const revRes = saveQuoteRevisionsToStorage(storage, syncedRevs);
    if (!revRes.ok) {
      return revRes;
    }
    return { ok: true };
  } catch {
    return {
      ok: false,
      error:
        'No se pudieron guardar las cotizaciones en localStorage (espacio lleno o bloqueado). Exporta un respaldo JSON.',
    };
  }
}

export function loadNumberingConfig(): QuoteNumberingConfig {
  try {
    return loadNumberingConfigFromStorage(getBrowserStoragePort());
  } catch {
    return {
      prefix: 'GMT-COT',
      separator: '-',
      includeYear: true,
      padding: 4,
      nextSequence: 1,
      revisionPrefix: 'R',
    };
  }
}

export function saveNumberingConfig(config: QuoteNumberingConfig): PersistenceResult {
  try {
    return saveNumberingConfigToStorage(getBrowserStoragePort(), config);
  } catch {
    return { ok: false, error: 'No se pudo guardar la configuración de folios.' };
  }
}

export function createLocalStorageAdminQuotesRepository(): AdminQuotesRepository {
  return {
    loadDocuments: () => loadAdminQuotes(),
    saveDocuments: (docs) => saveAdminQuotes(docs),
    loadNumberingConfig: () => loadNumberingConfig(),
    saveNumberingConfig: (cfg) => saveNumberingConfig(cfg),
  };
}

export function loadAllStudioStoresSnapshot(
  defaults: SiteContentDefaults,
  publishedBaseline?: SiteContent | null
): {
  snapshot: AdminBackupStoresSnapshot;
  inventory: SeparatedStudioStoreMeta[];
  errors: string[];
} {
  const draftRes = loadSiteContentWithMeta(defaults);
  const configRes = loadStudioLocalConfig();
  const requestsRes = loadAdminTechnicalRequests();
  const quotesRes = loadAdminQuotes();
  const numbering = loadNumberingConfig();
  const revisionsRes = loadQuoteRevisionHistory();

  const syncedRevisions = syncQuoteRevisionHistoryRecords(
    quotesRes.documents,
    revisionsRes.records
  );

  const errors = [
    draftRes.storageError,
    configRes.error,
    requestsRes.error,
    quotesRes.error,
    revisionsRes.error,
  ].filter((msg): msg is string => Boolean(msg));

  const snapshot: AdminBackupStoresSnapshot = {
    editorialDraft: draftRes.hasDraft ? draftRes.content : null,
    publishedBaseline: publishedBaseline ?? null,
    studioConfig: configRes.config,
    requests: requestsRes.requests,
    quotes: quotesRes.documents,
    numberingConfig: numbering,
    quoteRevisions: syncedRevisions,
  };

  const inventory: SeparatedStudioStoreMeta[] = [
    {
      key: STUDIO_STORE_KEYS.editorialDraft,
      label: 'Borradores editoriales',
      purpose: 'Edición local de empresa, taxonomías, servicios, proyectos, catálogo y galería.',
      itemCount: draftRes.hasDraft
        ? draftRes.content.services.length +
          draftRes.content.projects.length +
          draftRes.content.catalog.length
        : 0,
      hasData: draftRes.hasDraft,
      error: draftRes.storageError,
    },
    {
      key: STUDIO_STORE_KEYS.localConfig,
      label: 'Configuración local de Studio',
      purpose: 'Preferencias locales y marcas de última importación/respaldo.',
      itemCount: 1,
      hasData: Boolean(configRes.config),
      error: configRes.error,
    },
    {
      key: STUDIO_STORE_KEYS.requests,
      label: 'Solicitudes técnicas recibidas',
      purpose: 'Solicitudes JSON importadas manualmente desde clientes o heredadas de V0.5.',
      itemCount: requestsRes.requests.length,
      hasData: requestsRes.requests.length > 0,
      error: requestsRes.error,
    },
    {
      key: STUDIO_STORE_KEYS.quotes,
      label: 'Cotizaciones formales',
      purpose: 'Documentos comerciales emitidos y en preparación dentro de Studio.',
      itemCount: quotesRes.documents.length,
      hasData: quotesRes.documents.length > 0,
      error: quotesRes.error,
    },
    {
      key: STUDIO_STORE_KEYS.numbering,
      label: 'Folios y numeración',
      purpose: 'Prefijo, formato y contador local consecutivo de cotizaciones.',
      itemCount: numbering.nextSequence,
      hasData: true,
      error: null,
    },
    {
      key: STUDIO_STORE_KEYS.quoteRevisions,
      label: 'Historial y revisiones de cotizaciones',
      purpose: 'Instantáneas congeladas e historial inmutable de revisiones emitidas.',
      itemCount: syncedRevisions.reduce((acc, item) => acc + item.revisions.length, 0),
      hasData: syncedRevisions.length > 0,
      error: revisionsRes.error,
    },
  ];

  return { snapshot, inventory, errors };
}

export function restoreStudioBackupToLocalStorage(
  defaults: SiteContentDefaults,
  preview: AdminBackupPreview,
  mode: BackupRestoreMode,
  publishedBaseline?: SiteContent | null
): { ok: true; appliedSummary: ReturnType<typeof applyAdminBackupRestore>['appliedSummary'] } | { ok: false; error: string } {
  if (!preview.isValid || !preview.normalizedStores) {
    return {
      ok: false,
      error: 'Respaldo inválido: no se realizó ningún cambio en los almacenes existentes.',
    };
  }

  const current = loadAllStudioStoresSnapshot(defaults, publishedBaseline).snapshot;
  const { nextStores, appliedSummary } = applyAdminBackupRestore(current, preview, mode);

  const results: PersistenceResult[] = [];
  if (nextStores.editorialDraft) {
    results.push(saveSiteContent(nextStores.editorialDraft));
  }
  if (nextStores.studioConfig) {
    results.push(saveStudioLocalConfig(nextStores.studioConfig));
  }
  results.push(saveAdminTechnicalRequests(nextStores.requests));
  results.push(saveNumberingConfig(nextStores.numberingConfig));

  const storage = getBrowserStoragePort();
  results.push(saveAdminQuotesToStorage(storage, nextStores.quotes));
  results.push(saveQuoteRevisionsToStorage(storage, nextStores.quoteRevisions));

  const failed = results.find((r) => !r.ok);
  if (failed && !failed.ok) {
    return { ok: false, error: failed.error };
  }

  return { ok: true, appliedSummary };
}
