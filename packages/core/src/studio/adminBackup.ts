import { ZodError } from 'zod';
import { CONTENT_SCHEMA_VERSION, normalizeSiteContent, type SiteContentDefaults } from '../contentLifecycle';
import type { StoragePort } from '../persistence/contracts';
import { DEFAULT_NUMBERING_CONFIG } from '../quotes/quoteNumbering';
import {
  QUOTE_DOCUMENT_SCHEMA_VERSION,
  type FormalQuoteDocument,
  type QuoteNumberingConfig,
  type QuoteRevisionSnapshot,
  type TechnicalRequestDocument,
} from '../types/quotes';
import type { PersistenceResult, QuoteRequest, SiteContent } from '../types/site';
import {
  ADMIN_BACKUP_SCHEMA_VERSION,
  AdminBackupArchiveV1Schema,
  AdminTechnicalRequestRecordSchema,
  FormalQuoteDocumentSchema,
  LegacyQuoteRequestSchema,
  QuoteNumberingConfigSchema,
  QuoteRevisionHistoryRecordSchema,
  STUDIO_LOCAL_CONFIG_SCHEMA_VERSION,
  StudioLocalConfigSchema,
  TechnicalRequestDocumentSchema,
  hasDangerousPrototypeKeys,
} from './adminSchemas';

export { ADMIN_BACKUP_SCHEMA_VERSION } from './adminSchemas';

export const STUDIO_STORE_KEYS = {
  editorialDraft: 'gmt_studio_editorial_draft_v1',
  legacyEditorialDrafts: [
    'gmt_site_content_dev_v5',
    'gmt_site_content_dev_v4',
    'gmt_site_content_dev_v3',
    'gmt_site_content_dev_v2',
    'gmt_site_content_v3',
  ] as const,
  localConfig: 'gmt_studio_local_config_v1',
  requests: 'gmt_studio_requests_v1',
  legacyRequests: 'gmt_quote_requests_v1',
  quotes: 'gmt_admin_quotes_dev_v1',
  numbering: 'gmt_quote_numbering_dev_v1',
  quoteRevisions: 'gmt_studio_quote_revisions_v1',
} as const;

export const LOCAL_STORAGE_SECURITY_NOTICE =
  'Los datos administrativos de GMT Studio se almacenan en texto plano dentro de localStorage de este navegador y origen. No están cifrados, no ofrecen protección contra acceso físico al equipo o extensiones del navegador y no sustituyen un respaldo JSON descargado.';

export interface StudioLocalConfig {
  schemaVersion: 1;
  operatorLabel?: string;
  preferredExportMode?: 'bundle' | 'site-content-json';
  lastPublishedImportAt?: string;
  lastPublishedSchemaVersion?: number;
  lastBackupExportAt?: string;
  updatedAt: string;
}

export interface AdminTechnicalRequestRecord {
  id: string;
  reference: string;
  sourceKind: 'technical_request_v1' | 'legacy_quote_request';
  importedAt: string;
  convertedQuoteInternalId?: string;
  technicalRequest?: TechnicalRequestDocument;
  legacyRequest?: QuoteRequest;
}

export interface QuoteRevisionHistoryRecord {
  quoteInternalId: string;
  folio: string;
  revisions: QuoteRevisionSnapshot[];
  updatedAt: string;
}

export interface AdminBackupStoresSnapshot {
  editorialDraft: SiteContent | null;
  publishedBaseline?: SiteContent | null;
  studioConfig: StudioLocalConfig | null;
  requests: AdminTechnicalRequestRecord[];
  quotes: FormalQuoteDocument[];
  numberingConfig: QuoteNumberingConfig;
  quoteRevisions: QuoteRevisionHistoryRecord[];
}

export interface AdminBackupArchiveV1 {
  backupFormat: 'gmt-studio-admin-backup';
  schemaVersion: 1;
  appVersion: string;
  exportedAt: string;
  origin?: string;
  notes?: string;
  stores: {
    editorialDraft: Record<string, unknown> | null;
    publishedBaseline?: Record<string, unknown> | null;
    studioConfig: StudioLocalConfig | null;
    requests: AdminTechnicalRequestRecord[];
    quotes: FormalQuoteDocument[];
    numberingConfig: QuoteNumberingConfig;
    quoteRevisions: QuoteRevisionHistoryRecord[];
  };
}

export type AdminBackupSourceFormat =
  | 'gmt-studio-admin-backup-v1'
  | 'gmt-v05-origin-export'
  | 'legacy-quotes-array'
  | 'legacy-requests-array'
  | 'unknown';

export interface AdminBackupDuplicateSummary {
  quoteInternalIds: string[];
  quoteFolios: string[];
  requestIds: string[];
  existingQuoteCollisions: string[];
  existingFolioCollisions: string[];
  existingRequestCollisions: string[];
}

