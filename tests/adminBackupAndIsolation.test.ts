import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { DEFAULT_SITE_CONTENT, GMT_CONTENT_DEFAULTS } from '@gmt/content';
import {
  DEFAULT_NUMBERING_CONFIG,
  createFormalQuoteFromRequest,
  createQuoteRevision,
  issueFormalQuote,
  type SiteContent,
  type StoragePort,
} from '@gmt/core';
import {
  STUDIO_STORE_KEYS,
  applyAdminBackupRestore,
  compareSiteContent,
  createAdminBackupArchive,
  createDefaultStudioLocalConfig,
  inspectAndValidateAdminBackup,
  loadQuoteRevisionsFromStorage,
  loadStudioLocalConfigFromStorage,
  loadTechnicalRequestsFromStorage,
  saveQuoteRevisionsToStorage,
  saveStudioLocalConfigToStorage,
  saveTechnicalRequestsToStorage,
  syncQuoteRevisionHistoryRecords,
  type AdminBackupStoresSnapshot,
} from '@gmt/core/studio';

class MemoryStorage implements StoragePort {
  private readonly store = new Map<string, string>();
  public throwOnSet = false;

  getItem(key: string): string | null {
    return this.store.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    if (this.throwOnSet) {
      throw new Error('QuotaExceededError');
    }
    this.store.set(key, value);
  }

  removeItem(key: string): void {
    this.store.delete(key);
  }
}

function buildSampleStores(): AdminBackupStoresSnapshot {
  const draft = JSON.parse(JSON.stringify(DEFAULT_SITE_CONTENT)) as SiteContent;
  draft.company.tagline = 'Borrador editorial modificado en Studio';

  const quoteDraft = createFormalQuoteFromRequest({
    folio: 'GMT-COT-2026-0001',
    company: draft.company,
    currency: 'MXN',
    client: {
      clientName: 'Ing. Laura Méndez',
      company: 'Industrias del Bajío S.A.',
      email: 'laura@bajio.example',
      phone: '4441234567',
      sector: 'Automotriz',
      urgency: 'Estándar',
    },
    lines: [
      {
        id: 'line-1',
        lineKey: 'srv:srv-1',
        kind: 'service',
        sourceId: draft.services[0].id,
        title: draft.services[0].title,
        quantity: 1,
        currency: 'MXN',
        unitPrice: 45000,
        priceSource: 'service',
      },
    ],
  });

  const issuedQuote = issueFormalQuote(quoteDraft, 'Emisión comercial inicial');

  return {
    editorialDraft: draft,
    studioConfig: createDefaultStudioLocalConfig(),
    requests: [
      {
        id: 'req-001',
        reference: 'SOL-2026-01',
        sourceKind: 'legacy_quote_request',
        importedAt: '2026-04-01T10:00:00.000Z',
        legacyRequest: {
          id: 'req-001',
          createdAt: '2026-04-01T10:00:00.000Z',
          folio: 'SOL-2026-01',
          clientName: 'Carlos Ruiz',
          company: 'Plásticos Centro',
          email: 'carlos@plasticos.example',
          phone: '4440000000',
          sector: 'Empaque',
          urgency: 'Estándar (6–10 semanas)',
          selectedServiceIds: [draft.services[0].id],
          selectedServices: [draft.services[0].title],
          cartItems: [],
          notes: 'Solicitud técnica de prueba',
          estimatedTotalMXN: 45000,
          hasCustomPricingItems: false,
          status: 'Nueva',
        },
      },
    ],
    quotes: [issuedQuote],
    numberingConfig: { ...DEFAULT_NUMBERING_CONFIG, nextSequence: 2 },
    quoteRevisions: syncQuoteRevisionHistoryRecords([issuedQuote], []),
  };
}

