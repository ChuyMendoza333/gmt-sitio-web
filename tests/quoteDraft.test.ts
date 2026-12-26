import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CONTENT_SCHEMA_VERSION,
  LEGACY_QUOTE_DRAFT_V1_KEY,
  LEGACY_QUOTE_DRAFT_V2_KEY,
  QUOTE_DRAFT_SCHEMA_VERSION,
  QUOTE_DRAFT_STORAGE_KEY,
  evaluateDraftIssues,
  normalizeSiteContent,
  resolveQuoteCart,
  updateDraftCartEntryConfiguration,
} from '@gmt/core';
import {
  clearQuoteDraftStorage,
  loadQuoteDraft,
  saveQuoteDraft,
} from '@gmt/core/browser';
import { GMT_CONTENT_DEFAULTS } from '@gmt/content';
import type { CatalogItem, QuoteDraftCartEntry, ServiceItem } from '@gmt/core';

class MemoryStorage {
  private map = new Map<string, string>();
  public throwOnGet = false;
  public throwOnSet = false;
  public throwOnRemove = false;

  getItem(key: string): string | null {
    if (this.throwOnGet) throw new Error('SecurityError');
    return this.map.has(key) ? this.map.get(key)! : null;
  }
  setItem(key: string, value: string): void {
    if (this.throwOnSet) throw new Error('QuotaExceededError');
    this.map.set(key, value);
  }
  removeItem(key: string): void {
    if (this.throwOnRemove) throw new Error('SecurityError');
    this.map.delete(key);
  }
  clear(): void {
    this.map.clear();
  }
}

const sampleServices: ServiceItem[] = [
  {
    id: 'srv-auto',
    slug: 'auto',
    index: '01',
    title: 'Automatización industrial',
    summary: '',
    deliverables: [],
    typicalDuration: '4 semanas',
    indicativeRateMXN: 85000,
    status: 'published',
  },
];

const sampleCatalog: CatalogItem[] = [
  {
    id: 'cat-banda',
    slug: 'banda-modular',
    sku: 'GMT-TR-100',
    name: 'Banda modular',
    category: 'Transporte',
    description: '',
    basePriceMXN: 42500,
    leadTimeWeeks: 4,
    unit: 'pza',
    available: true,
    publicationStatus: 'published',
    specs: [],
    imageUrl: '',
    variants: [
      { id: 'var-1m', sku: 'GMT-TR-100-1M', name: '1 metro', attributes: { largo: '1 m' }, priceMXN: 42500, order: 1 },
      { id: 'var-2m', sku: 'GMT-TR-100-2M', name: '2 metros', attributes: { largo: '2 m' }, priceMXN: 51000, order: 2 },
    ],
  },
  {
    id: 'cat-tablero',
    slug: 'tablero-config',
    sku: 'GMT-TC-200',
    name: 'Tablero configurable',
    category: 'Tableros',
    description: '',
    basePriceMXN: 30000,
    leadTimeWeeks: 5,
    unit: 'pza',
    available: true,
    publicationStatus: 'published',
    specs: [],
    imageUrl: '',
    configuration: {
      version: 1,
      parameters: [
        {
          id: 'voltage',
          name: 'Tensión',
          type: 'single_select',
          required: true,
          group: 'Eléctrico',
          order: 1,
          options: [
            { id: 'v220', value: '220V', label: '220 VCA', fixedAdjustment: 0 },
            { id: 'v440', value: '440V', label: '440 VCA', fixedAdjustment: 5000 },
          ],
        },
        {
          id: 'mode',
          name: 'Modo',
          type: 'single_select',
          required: false,
          group: 'Control',
          order: 2,
          options: [
            { id: 'm-std', value: 'std', label: 'Estándar' },
            { id: 'm-plc', value: 'plc', label: 'Con PLC', requiresEngineeringReview: true },
          ],
        },
      ],
      rules: [],
    },
  },
];