export interface AdminBackupPreview {
  isValid: boolean;
  sourceFormat: AdminBackupSourceFormat;
  detectedSchemaVersion: number | null;
  errors: string[];
  warnings: string[];
  duplicates: AdminBackupDuplicateSummary;
  counts: {
    hasEditorialDraft: boolean;
    servicesInDraft: number;
    projectsInDraft: number;
    catalogInDraft: number;
    requests: number;
    quotes: number;
    issuedOrFrozenQuotes: number;
    revisionRecords: number;
  };
  normalizedStores?: AdminBackupStoresSnapshot;
  exportedAt?: string;
  sourceOrigin?: string;
}

export interface ApplyBackupRestoreResult {
  nextStores: AdminBackupStoresSnapshot;
  appliedSummary: {
    restoredDraft: boolean;
    quotesTotal: number;
    requestsTotal: number;
    revisionRecordsTotal: number;
    preservedIssuedCount: number;
  };
}

function formatZodIssues(err: ZodError): string[] {
  return err.issues.map((issue) => {
    const path = issue.path.length > 0 ? issue.path.join('.') : 'root';
    return `${path}: ${issue.message}`;
  });
}

export function createDefaultStudioLocalConfig(): StudioLocalConfig {
  return {
    schemaVersion: STUDIO_LOCAL_CONFIG_SCHEMA_VERSION,
    preferredExportMode: 'bundle',
    updatedAt: new Date().toISOString(),
  };
}

export function syncQuoteRevisionHistoryRecords(
  quotes: FormalQuoteDocument[],
  existingHistory: QuoteRevisionHistoryRecord[] = []
): QuoteRevisionHistoryRecord[] {
  const map = new Map<string, QuoteRevisionHistoryRecord>();

  for (const record of existingHistory) {
    map.set(record.quoteInternalId, {
      ...record,
      revisions: [...record.revisions],
    });
  }

  for (const quote of quotes) {
    const prev = map.get(quote.internalId);
    const byRevisionNumber = new Map<number, QuoteRevisionSnapshot>();
    for (const rev of prev?.revisions ?? []) {
      byRevisionNumber.set(rev.revisionNumber, rev);
    }
    for (const rev of quote.revisions ?? []) {
      const existingRev = byRevisionNumber.get(rev.revisionNumber);
      // Conserva instantáneas emitidas históricas sin sobrescribirlas silenciosamente
      if (existingRev && (existingRev.status === 'issued' || existingRev.issuedAt)) {
        continue;
      }
      byRevisionNumber.set(rev.revisionNumber, rev);
    }

    const mergedRevisions = Array.from(byRevisionNumber.values()).sort(
      (a, b) => a.revisionNumber - b.revisionNumber
    );

    map.set(quote.internalId, {
      quoteInternalId: quote.internalId,
      folio: quote.folio,
      revisions: mergedRevisions,
      updatedAt: quote.updatedAt || new Date().toISOString(),
    });
  }

  return Array.from(map.values());
}

export function loadStudioLocalConfigFromStorage(storage: StoragePort): {
  config: StudioLocalConfig;
  error: string | null;
} {
  try {
    const raw = storage.getItem(STUDIO_STORE_KEYS.localConfig);
    if (!raw) {
      return { config: createDefaultStudioLocalConfig(), error: null };
    }
    const parsed = JSON.parse(raw) as unknown;
    if (hasDangerousPrototypeKeys(parsed)) {
      return {
        config: createDefaultStudioLocalConfig(),
        error: 'Configuración local rechazada por claves inválidas en el objeto JSON.',
      };
    }
    const validated = StudioLocalConfigSchema.safeParse(parsed);
    if (!validated.success) {
      return {
        config: createDefaultStudioLocalConfig(),
        error: 'La configuración local de Studio tiene un formato incompatible.',
      };
    }
    return { config: validated.data, error: null };
  } catch {
    return {
      config: createDefaultStudioLocalConfig(),
      error: 'No se pudo leer la configuración local de Studio en localStorage.',
    };
  }
}

export function saveStudioLocalConfigToStorage(
  storage: StoragePort,
  config: StudioLocalConfig
): PersistenceResult {
  try {
    const payload: StudioLocalConfig = {
      ...config,
      schemaVersion: STUDIO_LOCAL_CONFIG_SCHEMA_VERSION,
      updatedAt: new Date().toISOString(),
    };
    storage.setItem(STUDIO_STORE_KEYS.localConfig, JSON.stringify(payload));
    return { ok: true };
  } catch {
    return {
      ok: false,
      error:
        'No se pudo guardar la configuración local de Studio en localStorage (almacenamiento bloqueado o sin espacio).',
    };
  }
}