describe('Comparación editorial, respaldos separados, migración V0.5 y aislamiento', () => {
  it('compara contenido publicado vs borrador detectando cambios por sección e ID', () => {
    const published = JSON.parse(JSON.stringify(DEFAULT_SITE_CONTENT)) as SiteContent;
    const draft = JSON.parse(JSON.stringify(DEFAULT_SITE_CONTENT)) as SiteContent;

    draft.company.tagline = 'Nuevo eslogan en borrador';
    draft.services[0].title = 'Servicio modificado en borrador';
    draft.gallery.push({
      id: 'gal-nuevo',
      title: 'Nueva fotografía técnica',
      category: 'Diseño CAD',
      caption: 'Ensamble CAD',
      year: '2026',
      imageUrl: '/images/nueva.jpg',
    });

    const diff = compareSiteContent(published, draft);
    expect(diff.hasPendingChanges).toBe(true);
    expect(diff.totalModified).toBe(2);
    expect(diff.totalAdded).toBe(1);
    expect(diff.totalRemoved).toBe(0);
    expect(diff.totalChanged).toBe(3);
  });

  it('separa la persistencia en almacenes independientes y reporta fallos de almacenamiento', () => {
    const storage = new MemoryStorage();
    const stores = buildSampleStores();

    expect(saveStudioLocalConfigToStorage(storage, stores.studioConfig!).ok).toBe(true);
    expect(saveTechnicalRequestsToStorage(storage, stores.requests).ok).toBe(true);
    expect(saveQuoteRevisionsToStorage(storage, stores.quoteRevisions).ok).toBe(true);

    expect(storage.getItem(STUDIO_STORE_KEYS.localConfig)).not.toBeNull();
    expect(storage.getItem(STUDIO_STORE_KEYS.requests)).not.toBeNull();
    expect(storage.getItem(STUDIO_STORE_KEYS.quoteRevisions)).not.toBeNull();

    expect(loadStudioLocalConfigFromStorage(storage).error).toBeNull();
    expect(loadTechnicalRequestsFromStorage(storage).requests).toHaveLength(1);
    expect(loadQuoteRevisionsFromStorage(storage).records).toHaveLength(1);

    storage.throwOnSet = true;
    const failConfig = saveStudioLocalConfigToStorage(storage, stores.studioConfig!);
    const failRequests = saveTechnicalRequestsToStorage(storage, stores.requests);
    const failRevisions = saveQuoteRevisionsToStorage(storage, stores.quoteRevisions);

    expect(failConfig.ok).toBe(false);
    expect(failRequests.ok).toBe(false);
    expect(failRevisions.ok).toBe(false);
  });

  it('exporta, inspecciona y restaura respaldos versionados preservando cotizaciones emitidas y revisiones', () => {
    const currentStores = buildSampleStores();
    const originalIssuedQuote = currentStores.quotes[0];

    // Crea un respaldo con una nueva cotización en revisión 2 y otra nueva solicitud
    const nextRev = createQuoteRevision(originalIssuedQuote, 'Ajuste de alcance');
    const incomingStores: AdminBackupStoresSnapshot = {
      ...buildSampleStores(),
      quotes: [nextRev],
      requests: [
        ...currentStores.requests,
        {
          id: 'req-002',
          reference: 'SOL-2026-02',
          sourceKind: 'legacy_quote_request',
          importedAt: '2026-04-02T12:00:00.000Z',
          legacyRequest: {
            ...currentStores.requests[0].legacyRequest!,
            id: 'req-002',
            folio: 'SOL-2026-02',
          },
        },
      ],
    };

    const archive = createAdminBackupArchive(incomingStores, {
      appVersion: '0.5.0',
      origin: 'http://127.0.0.1:3001',
      notes: 'Respaldo integral de prueba',
    });

    const preview = inspectAndValidateAdminBackup(
      JSON.stringify(archive),
      currentStores,
      GMT_CONTENT_DEFAULTS
    );
    expect(preview.isValid).toBe(true);
    expect(preview.sourceFormat).toBe('gmt-studio-admin-backup-v1');
    expect(preview.counts.quotes).toBe(1);
    expect(preview.counts.requests).toBe(2);
    expect(preview.duplicates.existingQuoteCollisions).toContain(originalIssuedQuote.internalId);

    const merged = applyAdminBackupRestore(currentStores, preview, 'merge');
    expect(merged.appliedSummary.preservedIssuedCount).toBe(1);
    expect(merged.nextStores.requests).toHaveLength(2);
    // La cotización emitida congelada conserva su estado issued y suma la revisión histórica
    const resultingQuote = merged.nextStores.quotes.find(
      (q) => q.internalId === originalIssuedQuote.internalId
    );
    expect(resultingQuote?.isFrozenSnapshot).toBe(true);
    expect(resultingQuote?.revisions.length).toBeGreaterThanOrEqual(1);
  });

  it('rechaza respaldos corruptos, con versión incompatible, duplicados o __proto__ sin destruir datos actuales', () => {
    const currentStores = buildSampleStores();

    const invalidJsonPreview = inspectAndValidateAdminBackup(
      '{ json corrupto',
      currentStores,
      GMT_CONTENT_DEFAULTS
    );
    expect(invalidJsonPreview.isValid).toBe(false);
    expect(() => applyAdminBackupRestore(currentStores, invalidJsonPreview, 'replace')).toThrow();

    const badVersion = createAdminBackupArchive(currentStores);
    const badVersionPreview = inspectAndValidateAdminBackup(
      { ...badVersion, schemaVersion: 99 },
      currentStores,
      GMT_CONTENT_DEFAULTS
    );
    expect(badVersionPreview.isValid).toBe(false);

    const protoPayload = JSON.parse(
      `{"backupFormat":"gmt-studio-admin-backup","schemaVersion":1,"__proto__":{"polluted":true}}`
    ) as unknown;
    const protoPreview = inspectAndValidateAdminBackup(
      protoPayload,
      currentStores,
      GMT_CONTENT_DEFAULTS
    );
    expect(protoPreview.isValid).toBe(false);

    // Duplicados internos en respaldo
    const dupArchive = createAdminBackupArchive(currentStores);
    dupArchive.stores.quotes.push({ ...dupArchive.stores.quotes[0] });
    const dupPreview = inspectAndValidateAdminBackup(
      dupArchive,
      currentStores,
      GMT_CONTENT_DEFAULTS
    );
    expect(dupPreview.isValid).toBe(false);
    expect(dupPreview.duplicates.quoteInternalIds).toContain(currentStores.quotes[0].internalId);
  });

  it('soporta importación explícita de recuperación desde origen V0.5', () => {
    const stores = buildSampleStores();
    const v05Dump = {
      sourceFormat: 'gmt-v05-origin-recovery',
      origin: 'http://localhost:3000',
      exportedAt: '2026-04-05T09:00:00.000Z',
      gmt_site_content_dev_v5: stores.editorialDraft,
      gmt_admin_quotes_dev_v1: {
        schemaVersion: 1,
        documents: stores.quotes,
        updatedAt: '2026-04-05T09:00:00.000Z',
      },
      gmt_quote_numbering_dev_v1: stores.numberingConfig,
      gmt_quote_requests_v1: [stores.requests[0].legacyRequest],
    };

    const preview = inspectAndValidateAdminBackup(
      v05Dump,
      undefined,
      GMT_CONTENT_DEFAULTS
    );
    expect(preview.isValid).toBe(true);
    expect(preview.sourceFormat).toBe('gmt-v05-origin-export');
    expect(preview.counts.hasEditorialDraft).toBe(true);
    expect(preview.counts.quotes).toBe(1);
    expect(preview.counts.requests).toBe(1);
  });

  it('verifica separación estricta entre @gmt/web, @gmt/content y almacenes administrativos de @gmt/studio', () => {
    const rootDir = path.resolve(import.meta.dirname, '..');

    // 1. @gmt/content/src/site-content.json no contiene claves privadas de cotizaciones o clientes
    const siteContentRaw = JSON.parse(
      fs.readFileSync(path.join(rootDir, 'packages/content/src/site-content.json'), 'utf8')
    ) as Record<string, unknown>;
    for (const privateKey of ['adminQuotes', 'adminBackups', 'quoteRequests', 'clients', 'revisions']) {
      expect(privateKey in siteContentRaw).toBe(false);
    }

    // 2. Ningún archivo de apps/web/src importa @gmt/studio ni @gmt/core/studio-browser
    const webSrcDir = path.join(rootDir, 'apps/web/src');
    const stack = [webSrcDir];
    const webFiles: string[] = [];
    while (stack.length > 0) {
      const dir = stack.pop()!;
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          stack.push(full);
        } else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) {
          webFiles.push(full);
        }
      }
    }

    for (const file of webFiles) {
      const code = fs.readFileSync(file, 'utf8');
      expect(code).not.toContain('@gmt/studio');
      expect(code).not.toContain('@gmt/core/studio');
      expect(code).not.toContain('@gmt/core/studio-browser');
      expect(code).not.toContain('gmt-studio-admin-backup');
    }
  });
});