describe('quoteDraft y migraciones — persistencia sin pérdida silenciosa ni PII', () => {
  let storage: MemoryStorage;

  beforeEach(() => {
    storage = new MemoryStorage();
    vi.stubGlobal('window', { localStorage: storage });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('guarda y recupera borrador v3 sin almacenar datos personales', () => {
    const saveRes = saveQuoteDraft(
      [{ serviceId: 'srv-auto', priceSnapshotMXN: 85000, titleSnapshot: 'Automatización industrial' }],
      [
        {
          catalogId: 'cat-banda',
          variantId: 'var-1m',
          lineKey: 'cat-banda|var:var-1m',
          quantity: 2,
          priceSnapshotMXN: 42500,
        },
      ]
    );
    expect(saveRes).toEqual({ ok: true });

    const persistedRaw = storage.getItem(QUOTE_DRAFT_STORAGE_KEY)!;
    const parsed = JSON.parse(persistedRaw);
    expect(parsed.schemaVersion).toBe(QUOTE_DRAFT_SCHEMA_VERSION);
    expect(parsed).not.toHaveProperty('clientName');
    expect(parsed).not.toHaveProperty('email');
    expect(parsed).not.toHaveProperty('phone');
    expect(parsed).not.toHaveProperty('notes');

    const loaded = loadQuoteDraft(sampleServices, sampleCatalog);
    expect(loaded.storageError).toBeNull();
    expect(loaded.issues).toEqual([]);
    expect(loaded.cartItems).toHaveLength(1);
    expect(loaded.selectedServices).toHaveLength(1);
  });

  it('migra borradores v1 y v2 al esquema v3 y descarta prefillNotes (PII)', () => {
    storage.setItem(
      LEGACY_QUOTE_DRAFT_V1_KEY,
      JSON.stringify({
        selectedServices: ['Automatización industrial'],
        cartItems: [{ catalogId: 'cat-banda', quantity: 1, unitPriceMXN: 40000 }],
        prefillNotes: 'Juan Pérez - correo@empresa.mx',
      })
    );
    const v1 = loadQuoteDraft(sampleServices, sampleCatalog);
    expect(v1.migratedFromLegacy).toBe(true);
    expect(v1.selectedServices[0].serviceId).toBe('srv-auto');
    expect(v1.issues.some((i) => i.kind === 'draft_migrated')).toBe(true);
    expect(v1.issues.some((i) => i.kind === 'product_price_changed')).toBe(true);
    expect(storage.getItem(LEGACY_QUOTE_DRAFT_V1_KEY)).toBeNull();
    expect(storage.getItem(QUOTE_DRAFT_STORAGE_KEY)).not.toContain('Juan Pérez');

    // v2 con fallo al guardar mantiene la clave v2 intacta
    clearQuoteDraftStorage();
    storage.setItem(
      LEGACY_QUOTE_DRAFT_V2_KEY,
      JSON.stringify({
        schemaVersion: 2,
        selectedServices: [{ serviceId: 'srv-auto', priceSnapshotMXN: 85000 }],
        cartItems: [],
      })
    );
    storage.throwOnSet = true;
    const v2Fail = loadQuoteDraft(sampleServices, sampleCatalog);
    expect(v2Fail.migratedFromLegacy).toBe(true);
    expect(v2Fail.storageError).toBeTruthy();
    expect(storage.getItem(LEGACY_QUOTE_DRAFT_V2_KEY)).not.toBeNull();
  });

  it('conserva distintas configuraciones del mismo producto incluso sin lineKey explícita', () => {
    storage.setItem(
      QUOTE_DRAFT_STORAGE_KEY,
      JSON.stringify({
        schemaVersion: 3,
        selectedServices: [],
        cartItems: [
          {
            catalogId: 'cat-tablero',
            quantity: 1,
            priceSnapshotMXN: 30000,
            configurationValues: { voltage: '220V', mode: 'std' },
          },
          {
            catalogId: 'cat-tablero',
            quantity: 2,
            priceSnapshotMXN: 35000,
            configurationValues: { voltage: '440V', mode: 'std' },
          },
        ],
      })
    );
    const loaded = loadQuoteDraft(sampleServices, sampleCatalog);
    expect(loaded.cartItems).toHaveLength(2);
    expect(loaded.cartItems[0].lineKey).not.toBe(loaded.cartItems[1].lineKey);
  });

  it('detecta productos eliminados, variantes eliminadas, opciones eliminadas, cambios de reglas y cambios de precio sin borrar silenciosamente', () => {
    const entries: QuoteDraftCartEntry[] = [
      {
        catalogId: 'cat-eliminado',
        lineKey: 'cat-eliminado',
        quantity: 1,
        nameSnapshot: 'Equipo antiguo',
      },
      {
        catalogId: 'cat-banda',
        variantId: 'var-borrada',
        variantLabelSnapshot: '3 metros',
        lineKey: 'cat-banda|var:var-borrada',
        quantity: 1,
        priceSnapshotMXN: 55000,
      },
      {
        catalogId: 'cat-tablero',
        lineKey: 'cfg-opt-and-price',
        quantity: 1,
        priceSnapshotMXN: 31000, // cambió vs 35000
        requiresEngineeringReview: false, // ahora mode=plc exige revisión
        configurationValues: {
          voltage: '440V',
          mode: 'plc',
          removed_param: 'legacy',
        },
      },
      {
        catalogId: 'cat-tablero',
        lineKey: 'cfg-opt-removed',
        quantity: 1,
        priceSnapshotMXN: 30000,
        configurationValues: {
          voltage: '660V', // opción eliminada
        },
      },
    ];

    const issues = evaluateDraftIssues([], entries, sampleServices, sampleCatalog);
    expect(issues.some((i) => i.kind === 'product_removed' && i.itemId === 'cat-eliminado')).toBe(true);
    expect(issues.some((i) => i.kind === 'variant_removed' && i.itemId === 'cat-banda')).toBe(true);
    expect(issues.some((i) => i.kind === 'configuration_option_removed')).toBe(true);
    expect(issues.some((i) => i.kind === 'configuration_rules_changed')).toBe(true);
    expect(issues.some((i) => i.kind === 'product_price_changed' && i.itemId === 'cat-tablero')).toBe(true);

    // Ninguna entrada es eliminada al resolver
    const resolved = resolveQuoteCart(entries, sampleCatalog);
    expect(resolved).toHaveLength(4);
    expect(resolved[1].isRemoved).toBe(true);
    expect(resolved[1].unitPriceMXN).toBeNull();
    expect(resolved[2].configurationValues?.removed_param).toBe('legacy');
  });

  it('edita una configuración existente de manera inmutable sin afectar configuraciones hermanas', () => {
    const original: QuoteDraftCartEntry[] = [
      {
        catalogId: 'cat-tablero',
        lineKey: 'cat-tablero|cfg:[["voltage","220V"]]',
        quantity: 1,
        configurationValues: { voltage: '220V' },
      },
      {
        catalogId: 'cat-tablero',
        lineKey: 'cat-tablero|cfg:[["voltage","440V"]]',
        quantity: 3,
        configurationValues: { voltage: '440V' },
      },
    ];

    const edited = updateDraftCartEntryConfiguration(original, original[0].lineKey!, {
      configurationValues: { voltage: '220V', mode: 'plc' },
      requiresEngineeringReview: true,
      quantity: 2,
    });
    expect(edited).toHaveLength(2);
    expect(edited[0].quantity).toBe(2);
    expect(edited[0].configurationValues).toEqual({ voltage: '220V', mode: 'plc' });
    expect(edited[1]).toEqual(original[1]); // intacta
    expect(original[0].quantity).toBe(1); // original no mutado

    // Si la edición colisiona con una línea hermana, suma cantidades
    const merged = updateDraftCartEntryConfiguration(original, original[0].lineKey!, {
      configurationValues: { voltage: '440V' },
      quantity: 2,
    });
    expect(merged).toHaveLength(1);
    expect(merged[0].quantity).toBe(5);
  });

  it('maneja datos corruptos y fallos de almacenamiento sin lanzar excepciones', () => {
    storage.setItem(QUOTE_DRAFT_STORAGE_KEY, '{json-corrupto');
    const corrupt = loadQuoteDraft(sampleServices, sampleCatalog);
    expect(corrupt.issues[0].kind).toBe('draft_invalid');
    expect(corrupt.storageError).toBeTruthy();

    storage.setItem(QUOTE_DRAFT_STORAGE_KEY, JSON.stringify({ schemaVersion: 99, cartItems: [] }));
    const wrongVersion = loadQuoteDraft(sampleServices, sampleCatalog);
    expect(wrongVersion.issues[0].kind).toBe('draft_invalid');

    storage.setItem(
      QUOTE_DRAFT_STORAGE_KEY,
      JSON.stringify({
        schemaVersion: 3,
        selectedServices: [{ serviceId: '' }],
        cartItems: [
          { catalogId: 'cat-banda', quantity: -2 },
          { catalogId: 'cat-banda', quantity: 1, configurationValues: { power: Number.POSITIVE_INFINITY } },
        ],
      })
    );
    const malformed = loadQuoteDraft(sampleServices, sampleCatalog);
    expect(malformed.issues.some((i) => i.kind === 'draft_invalid')).toBe(true);
    expect(malformed.cartItems).toHaveLength(1);
    expect(malformed.cartItems[0].configurationValues).toEqual({});

    storage.throwOnGet = true;
    expect(loadQuoteDraft(sampleServices, sampleCatalog).storageError).toBeTruthy();
    storage.throwOnSet = true;
    expect(saveQuoteDraft([], []).ok).toBe(false);
    storage.throwOnRemove = true;
    expect(clearQuoteDraftStorage().ok).toBe(false);
  });

  it('migra contenido del sitio (normalizeSiteContent) desde versiones previas a v5', () => {
    const migrated = normalizeSiteContent({
      schemaVersion: 2,
      services: sampleServices,
      projects: [],
      catalog: [
        {
          id: 'cat-legacy',
          slug: 'legacy',
          sku: 'LEG-1',
          name: 'Producto legacy',
          category: 'General',
          description: '',
          basePriceMXN: null,
          leadTimeWeeks: 2,
          unit: 'pza',
          available: true,
          specs: [],
          imageUrl: '',
        },
      ],
    }, GMT_CONTENT_DEFAULTS);
    expect(migrated.content.schemaVersion).toBe(CONTENT_SCHEMA_VERSION);
    expect(migrated.content.catalog[0].modality).toBe('standard');
    expect(migrated.content.catalog[0].publicationStatus).toBe('published');
    expect((migrated.content.catalogCategories ?? []).length).toBeGreaterThanOrEqual(10);
  });
});