export function loadTechnicalRequestsFromStorage(storage: StoragePort): {
  requests: AdminTechnicalRequestRecord[];
  migratedFromLegacy: boolean;
  error: string | null;
} {
  try {
    const raw = storage.getItem(STUDIO_STORE_KEYS.requests);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (hasDangerousPrototypeKeys(parsed) || !Array.isArray(parsed)) {
        return {
          requests: [],
          migratedFromLegacy: false,
          error: 'El almacén local de solicitudes técnicas está corrupto o es inválido.',
        };
      }
      const valid: AdminTechnicalRequestRecord[] = [];
      for (const entry of parsed) {
        const res = AdminTechnicalRequestRecordSchema.safeParse(entry);
        if (res.success) {
          valid.push(res.data as AdminTechnicalRequestRecord);
        }
      }
      if (valid.length !== parsed.length) {
        return {
          requests: valid,
          migratedFromLegacy: false,
          error: 'Se detectaron registros inválidos en el almacén local de solicitudes.',
        };
      }
      return { requests: valid, migratedFromLegacy: false, error: null };
    }

    const legacyRaw = storage.getItem(STUDIO_STORE_KEYS.legacyRequests);
    if (!legacyRaw) {
      return { requests: [], migratedFromLegacy: false, error: null };
    }
    const legacyParsed = JSON.parse(legacyRaw) as unknown;
    if (!Array.isArray(legacyParsed) || hasDangerousPrototypeKeys(legacyParsed)) {
      return {
        requests: [],
        migratedFromLegacy: false,
        error: 'El almacén heredado gmt_quote_requests_v1 tiene formato inválido.',
      };
    }
    const converted: AdminTechnicalRequestRecord[] = [];
    for (const item of legacyParsed) {
      const res = LegacyQuoteRequestSchema.safeParse(item);
      if (res.success) {
        converted.push({
          id: res.data.id,
          reference: res.data.folio,
          sourceKind: 'legacy_quote_request',
          importedAt: res.data.createdAt,
          legacyRequest: res.data as unknown as QuoteRequest,
        });
      }
    }
    return { requests: converted, migratedFromLegacy: true, error: null };
  } catch {
    return {
      requests: [],
      migratedFromLegacy: false,
      error: 'No se pudo leer el almacén local de solicitudes técnicas.',
    };
  }
}

export function saveTechnicalRequestsToStorage(
  storage: StoragePort,
  requests: AdminTechnicalRequestRecord[]
): PersistenceResult {
  try {
    storage.setItem(STUDIO_STORE_KEYS.requests, JSON.stringify(requests));
    return { ok: true };
  } catch {
    return {
      ok: false,
      error:
        'No se pudieron guardar las solicitudes técnicas en localStorage (espacio insuficiente o bloqueado). Exporta un respaldo JSON.',
    };
  }
}

export function loadQuoteRevisionsFromStorage(storage: StoragePort): {
  records: QuoteRevisionHistoryRecord[];
  error: string | null;
} {
  try {
    const raw = storage.getItem(STUDIO_STORE_KEYS.quoteRevisions);
    if (!raw) return { records: [], error: null };
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || hasDangerousPrototypeKeys(parsed)) {
      return {
        records: [],
        error: 'El historial de revisiones de cotizaciones en localStorage es inválido.',
      };
    }
    const valid: QuoteRevisionHistoryRecord[] = [];
    for (const entry of parsed) {
      const res = QuoteRevisionHistoryRecordSchema.safeParse(entry);
      if (res.success) {
        valid.push(res.data as unknown as QuoteRevisionHistoryRecord);
      }
    }
    if (valid.length !== parsed.length) {
      return {
        records: valid,
        error: 'Algunas revisiones históricas en localStorage no cumplen el esquema esperado.',
      };
    }
    return { records: valid, error: null };
  } catch {
    return {
      records: [],
      error: 'No se pudo leer el historial de revisiones de cotizaciones.',
    };
  }
}

export function saveQuoteRevisionsToStorage(
  storage: StoragePort,
  records: QuoteRevisionHistoryRecord[]
): PersistenceResult {
  try {
    storage.setItem(STUDIO_STORE_KEYS.quoteRevisions, JSON.stringify(records));
    return { ok: true };
  } catch {
    return {
      ok: false,
      error:
        'No se pudo guardar el historial de revisiones en localStorage (espacio insuficiente o bloqueado).',
    };
  }
}

export function createAdminBackupArchive(
  stores: AdminBackupStoresSnapshot,
  metadata: {
    appVersion?: string;
    origin?: string;
    notes?: string;
    exportedAt?: string;
  } = {}
): AdminBackupArchiveV1 {
  const syncedRevisions = syncQuoteRevisionHistoryRecords(
    stores.quotes,
    stores.quoteRevisions
  );

  return {
    backupFormat: 'gmt-studio-admin-backup',
    schemaVersion: ADMIN_BACKUP_SCHEMA_VERSION,
    appVersion: metadata.appVersion || '0.5.0',
    exportedAt: metadata.exportedAt || new Date().toISOString(),
    origin: metadata.origin,
    notes: metadata.notes,
    stores: {
      editorialDraft: stores.editorialDraft
        ? (JSON.parse(JSON.stringify(stores.editorialDraft)) as Record<string, unknown>)
        : null,
      publishedBaseline: stores.publishedBaseline
        ? (JSON.parse(JSON.stringify(stores.publishedBaseline)) as Record<string, unknown>)
        : null,
      studioConfig: stores.studioConfig,
      requests: stores.requests,
      quotes: stores.quotes,
      numberingConfig: stores.numberingConfig,
      quoteRevisions: syncedRevisions,
    },
  };
}

