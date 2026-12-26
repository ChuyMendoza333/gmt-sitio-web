import { describe, expect, it } from 'vitest';
import {
  DEFAULT_NUMBERING_CONFIG,
  QUOTE_CALCULATION_ORDER,
  allocateNextFolio,
  buildMailtoUrl,
  buildQuoteLinesFromBuilder,
  buildWhatsAppMessage,
  buildWhatsAppUrl,
  calculateQuoteTotals,
  consolidateQuoteLines,
  createEmptyCommercialConditions,
  createFormalQuoteFromRequest,
  createQuoteRevision,
  createTechnicalRequestDocument,
  detectQuoteCatalogIncompatibilities,
  duplicateQuoteLine,
  findDuplicateFolios,
  formatLocalFolio,
  formatRevisionLabel,
  issueFormalQuote,
  migrateLegacyQuoteRequestToLines,
  validateFormalQuoteReadiness,
  validateImportedQuoteJson,
} from '@gmt/core';
import type {
  CatalogItem,
  CompanyInfo,
  QuoteLineItem,
  QuoteRequest,
  ServiceItem,
} from '@gmt/core';

const TEST_COMPANY: CompanyInfo = {
  legalName: 'General de Maquinaria Tecnoindustrial, S.A. de C.V.',
  shortName: 'GMT',
  tagline: 'Ingeniería industrial',
  heroTitle: 'GMT',
  heroSubtitle: 'Soluciones industriales',
  email: 'ventas@gmt-test.example',
  phone: '+52 33 0000 0000',
  whatsapp: '523300000000',
  city: 'Guadalajara',
  country: 'México',
  schedule: 'L-V',
  githubRepoHint: '',
  cloudflareHint: '',
  seoTitle: 'GMT',
  seoDescription: 'GMT',
  adminPin: '',
};

function makeLine(overrides: Partial<QuoteLineItem> = {}): QuoteLineItem {
  return {
    id: overrides.id ?? 'line-1',
    lineKey: overrides.lineKey ?? 'product:prod-1',
    kind: overrides.kind ?? 'product',
    sourceId: overrides.sourceId,
    variantId: overrides.variantId,
    variantLabel: overrides.variantLabel,
    sku: overrides.sku,
    title: overrides.title ?? 'Equipo industrial',
    quantity: overrides.quantity ?? 1,
    currency: overrides.currency ?? 'MXN',
    unitPrice: overrides.unitPrice !== undefined ? overrides.unitPrice : 1000,
    priceSource: overrides.priceSource ?? 'catalog',
    discount: overrides.discount,
    configurationValues: overrides.configurationValues,
    configurationSummary: overrides.configurationSummary,
    requiresEngineeringReview: overrides.requiresEngineeringReview,
    isTaxable: overrides.isTaxable ?? true,
  };
}