function findDuplicateStrings(values: string[]): string[] {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const val of values) {
    const key = val.trim();
    if (!key) continue;
    if (seen.has(key)) duplicates.add(key);
    seen.add(key);
  }
  return Array.from(duplicates);
}

function validateAndSummarizeStores(
  stores: AdminBackupStoresSnapshot,
  currentStores: AdminBackupStoresSnapshot | undefined,
  sourceFormat: AdminBackupSourceFormat,
  detectedSchemaVersion: number | null,
  defaults: SiteContentDefaults | undefined,
  extraWarnings: string[],
  exportedAt?: string,
  sourceOrigin?: string
): AdminBackupPreview {
  const errors: string[] = [];
  const warnings: string[] = [...extraWarnings];

  const quoteInternalIds = stores.quotes.map((q) => q.internalId);
  const quoteFolios = stores.quotes.map((q) => q.folio);
  const requestIds = stores.requests.map((r) => r.id);

  const dupQuoteInternalIds = findDuplicateStrings(quoteInternalIds);
  const dupQuoteFolios = findDuplicateStrings(quoteFolios);
  const dupRequestIds = findDuplicateStrings(requestIds);

  if (dupQuoteInternalIds.length > 0) {
    errors.push(
      `El respaldo contiene identificadores internos de cotización duplicados: ${dupQuoteInternalIds.join(', ')}.`
    );
  }
  if (dupRequestIds.length > 0) {
    errors.push(
      `El respaldo contiene identificadores de solicitud duplicados: ${dupRequestIds.join(', ')}.`
    );
  }
  if (dupQuoteFolios.length > 0) {
    warnings.push(
      `El respaldo contiene folios repetidos (${dupQuoteFolios.join(', ')}). Revisa antes de fusionar o reemplazar.`
    );
  }

  let normalizedDraft: SiteContent | null = stores.editorialDraft;
  if (stores.editorialDraft) {
    const norm = normalizeSiteContent(stores.editorialDraft, defaults);
    normalizedDraft = norm.content;
    for (const w of norm.warnings) {
      warnings.push(`Borrador editorial: ${w}`);
    }
  }

  const existingQuoteIdSet = new Set((currentStores?.quotes ?? []).map((q) => q.internalId));
  const existingFolioSet = new Set((currentStores?.quotes ?? []).map((q) => q.folio));
  const existingRequestIdSet = new Set((currentStores?.requests ?? []).map((r) => r.id));

  const existingQuoteCollisions = quoteInternalIds.filter((id) => existingQuoteIdSet.has(id));
  const existingFolioCollisions = quoteFolios.filter((folio) => existingFolioSet.has(folio));
  const existingRequestCollisions = requestIds.filter((id) => existingRequestIdSet.has(id));

  if (existingQuoteCollisions.length > 0) {
    warnings.push(
      `Se detectaron ${existingQuoteCollisions.length} cotización(es) con ID interno ya existente en Studio.`
    );
  }
  if (existingFolioCollisions.length > 0) {
    warnings.push(
      `Se detectaron ${existingFolioCollisions.length} folio(s) ya presentes en Studio.`
    );
  }
  if (existingRequestCollisions.length > 0) {
    warnings.push(
      `Se detectaron ${existingRequestCollisions.length} solicitud(es) ya registradas en Studio.`
    );
  }

  const syncedRevisions = syncQuoteRevisionHistoryRecords(
    stores.quotes,
    stores.quoteRevisions
  );

  const normalizedStores: AdminBackupStoresSnapshot = {
    ...stores,
    editorialDraft: normalizedDraft,
    quoteRevisions: syncedRevisions,
  };

  return {
    isValid: errors.length === 0,
    sourceFormat,
    detectedSchemaVersion,
    errors,
    warnings,
    duplicates: {
      quoteInternalIds: dupQuoteInternalIds,
      quoteFolios: dupQuoteFolios,
      requestIds: dupRequestIds,
      existingQuoteCollisions,
      existingFolioCollisions,
      existingRequestCollisions,
    },
    counts: {
      hasEditorialDraft: Boolean(normalizedDraft),
      servicesInDraft: normalizedDraft?.services.length ?? 0,
      projectsInDraft: normalizedDraft?.projects.length ?? 0,
      catalogInDraft: normalizedDraft?.catalog.length ?? 0,
      requests: stores.requests.length,
      quotes: stores.quotes.length,
      issuedOrFrozenQuotes: stores.quotes.filter(
        (q) => q.isFrozenSnapshot || q.status === 'issued'
      ).length,
      revisionRecords: syncedRevisions.length,
    },
    normalizedStores: errors.length === 0 ? normalizedStores : undefined,
    exportedAt,
    sourceOrigin,
  };
}

/**
 * Inspecciona y valida un respaldo JSON (V0.6-B o exportación desde origen V0.5) sin
 * modificar ningún almacén existente. Ante errores críticos bloquea la restauración.
 */
export function inspectAndValidateAdminBackup(
  rawInput: string | unknown,
  currentStores?: AdminBackupStoresSnapshot,
  defaults?: SiteContentDefaults
): AdminBackupPreview {
  const emptyDuplicates: AdminBackupDuplicateSummary = {
    quoteInternalIds: [],
    quoteFolios: [],
    requestIds: [],
    existingQuoteCollisions: [],
    existingFolioCollisions: [],
    existingRequestCollisions: [],
  };

  const fail = (
    errors: string[],
    sourceFormat: AdminBackupSourceFormat = 'unknown',
    detectedSchemaVersion: number | null = null
  ): AdminBackupPreview => ({
    isValid: false,
    sourceFormat,
    detectedSchemaVersion,
    errors,
    warnings: [],
    duplicates: emptyDuplicates,
    counts: {
      hasEditorialDraft: false,
      servicesInDraft: 0,
      projectsInDraft: 0,
      catalogInDraft: 0,
      requests: 0,
      quotes: 0,
      issuedOrFrozenQuotes: 0,
      revisionRecords: 0,
    },
  });

  let parsed: unknown;
  try {
    parsed = typeof rawInput === 'string' ? JSON.parse(rawInput) : rawInput;
  } catch {
    return fail(['El archivo no contiene JSON válido. No se aplicaron cambios.']);
  }

  if (!parsed || typeof parsed !== 'object') {
    return fail(['El respaldo debe ser un objeto o arreglo JSON válido.']);
  }

  if (hasDangerousPrototypeKeys(parsed)) {
    return fail([
      'Se detectaron claves prohibidas (__proto__/constructor/prototype) en el respaldo. Importación bloqueada.',
    ]);
  }

  // 1. Formato nativo GMT Studio Backup V1
  const obj = parsed as Record<string, unknown>;
  if (obj.backupFormat === 'gmt-studio-admin-backup') {
    if (obj.schemaVersion !== ADMIN_BACKUP_SCHEMA_VERSION) {
      return fail(
        [
          `Versión de respaldo no soportada: ${String(obj.schemaVersion ?? 'desconocida')}. Se requiere versión ${ADMIN_BACKUP_SCHEMA_VERSION}.`,
        ],
        'gmt-studio-admin-backup-v1',
        typeof obj.schemaVersion === 'number' ? obj.schemaVersion : null
      );
    }
    const archiveCheck = AdminBackupArchiveV1Schema.safeParse(parsed);
    if (!archiveCheck.success) {
      return fail(
        [
          'El archivo de respaldo administrativo no cumple el esquema esperado:',
          ...formatZodIssues(archiveCheck.error).slice(0, 8),
        ],
        'gmt-studio-admin-backup-v1',
        ADMIN_BACKUP_SCHEMA_VERSION
      );
    }
    const data = archiveCheck.data;
    const draft = data.stores.editorialDraft as Partial<SiteContent> | null;
    if (draft && (!Array.isArray(draft.services) || !Array.isArray(draft.projects) || !Array.isArray(draft.catalog))) {
      return fail(
        ['El borrador editorial dentro del respaldo no contiene colecciones válidas (services/projects/catalog).'],
        'gmt-studio-admin-backup-v1',
        ADMIN_BACKUP_SCHEMA_VERSION
      );
    }

    return validateAndSummarizeStores(
      {
        editorialDraft: draft as SiteContent | null,
        publishedBaseline: (data.stores.publishedBaseline as SiteContent | null | undefined) ?? null,
        studioConfig: data.stores.studioConfig,
        requests: data.stores.requests as unknown as AdminTechnicalRequestRecord[],
        quotes: data.stores.quotes as unknown as FormalQuoteDocument[],
        numberingConfig: data.stores.numberingConfig,
        quoteRevisions: data.stores.quoteRevisions as unknown as QuoteRevisionHistoryRecord[],
      },
      currentStores,
      'gmt-studio-admin-backup-v1',
      ADMIN_BACKUP_SCHEMA_VERSION,
      defaults,
      [],
      data.exportedAt,
      data.origin
    );
  }

  // 2. Paquete de recuperación desde origen V0.5 (claves de localStorage de V0.5)
  const isV05OriginDump =
    'gmt_site_content_dev_v5' in obj ||
    'gmt_site_content_dev_v4' in obj ||
    'gmt_site_content_dev_v3' in obj ||
    'gmt_admin_quotes_dev_v1' in obj ||
    'gmt_quote_numbering_dev_v1' in obj ||
    'gmt_quote_requests_v1' in obj ||
    obj.sourceFormat === 'gmt-v05-origin-recovery';

  if (isV05OriginDump) {
    const warnings: string[] = [
      'Detectado paquete de migración desde origen V0.5. Se revisarán borrador editorial, cotizaciones, folios y solicitudes previas.',
    ];

    const rawDraftCandidate =
      obj.gmt_site_content_dev_v5 ??
      obj.gmt_site_content_dev_v4 ??
      obj.gmt_site_content_dev_v3 ??
      obj.gmt_site_content_dev_v2 ??
      obj.gmt_site_content_v3 ??
      null;

    let draftContent: SiteContent | null = null;
    if (rawDraftCandidate !== null) {
      const parsedDraft =
        typeof rawDraftCandidate === 'string'
          ? (JSON.parse(rawDraftCandidate) as Partial<SiteContent>)
          : (rawDraftCandidate as Partial<SiteContent>);
      if (!parsedDraft || typeof parsedDraft !== 'object' || Array.isArray(parsedDraft)) {
        return fail(
          ['El borrador V0.5 incluido en la migración no es un objeto válido.'],
          'gmt-v05-origin-export'
        );
      }
      if (!Array.isArray(parsedDraft.services) && !Array.isArray(parsedDraft.catalog) && !parsedDraft.company) {
        return fail(
          ['El borrador V0.5 no contiene empresa ni colecciones reconocibles.'],
          'gmt-v05-origin-export'
        );
      }
      draftContent = normalizeSiteContent(parsedDraft, defaults).content;
    }

    let importedQuotes: FormalQuoteDocument[] = [];
    if (obj.gmt_admin_quotes_dev_v1 !== undefined && obj.gmt_admin_quotes_dev_v1 !== null) {
      const rawQuotesContainer =
        typeof obj.gmt_admin_quotes_dev_v1 === 'string'
          ? (JSON.parse(obj.gmt_admin_quotes_dev_v1) as unknown)
          : obj.gmt_admin_quotes_dev_v1;
      const docs = Array.isArray(rawQuotesContainer)
        ? rawQuotesContainer
        : (rawQuotesContainer as { documents?: unknown })?.documents;
      if (!Array.isArray(docs)) {
        return fail(
          ['El almacén gmt_admin_quotes_dev_v1 de V0.5 no contiene un arreglo de documentos.'],
          'gmt-v05-origin-export'
        );
      }
      for (const doc of docs) {
        const res = FormalQuoteDocumentSchema.safeParse(doc);
        if (!res.success) {
          return fail(
            [
              'Una cotización V0.5 no cumple la estructura mínima requerida:',
              ...formatZodIssues(res.error).slice(0, 5),
            ],
            'gmt-v05-origin-export'
          );
        }
        importedQuotes.push(res.data as unknown as FormalQuoteDocument);
      }
    }

    let numberingConfig: QuoteNumberingConfig =
      currentStores?.numberingConfig ?? { ...DEFAULT_NUMBERING_CONFIG };
    if (obj.gmt_quote_numbering_dev_v1 !== undefined && obj.gmt_quote_numbering_dev_v1 !== null) {
      const rawNum =
        typeof obj.gmt_quote_numbering_dev_v1 === 'string'
          ? (JSON.parse(obj.gmt_quote_numbering_dev_v1) as unknown)
          : obj.gmt_quote_numbering_dev_v1;
      const numCheck = QuoteNumberingConfigSchema.safeParse(rawNum);
      if (!numCheck.success) {
        return fail(
          ['La configuración de folios V0.5 tiene formato inválido.'],
          'gmt-v05-origin-export'
        );
      }
      numberingConfig = numCheck.data;
    }

    const importedRequests: AdminTechnicalRequestRecord[] = [];
    if (obj.gmt_quote_requests_v1 !== undefined && obj.gmt_quote_requests_v1 !== null) {
      const rawReqs =
        typeof obj.gmt_quote_requests_v1 === 'string'
          ? (JSON.parse(obj.gmt_quote_requests_v1) as unknown)
          : obj.gmt_quote_requests_v1;
      if (!Array.isArray(rawReqs)) {
        return fail(
          ['El almacén gmt_quote_requests_v1 de V0.5 debe ser un arreglo.'],
          'gmt-v05-origin-export'
        );
      }
      for (const reqItem of rawReqs) {
        const legacyCheck = LegacyQuoteRequestSchema.safeParse(reqItem);
        if (legacyCheck.success) {
          importedRequests.push({
            id: legacyCheck.data.id,
            reference: legacyCheck.data.folio,
            sourceKind: 'legacy_quote_request',
            importedAt: legacyCheck.data.createdAt,
            legacyRequest: legacyCheck.data as unknown as QuoteRequest,
          });
          continue;
        }
        const techCheck = TechnicalRequestDocumentSchema.safeParse(reqItem);
        if (techCheck.success) {
          importedRequests.push({
            id: techCheck.data.internalId,
            reference: techCheck.data.requestReference,
            sourceKind: 'technical_request_v1',
            importedAt: techCheck.data.createdAt,
            technicalRequest: techCheck.data as unknown as TechnicalRequestDocument,
          });
          continue;
        }
        return fail(
          ['Una solicitud heredada de V0.5 no coincide con el esquema esperado.'],
          'gmt-v05-origin-export'
        );
      }
    }

    return validateAndSummarizeStores(
      {
        editorialDraft: draftContent,
        studioConfig: currentStores?.studioConfig ?? createDefaultStudioLocalConfig(),
        requests: importedRequests,
        quotes: importedQuotes,
        numberingConfig,
        quoteRevisions: syncQuoteRevisionHistoryRecords(importedQuotes, []),
      },
      currentStores,
      'gmt-v05-origin-export',
      CONTENT_SCHEMA_VERSION,
      defaults,
      warnings,
      typeof obj.exportedAt === 'string' ? obj.exportedAt : undefined,
      typeof obj.origin === 'string' ? obj.origin : undefined
    );
  }

  // 3. Archivo de cotizaciones formales V0.5 (`{ schemaVersion: 1, documents: [...] }` o FormalQuoteDocument[])
  if (
    (obj.schemaVersion === QUOTE_DOCUMENT_SCHEMA_VERSION && Array.isArray(obj.documents)) ||
    Array.isArray(parsed)
  ) {
    const docsCandidate = Array.isArray(parsed) ? parsed : (obj.documents as unknown[]);
    const quotes: FormalQuoteDocument[] = [];
    const requests: AdminTechnicalRequestRecord[] = [];

    for (const item of docsCandidate) {
      const fqCheck = FormalQuoteDocumentSchema.safeParse(item);
      if (fqCheck.success) {
        quotes.push(fqCheck.data as unknown as FormalQuoteDocument);
        continue;
      }
      const trCheck = TechnicalRequestDocumentSchema.safeParse(item);
      if (trCheck.success) {
        requests.push({
          id: trCheck.data.internalId,
          reference: trCheck.data.requestReference,
          sourceKind: 'technical_request_v1',
          importedAt: trCheck.data.createdAt,
          technicalRequest: trCheck.data as unknown as TechnicalRequestDocument,
        });
        continue;
      }
      const lqCheck = LegacyQuoteRequestSchema.safeParse(item);
      if (lqCheck.success) {
        requests.push({
          id: lqCheck.data.id,
          reference: lqCheck.data.folio,
          sourceKind: 'legacy_quote_request',
          importedAt: lqCheck.data.createdAt,
          legacyRequest: lqCheck.data as unknown as QuoteRequest,
        });
        continue;
      }
      return fail(
        ['Uno de los registros importados no corresponde a una cotización ni solicitud válida.'],
        Array.isArray(parsed) ? 'legacy-requests-array' : 'legacy-quotes-array'
      );
    }

    return validateAndSummarizeStores(
      {
        editorialDraft: null,
        studioConfig: currentStores?.studioConfig ?? createDefaultStudioLocalConfig(),
        requests,
        quotes,
        numberingConfig: currentStores?.numberingConfig ?? { ...DEFAULT_NUMBERING_CONFIG },
        quoteRevisions: syncQuoteRevisionHistoryRecords(quotes, []),
      },
      currentStores,
      quotes.length > 0 ? 'legacy-quotes-array' : 'legacy-requests-array',
      QUOTE_DOCUMENT_SCHEMA_VERSION,
      defaults,
      [
        'Se importó un archivo parcial (solo documentos comerciales/solicitudes); el borrador editorial actual no será alterado al fusionar.',
      ]
    );
  }

  return fail([
    'Formato de respaldo no reconocido. Selecciona un respaldo de GMT Studio o un paquete de migración V0.5.',
  ]);
}