describe('GMT Quote Engine — V0.5.0', () => {
  it('expone el orden explícito de cálculo', () => {
    expect(QUOTE_CALCULATION_ORDER).toEqual([
      'line_gross_subtotal',
      'line_discount',
      'known_subtotal',
      'global_discount',
      'additional_costs',
      'tax',
      'total',
      'advance_and_balance',
    ]);
  });

  it('consolida líneas idénticas y preserva configuraciones distintas del mismo producto', () => {
    const a1 = makeLine({ id: 'a1', lineKey: 'prod:1|v:a', quantity: 2, unitPrice: 500 });
    const a2 = makeLine({ id: 'a2', lineKey: 'prod:1|v:a', quantity: 3, unitPrice: 500 });
    const b1 = makeLine({ id: 'b1', lineKey: 'prod:1|v:b', quantity: 1, unitPrice: 750 });

    const consolidated = consolidateQuoteLines([a1, a2, b1]);
    expect(consolidated).toHaveLength(2);
    expect(consolidated[0].quantity).toBe(5);
    expect(consolidated[1].quantity).toBe(1);
    expect(consolidated[1].unitPrice).toBe(750);
  });

  it('duplica una partida generando id y lineKey independientes', () => {
    const original = makeLine({
      id: 'orig-1',
      lineKey: 'product:tab-1|cfg:abc',
      configurationValues: { tension: '220V' },
      configurationSummary: [{ label: 'Tensión', value: '220V' }],
    });
    const copy = duplicateQuoteLine(original);

    expect(copy.id).not.toBe(original.id);
    expect(copy.lineKey).not.toBe(original.lineKey);
    expect(copy.configurationValues).toEqual(original.configurationValues);
    // Mutar la copia no afecta la original
    copy.configurationValues!.tension = '440V';
    expect(original.configurationValues!.tension).toBe('220V');
  });

  it('distingue estrictamente null (precio pendiente) de 0 (cero explícitamente autorizado)', () => {
    const totals = calculateQuoteTotals({
      lines: [
        makeLine({ id: 'p-known', unitPrice: 1200, quantity: 1 }),
        makeLine({ id: 'p-zero', unitPrice: 0, quantity: 2, priceSource: 'manual_authorized' }),
        makeLine({ id: 'p-null', unitPrice: null, quantity: 1, priceSource: 'pending' }),
      ],
      conditions: createEmptyCommercialConditions('MXN'),
    });

    expect(totals.knownSubtotalMinor).toBe(120_000);
    expect(totals.hasPendingPrices).toBe(true);
    expect(totals.pendingLineIds).toEqual(['p-null']);
    expect(totals.isDefinitive).toBe(false);

    const zeroBreakdown = totals.lineBreakdowns.find((b) => b.lineId === 'p-zero');
    expect(zeroBreakdown?.isPendingPrice).toBe(false);
    expect(zeroBreakdown?.netSubtotalMinor).toBe(0);

    const nullBreakdown = totals.lineBreakdowns.find((b) => b.lineId === 'p-null');
    expect(nullBreakdown?.isPendingPrice).toBe(true);
    expect(nullBreakdown?.netSubtotalMinor).toBeNull();
  });

  it('calcula descuentos por partida y global con acotación y rechazo de negativos', () => {
    const totals = calculateQuoteTotals({
      lines: [
        makeLine({
          id: 'l1',
          unitPrice: 1000,
          quantity: 2,
          discount: { mode: 'percent', value: 10 }, // -200 => 1800
        }),
        makeLine({
          id: 'l2',
          unitPrice: 500,
          quantity: 1,
          discount: { mode: 'fixed', value: 9999 }, // acotado a 500 => 0
        }),
      ],
      globalDiscount: { mode: 'fixed', value: 300 }, // 1800 - 300 => 1500
      conditions: { ...createEmptyCommercialConditions('MXN'), taxRatePercent: 16 },
    });

    expect(totals.linesDiscountMinor).toBe(70_000);
    expect(totals.knownSubtotalMinor).toBe(180_000);
    expect(totals.globalDiscountMinor).toBe(30_000);
    expect(totals.taxableBaseMinor).toBe(150_000);
    expect(totals.taxAmountMinor).toBe(24_000);
    expect(totals.totalMinor).toBe(174_000);

    const invalid = calculateQuoteTotals({
      lines: [
        makeLine({
          id: 'bad',
          unitPrice: 100,
          discount: { mode: 'fixed', value: -50 },
        }),
      ],
      conditions: createEmptyCommercialConditions('MXN'),
    });
    expect(invalid.invalidValueReasons.length).toBeGreaterThan(0);
    expect(invalid.isDefinitive).toBe(false);
  });

  it('no impone impuestos ni anticipos por defecto y respeta base gravable/no gravable', () => {
    const noTax = calculateQuoteTotals({
      lines: [makeLine({ unitPrice: 1000 })],
      conditions: createEmptyCommercialConditions('MXN'),
    });
    expect(noTax.taxRatePercent).toBeNull();
    expect(noTax.taxAmountMinor).toBeNull();
    expect(noTax.advancePercent).toBeNull();
    expect(noTax.advanceAmountMinor).toBeNull();
    expect(noTax.balanceAmountMinor).toBeNull();
    expect(noTax.totalMinor).toBe(100_000);

    const withTaxAndAdvance = calculateQuoteTotals({
      lines: [
        makeLine({ id: 'taxable', unitPrice: 1000, isTaxable: true }),
        makeLine({ id: 'exempt', unitPrice: 500, isTaxable: false }),
      ],
      additionalCosts: [{ id: 'c1', label: 'Flete', amount: 200, isTaxable: true }],
      conditions: {
        currency: 'MXN',
        taxRatePercent: 16,
        advancePercent: 50,
        validityDays: 15,
      },
    });
    // Base gravable: 1000 + 200 = 1200 => IVA 16% = 192
    // Total: 1000 + 500 + 200 + 192 = 1892
    expect(withTaxAndAdvance.taxableBaseMinor).toBe(120_000);
    expect(withTaxAndAdvance.taxAmountMinor).toBe(19_200);
    expect(withTaxAndAdvance.totalMinor).toBe(189_200);
    expect(withTaxAndAdvance.advanceAmountMinor).toBe(94_600);
    expect(withTaxAndAdvance.balanceAmountMinor).toBe(94_600);
  });

  it('mantiene exactitud en centavos para redondeos clásicos (0.1 + 0.2 y 19.99 * 3)', () => {
    const totals = calculateQuoteTotals({
      lines: [
        makeLine({ id: 'd1', unitPrice: 0.1, quantity: 1 }),
        makeLine({ id: 'd2', unitPrice: 0.2, quantity: 1 }),
        makeLine({ id: 'd3', unitPrice: 19.99, quantity: 3 }),
      ],
      conditions: createEmptyCommercialConditions('MXN'),
    });
    expect(totals.knownSubtotalMinor).toBe(30 + 5997);
    expect(totals.total).toBe(60.27);
  });

  it('rechaza mezcla de monedas sin conversión implícita', () => {
    const totals = calculateQuoteTotals({
      lines: [
        makeLine({ id: 'mxn', currency: 'MXN', unitPrice: 1000 }),
        makeLine({ id: 'usd', currency: 'USD', unitPrice: 100 }),
      ],
      conditions: createEmptyCommercialConditions('MXN'),
    });
    expect(totals.hasCurrencyMismatch).toBe(true);
    expect(totals.currencyMismatchReasons).toHaveLength(1);
    expect(totals.knownSubtotalMinor).toBe(100_000);
    expect(totals.isDefinitive).toBe(false);
  });

  it('formatea, asigna folios locales sin colisión y detecta duplicados', () => {
    const formatted = formatLocalFolio(
      { ...DEFAULT_NUMBERING_CONFIG, prefix: 'gmt', separator: '/', padding: 5 },
      7,
      '2026-05-10'
    );
    expect(formatted).toBe('GMT/2026/00007');
    expect(formatRevisionLabel(2)).toBe('R2');

    const { folio, nextConfig } = allocateNextFolio(
      { ...DEFAULT_NUMBERING_CONFIG, nextSequence: 1 },
      [{ folio: 'GMT-COT-2026-0001' }],
      '2026-05-10'
    );
    expect(folio).toBe('GMT-COT-2026-0002');
    expect(nextConfig.nextSequence).toBe(3);

    const dups = findDuplicateFolios([
      { internalId: 'a', folio: 'GMT-COT-2026-0001' },
      { internalId: 'b', folio: 'gmt-cot-2026-0001' },
      { internalId: 'a', folio: 'GMT-COT-2026-0001' }, // misma identidad no es duplicado
    ]);
    expect(dups).toHaveLength(1);
    expect(dups[0].internalIds).toEqual(['a', 'b']);
  });

  it('emite instantáneas congeladas y crea revisiones sin sobrescribir la original', () => {
    const req = createTechnicalRequestDocument({
      lines: [makeLine({ id: 'l1', unitPrice: 2000, quantity: 2 })],
      client: { clientName: 'Ana Pérez', company: 'Planta Norte', email: 'ana@norte.example' },
    });
    const draft = createFormalQuoteFromRequest({
      folio: 'GMT-COT-2026-0010',
      company: TEST_COMPANY,
      request: req,
    });
    expect(draft.kind).toBe('formal_quote');
    expect(draft.isFrozenSnapshot).toBe(false);

    const readiness = validateFormalQuoteReadiness(draft);
    expect(readiness.canIssue).toBe(true);

    const issued = issueFormalQuote(draft, 'Emisión comercial inicial');
    expect(issued.status).toBe('issued');
    expect(issued.isFrozenSnapshot).toBe(true);
    expect(issued.revisions).toHaveLength(1);
    expect(issued.revisions[0].totals.totalMinor).toBe(400_000);

    const rev1 = createQuoteRevision(issued, 'Actualización de precio');
    expect(rev1.revisionNumber).toBe(1);
    expect(rev1.isFrozenSnapshot).toBe(false);
    expect(rev1.status).toBe('draft');
    rev1.lines[0].unitPrice = 3000;

    // La instantánea emitida permanece intacta
    expect(rev1.revisions[0].lines[0].unitPrice).toBe(2000);
    expect(rev1.revisions[0].totals.totalMinor).toBe(400_000);
    expect(issued.lines[0].unitPrice).toBe(2000);
  });

  it('mantiene inmutables las cotizaciones emitidas ante cambios posteriores de catálogo y detecta incompatibilidades', () => {
    const originalCatalog: CatalogItem[] = [
      {
        id: 'cat-1',
        slug: 'tablero-1',
        sku: 'GMT-TB-01',
        name: 'Tablero estándar',
        category: 'Tableros',
        description: 'Desc',
        specs: [],
        imageUrl: '',
        basePriceMXN: 10000,
        currency: 'MXN',
        leadTimeWeeks: 2,
        unit: 'pieza',
        available: true,
        publicationStatus: 'published',
      },
    ];
    const draft = createFormalQuoteFromRequest({
      folio: 'GMT-COT-2026-0020',
      company: TEST_COMPANY,
      client: { clientName: 'Luis', company: 'Industria X' },
      lines: [
        makeLine({
          id: 'l1',
          sourceId: 'cat-1',
          sku: 'GMT-TB-01',
          title: 'Tablero estándar',
          unitPrice: 10000,
          priceSource: 'catalog',
        }),
      ],
    });
    const issued = issueFormalQuote(draft, 'Emitida');

    const updatedCatalog: CatalogItem[] = [
      { ...originalCatalog[0], basePriceMXN: 15000 },
    ];
    const warnings = detectQuoteCatalogIncompatibilities(issued.lines, updatedCatalog, []);
    expect(warnings.length).toBeGreaterThan(0);
    expect(issued.lines[0].unitPrice).toBe(10000);
    expect(issued.revisions[0].totals.totalMinor).toBe(1_000_000);
  });

  it('migra solicitudes heredadas y líneas desde el cotizador respetando precios pendientes', () => {
    const legacy: QuoteRequest = {
      id: 'q-old',
      folio: 'GMT-2026-0001',
      createdAt: '2026-01-15T10:00:00.000Z',
      status: 'Nueva',
      clientName: 'Carlos',
      company: 'Taller Sur',
      email: 'c@sur.example',
      phone: '3300000000',
      sector: 'Metalmecánica',
      urgency: 'Estándar (6–10 semanas)',
      selectedServiceIds: ['srv-cad'],
      selectedServices: ['Diseño CAD 3D'],
      cartItems: [
        {
          catalogId: 'cat-9',
          sku: 'GMT-09',
          name: 'Transportador',
          quantity: 2,
          unitPriceMXN: null,
        },
      ],
      notes: 'Requerimiento legado',
      estimatedTotalMXN: 0,
      hasCustomPricingItems: true,
    };
    const migrated = migrateLegacyQuoteRequestToLines(legacy);
    expect(migrated).toHaveLength(2);
    expect(migrated[0].kind).toBe('service');
    expect(migrated[0].unitPrice).toBeNull();
    expect(migrated[1].kind).toBe('product');
    expect(migrated[1].unitPrice).toBeNull();
    expect(migrated[1].quantity).toBe(2);

    const services: ServiceItem[] = [
      {
        id: 'srv-cad',
        slug: 'diseno-cad',
        index: '01',
        title: 'Diseño CAD 3D',
        summary: 'Modelado',
        scope: [],
        deliverables: [],
        typicalDuration: '2 semanas',
        indicativeRateMXN: 0,
      },
    ];
    const built = buildQuoteLinesFromBuilder({
      selectedServices: [
        {
          serviceId: 'srv-cad',
          index: '01',
          title: 'Diseño CAD 3D',
          indicativeRateMXN: 0,
          isRemoved: false,
          isUnpublished: false,
          priceChanged: false,
          technicalResponses: {},
        },
      ],
      cartItems: [],
      servicesCatalog: services,
      catalog: [],
    });
    expect(built[0].unitPrice).toBeNull();
    expect(built[0].priceSource).toBe('pending');
  });

  it('rechaza JSON importado corrupto, tipos inválidos, precios negativos, __proto__ y formal_quote público', () => {
    expect(validateImportedQuoteJson('{no valido').ok).toBe(false);
    expect(validateImportedQuoteJson(JSON.stringify({ kind: 'otro' })).ok).toBe(false);
    expect(
      validateImportedQuoteJson('{"kind":"technical_request","internalId":"1","lines":[],"__proto__":{"polluted":true}}')
        .ok
    ).toBe(false);

    const negativePrice = validateImportedQuoteJson(
      JSON.stringify({
        schemaVersion: 1,
        kind: 'technical_request',
        internalId: 'req-1',
        lines: [{ id: 'l1', kind: 'product', title: 'X', quantity: 1, unitPrice: -10 }],
      })
    );
    expect(negativePrice.ok).toBe(false);

    const blockedFormal = validateImportedQuoteJson(
      JSON.stringify({
        schemaVersion: 1,
        kind: 'formal_quote',
        internalId: 'cot-1',
        folio: 'GMT-1',
        client: {},
        companySnapshot: {},
        conditions: {},
        lines: [],
      }),
      { allowFormalQuote: false }
    );
    expect(blockedFormal.ok).toBe(false);
  });

  it('separa solicitud técnica de cotización formal y protege URLs de WhatsApp y mailto', () => {
    const req = createTechnicalRequestDocument({
      lines: [makeLine({ id: 'l1', title: 'Celda robot', configurationSummary: [{ label: 'Ejes', value: '6' }] })],
      client: { clientName: 'Persona Privada', email: 'privado@ejemplo.com', phone: '5511223344' },
    });
    expect(req.kind).toBe('technical_request');
    expect(req.disclaimer).toMatch(/NO constituye una cotización formal/i);

    const waMsg = buildWhatsAppMessage(req, 'GMT');
    expect(waMsg).toContain(req.requestReference);
    // No filtra correo, teléfono ni configuración extensa en el enlace de WhatsApp
    expect(waMsg).not.toContain('privado@ejemplo.com');
    expect(waMsg).not.toContain('5511223344');

    expect(buildWhatsAppUrl('', waMsg)).toBeNull();
    expect(buildWhatsAppUrl('523300000000', waMsg)).toMatch(/^https:\/\/wa\.me\/523300000000\?text=/);
    expect(buildMailtoUrl('invalido', 'Asunto', 'Cuerpo')).toBeNull();
    expect(buildMailtoUrl('ventas@gmt-test.example', 'Asunto', 'Cuerpo')).toMatch(
      /^mailto:ventas@gmt-test\.example\?/
    );
  });
});