export type BackupRestoreMode = 'merge' | 'replace';

/**
 * Aplica una restauración validada en memoria garantizando:
 * - No mutar nada si el preview es inválido.
 * - Preservar cotizaciones emitidas/congeladas y sus revisiones históricas cuando corresponda.
 */
export function applyAdminBackupRestore(
  currentStores: AdminBackupStoresSnapshot,
  preview: AdminBackupPreview,
  mode: BackupRestoreMode
): ApplyBackupRestoreResult {
  if (!preview.isValid || !preview.normalizedStores) {
    throw new Error('No se puede restaurar un respaldo inválido o no validado.');
  }

  const incoming = preview.normalizedStores;

  if (mode === 'replace') {
    // Incluso al reemplazar, conserva revisiones emitidas históricas que no vengan en el backup
    // si ya existían localmente y comparte el mismo internalId, fusionando su historial de revisiones.
    const preservedFrozen = new Map<string, FormalQuoteDocument>();
    for (const q of currentStores.quotes) {
      if (q.isFrozenSnapshot || q.status === 'issued') {
        preservedFrozen.set(q.internalId, q);
      }
    }

    const mergedQuoteList: FormalQuoteDocument[] = [...incoming.quotes];
    const incomingQuoteIds = new Set(incoming.quotes.map((q) => q.internalId));
    let preservedIssuedCount = 0;

    for (const frozen of preservedFrozen.values()) {
      if (!incomingQuoteIds.has(frozen.internalId)) {
        mergedQuoteList.push(frozen);
        preservedIssuedCount += 1;
      }
    }

    const mergedRevisions = syncQuoteRevisionHistoryRecords(
      mergedQuoteList,
      [...currentStores.quoteRevisions, ...incoming.quoteRevisions]
    );

    return {
      nextStores: {
        editorialDraft: incoming.editorialDraft ?? currentStores.editorialDraft,
        publishedBaseline: incoming.publishedBaseline ?? currentStores.publishedBaseline,
        studioConfig: incoming.studioConfig ?? currentStores.studioConfig,
        requests: incoming.requests,
        quotes: mergedQuoteList,
        numberingConfig: {
          ...incoming.numberingConfig,
          nextSequence: Math.max(
            incoming.numberingConfig.nextSequence,
            currentStores.numberingConfig.nextSequence
          ),
        },
        quoteRevisions: mergedRevisions,
      },
      appliedSummary: {
        restoredDraft: Boolean(incoming.editorialDraft),
        quotesTotal: mergedQuoteList.length,
        requestsTotal: incoming.requests.length,
        revisionRecordsTotal: mergedRevisions.length,
        preservedIssuedCount,
      },
    };
  }

  // Modo merge (conserva existentes y agrega nuevos; preserva siempre emitidos congelados)
  const quotesById = new Map<string, FormalQuoteDocument>();
  for (const existing of currentStores.quotes) {
    quotesById.set(existing.internalId, existing);
  }
  let preservedIssuedCount = 0;
  for (const nextDoc of incoming.quotes) {
    const existing = quotesById.get(nextDoc.internalId);
    if (!existing) {
      quotesById.set(nextDoc.internalId, nextDoc);
      continue;
    }
    if (existing.isFrozenSnapshot || existing.status === 'issued') {
      // Preserva instantánea emitida existente; solo suma revisiones nuevas si existen
      preservedIssuedCount += 1;
      const mergedRevs = [...existing.revisions];
      const existingRevNums = new Set(existing.revisions.map((r) => r.revisionNumber));
      for (const r of nextDoc.revisions) {
        if (!existingRevNums.has(r.revisionNumber)) {
          mergedRevs.push(r);
        }
      }
      quotesById.set(existing.internalId, {
        ...existing,
        revisions: mergedRevs.sort((a, b) => a.revisionNumber - b.revisionNumber),
      });
      continue;
    }
    // Si ninguno es congelado, conservar el más reciente
    const nextTime = Date.parse(nextDoc.updatedAt || nextDoc.createdAt) || 0;
    const prevTime = Date.parse(existing.updatedAt || existing.createdAt) || 0;
    if (nextTime >= prevTime) {
      quotesById.set(nextDoc.internalId, nextDoc);
    }
  }

  const requestsById = new Map<string, AdminTechnicalRequestRecord>();
  for (const req of currentStores.requests) {
    requestsById.set(req.id, req);
  }
  for (const nextReq of incoming.requests) {
    if (!requestsById.has(nextReq.id)) {
      requestsById.set(nextReq.id, nextReq);
    }
  }

  const mergedQuotes = Array.from(quotesById.values());
  const mergedRequests = Array.from(requestsById.values());
  const mergedRevisions = syncQuoteRevisionHistoryRecords(
    mergedQuotes,
    [...currentStores.quoteRevisions, ...incoming.quoteRevisions]
  );

  return {
    nextStores: {
      editorialDraft: incoming.editorialDraft ?? currentStores.editorialDraft,
      publishedBaseline: incoming.publishedBaseline ?? currentStores.publishedBaseline,
      studioConfig: incoming.studioConfig ?? currentStores.studioConfig,
      requests: mergedRequests,
      quotes: mergedQuotes,
      numberingConfig: {
        ...currentStores.numberingConfig,
        nextSequence: Math.max(
          currentStores.numberingConfig.nextSequence,
          incoming.numberingConfig.nextSequence
        ),
      },
      quoteRevisions: mergedRevisions,
    },
    appliedSummary: {
      restoredDraft: Boolean(incoming.editorialDraft),
      quotesTotal: mergedQuotes.length,
      requestsTotal: mergedRequests.length,
      revisionRecordsTotal: mergedRevisions.length,
      preservedIssuedCount,
    },
  };
}

export function buildV05OriginExportSnippet(): string {
  return `(function exportGmtV05(){
  var keys = [
    'gmt_site_content_dev_v5',
    'gmt_site_content_dev_v4',
    'gmt_site_content_dev_v3',
    'gmt_admin_quotes_dev_v1',
    'gmt_quote_numbering_dev_v1',
    'gmt_quote_requests_v1'
  ];
  var payload = {
    sourceFormat: 'gmt-v05-origin-recovery',
    origin: window.location.origin,
    exportedAt: new Date().toISOString()
  };
  keys.forEach(function(k){
    var raw = localStorage.getItem(k);
    if (raw) { try { payload[k] = JSON.parse(raw); } catch(e) { payload[k] = raw; } }
  });
  var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'gmt-v05-migracion-' + new Date().toISOString().slice(0,10) + '.json';
  a.click();
})();`;
}
