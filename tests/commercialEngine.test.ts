import { describe, expect, it } from 'vitest';
import {
  COMMERCIAL_CALCULATION_ORDER,
  calculateCommercialEstimate,
  evaluateConfiguration,
} from '@gmt/core';
import type {
  CatalogItem,
  ProductConfigurationSchema,
  ProductVariant,
  ServiceItem,
} from '@gmt/core';

function makeProduct(overrides: Partial<CatalogItem> = {}): CatalogItem {
  return {
    id: 'prod-1',
    slug: 'prod-1',
    sku: 'GMT-TEST-01',
    name: 'Equipo de prueba',
    category: 'Pruebas',
    description: 'Producto base para pruebas unitarias',
    currency: 'MXN',
    basePriceMXN: 10000,
    leadTimeWeeks: 4,
    unit: 'pza',
    available: true,
    specs: [],
    imageUrl: '',
    ...overrides,
  };
}

function makeService(overrides: Partial<ServiceItem> = {}): ServiceItem {
  return {
    id: 'srv-1',
    slug: 'srv-1',
    index: '01',
    title: 'Instalación en sitio',
    summary: '',
    deliverables: [],
    typicalDuration: '1 semana',
    indicativeRateMXN: 2500,
    ...overrides,
  };
}

const commercialSchema: ProductConfigurationSchema = {
  version: 1,
  parameters: [
    {
      id: 'finish',
      name: 'Acabado',
      type: 'single_select',
      required: false,
      group: 'G',
      order: 1,
      options: [
        { id: 'f-std', value: 'std', label: 'Estándar' },
        { id: 'f-inox', value: 'inox', label: 'Inoxidable', fixedAdjustment: 1500.25 },
        { id: 'f-spec', value: 'spec', label: 'Especial', percentAdjustment: 10 },
      ],
    },
    {
      id: 'extra_rule',
      name: 'Activar ajuste por regla',
      type: 'boolean',
      required: false,
      group: 'G',
      order: 2,
    },
    {
      id: 'review_opt',
      name: 'Solicitar revisión',
      type: 'boolean',
      required: false,
      group: 'G',
      order: 3,
    },
  ],
  rules: [
    {
      id: 'r-adj-fix',
      name: 'Ajuste fijo regla',
      type: 'apply_commercial_adjustment',
      enabled: true,
      order: 1,
      condition: { kind: 'leaf', parameterId: 'extra_rule', operator: 'eq', value: true },
      commercialAdjustment: { mode: 'fixed', amount: 500.1, label: 'Ingeniería adicional' },
    },
    {
      id: 'r-adj-pct',
      name: 'Ajuste porcentual regla',
      type: 'apply_commercial_adjustment',
      enabled: true,
      order: 2,
      condition: { kind: 'leaf', parameterId: 'extra_rule', operator: 'eq', value: true },
      commercialAdjustment: { mode: 'percent', amount: 5, label: 'Preparación especial' },
    },
    {
      id: 'r-rev',
      name: 'Revisión ingeniería',
      type: 'request_engineering_review',
      enabled: true,
      order: 3,
      condition: { kind: 'leaf', parameterId: 'review_opt', operator: 'eq', value: true },
      message: 'Validar técnicamente.',
    },
  ],
  pricing: {
    useBasePrice: true,
    quantityTiers: [
      { minQty: 5, maxQty: 9, unitPrice: 9000 },
      { minQty: 10, unitPrice: 8000 },
    ],
    authorizedDiscounts: [
      { id: 'd-1', code: 'GMT10', label: '10% autorizado', mode: 'percent', amount: 10, active: true },
      { id: 'd-2', code: 'FIJO500', label: '$500 autorizado', mode: 'fixed', amount: 500, active: true },
      { id: 'd-3', code: 'INACT', label: 'Inactivo', mode: 'percent', amount: 50, active: false },
      { id: 'd-4', code: 'BADNEG', label: 'Inválido negativo', mode: 'fixed', amount: -100, active: true },
      { id: 'd-5', code: 'TOP200', label: 'Tope 200%', mode: 'percent', amount: 200, active: true },
    ],
  },
};

describe('calculateCommercialEstimate — motor comercial exacto', () => {
  it('documenta explícitamente el orden de aplicación de ajustes comerciales', () => {
    expect(COMMERCIAL_CALCULATION_ORDER).toEqual([
      'base_or_variant_or_promo',
      'quantity_tier',
      'option_fixed_adjustments',
      'option_percent_adjustments',
      'rule_adjustments',
      'multiply_quantity',
      'accessories',
      'services',
      'authorized_discount',
      'final_total',
    ]);
  });

  it('calcula precio base, incrementos fijos/porcentuales, reglas, accesorios, servicios y descuento en centavos exactos', () => {
    const product = makeProduct({ basePriceMXN: 10000 });
    const accessory = makeProduct({ id: 'acc-1', name: 'Sensor', basePriceMXN: 300.15 });
    const service = makeService({ id: 'srv-1', indicativeRateMXN: 1000.2 });
    const values = { finish: 'spec', extra_rule: true };
    const evaluation = evaluateConfiguration(commercialSchema, values);

    // Base: 10000.00
    // Opción porcentual (+10% de base): +1000.00
    // Regla fija: +500.10
    // Regla porcentual (+5% de base): +500.00
    // Unitario: 12000.10 (1200010 centavos)
    // Cantidad 2 -> subtotal: 24000.20 (2400020 centavos)
    // Accesorio: +300.15 (30015 centavos)
    // Servicio: +1000.20 (100020 centavos)
    // Descuento 10% sobre subtotal (24000.20): -2400.02 (-240002 centavos)
    // Total: 24000.20 + 300.15 + 1000.20 - 2400.02 = 22900.53 (2290053 centavos)
    const res = calculateCommercialEstimate({
      product,
      schema: commercialSchema,
      values,
      quantity: 2,
      selectedAccessoryIds: ['acc-1'],
      selectedServiceIds: ['srv-1'],
      discountCode: 'gmt10',
      catalog: [product, accessory],
      services: [service],
      evaluation,
    });

    expect(res.mode).toBe('priced');
    expect(res.isDefinitivePrice).toBe(true);
    expect(res.isPreliminary).toBe(false);
    expect(res.unitPriceMinor).toBe(1200010);
    expect(res.unitPrice).toBe(12000.1);
    expect(res.subtotalMinor).toBe(2400020);
    expect(res.accessoriesTotalMinor).toBe(30015);
    expect(res.servicesTotalMinor).toBe(100020);
    expect(res.discountTotalMinor).toBe(240002);
    expect(res.totalMinor).toBe(2290053);
    expect(res.total).toBe(22900.53);
  });

  it('evita deriva de punto flotante (19.99 x 3 y 0.1 + 0.2)', () => {
    const product = makeProduct({ basePriceMXN: 19.99 });
    const acc = makeProduct({ id: 'acc-a', name: 'A', basePriceMXN: 0.1 });
    const accB = makeProduct({ id: 'acc-b', name: 'B', basePriceMXN: 0.2 });
    const evaluation = evaluateConfiguration({ version: 1, parameters: [], rules: [] }, {});

    const res = calculateCommercialEstimate({
      product,
      values: {},
      quantity: 3,
      selectedAccessoryIds: ['acc-a', 'acc-b'],
      catalog: [product, acc, accB],
      services: [],
      evaluation,
    });
    expect(res.subtotal).toBe(59.97);
    expect(res.accessoriesTotal).toBe(0.3);
    expect(res.total).toBe(60.27);
    expect(res.totalMinor).toBe(6027);
  });

  it('respeta precio de variante, herencia (undefined) y ausencia explícita (null)', () => {
    const product = makeProduct({ basePriceMXN: 10000 });
    const evaluation = evaluateConfiguration({ version: 1, parameters: [], rules: [] }, {});

    const vOverride: ProductVariant = { id: 'v1', sku: 'V1', name: 'V1', attributes: {}, priceMXN: 12500, order: 1 };
    const vInherit: ProductVariant = { id: 'v2', sku: 'V2', name: 'V2', attributes: {}, order: 2 };
    const vNull: ProductVariant = { id: 'v3', sku: 'V3', name: 'V3', attributes: {}, priceMXN: null, order: 3 };

    expect(
      calculateCommercialEstimate({ product, variant: vOverride, values: {}, quantity: 1, catalog: [], services: [], evaluation }).unitPrice
    ).toBe(12500);
    expect(
      calculateCommercialEstimate({ product, variant: vInherit, values: {}, quantity: 1, catalog: [], services: [], evaluation }).unitPrice
    ).toBe(10000);
    const missingRes = calculateCommercialEstimate({
      product,
      variant: vNull,
      values: {},
      quantity: 1,
      catalog: [],
      services: [],
      evaluation,
    });
    expect(missingRes.mode).toBe('request_quote');
    expect(missingRes.unitPrice).toBeNull();
    expect(missingRes.total).toBeNull();
    expect(missingRes.isDefinitivePrice).toBe(false);
  });

  it('no interpreta precio ausente (null/undefined) como 0, pero SÍ acepta precio 0 explícito', () => {
    const evaluation = evaluateConfiguration({ version: 1, parameters: [], rules: [] }, {});

    const missing = calculateCommercialEstimate({
      product: makeProduct({ basePriceMXN: null }),
      values: {},
      quantity: 1,
      catalog: [],
      services: [],
      evaluation,
    });
    expect(missing.mode).toBe('request_quote');
    expect(missing.total).toBeNull();
    expect(missing.displayLabel).toBe('Solicitar cotización');

    const zero = calculateCommercialEstimate({
      product: makeProduct({ basePriceMXN: 0 }),
      values: {},
      quantity: 2,
      catalog: [],
      services: [],
      evaluation,
    });
    expect(zero.mode).toBe('priced');
    expect(zero.unitPrice).toBe(0);
    expect(zero.total).toBe(0);
    expect(zero.totalMinor).toBe(0);
  });

  it('rechaza precios negativos y no finitos', () => {
    const evaluation = evaluateConfiguration({ version: 1, parameters: [], rules: [] }, {});

    for (const bad of [-10, Number.NaN, Number.POSITIVE_INFINITY]) {
      const res = calculateCommercialEstimate({
        product: makeProduct({ basePriceMXN: bad }),
        values: {},
        quantity: 1,
        catalog: [],
        services: [],
        evaluation,
      });
      expect(res.mode).toBe('request_quote');
      expect(res.total).toBeNull();
      expect(res.invalidPriceReasons.length).toBeGreaterThan(0);
      expect(res.isDefinitivePrice).toBe(false);
    }

    // Descuento negativo rechazado y descuento > 100% acotado sin total negativo
    const negDisc = calculateCommercialEstimate({
      product: makeProduct({ basePriceMXN: 10000 }),
      schema: commercialSchema,
      values: {},
      quantity: 1,
      discountCode: 'BADNEG',
      catalog: [],
      services: [],
      evaluation,
    });
    expect(negDisc.discountTotal).toBe(0);
    expect(negDisc.invalidPriceReasons.length).toBeGreaterThan(0);

    const cappedDisc = calculateCommercialEstimate({
      product: makeProduct({ basePriceMXN: 10000 }),
      schema: commercialSchema,
      values: {},
      quantity: 1,
      discountCode: 'TOP200',
      catalog: [],
      services: [],
      evaluation,
    });
    expect(cappedDisc.total).toBe(0);
    expect(cappedDisc.discountTotal).toBe(10000);
  });

  it('aplica escalones por cantidad y normaliza cantidades inválidas', () => {
    const product = makeProduct({ basePriceMXN: 10000 });
    const evaluation = evaluateConfiguration(commercialSchema, {});

    expect(
      calculateCommercialEstimate({ product, schema: commercialSchema, values: {}, quantity: 5, catalog: [], services: [], evaluation }).unitPrice
    ).toBe(9000);
    expect(
      calculateCommercialEstimate({ product, schema: commercialSchema, values: {}, quantity: 10, catalog: [], services: [], evaluation }).unitPrice
    ).toBe(8000);
    expect(
      calculateCommercialEstimate({ product, schema: commercialSchema, values: {}, quantity: 0, catalog: [], services: [], evaluation }).quantity
    ).toBe(1);
    expect(
      calculateCommercialEstimate({ product, schema: commercialSchema, values: {}, quantity: 2.9, catalog: [], services: [], evaluation }).quantity
    ).toBe(2);
    expect(
      calculateCommercialEstimate({ product, schema: commercialSchema, values: {}, quantity: Number.NaN, catalog: [], services: [], evaluation }).quantity
    ).toBe(1);
  });

  it('detecta monedas distintas sin sumar USD con MXN silenciosamente', () => {
    const productMXN = makeProduct({ id: 'p-mxn', currency: 'MXN', basePriceMXN: 10000 });
    const accUSD = makeProduct({ id: 'a-usd', currency: 'USD', name: 'Módulo USD', basePriceMXN: 500 });
    const evaluation = evaluateConfiguration({ version: 1, parameters: [], rules: [] }, {});

    const res = calculateCommercialEstimate({
      product: productMXN,
      values: {},
      quantity: 1,
      selectedAccessoryIds: ['a-usd'],
      catalog: [productMXN, accUSD],
      services: [],
      evaluation,
    });
    expect(res.hasCurrencyMismatch).toBe(true);
    expect(res.hasUnpricedItems).toBe(true);
    expect(res.accessoriesTotal).toBe(0);
    expect(res.isDefinitivePrice).toBe(false);
    expect(res.missingPriceReasons.some((m) => m.includes('USD'))).toBe(true);

    // Producto USD con servicio expresado en MXN
    const productUSD = makeProduct({ id: 'p-usd', currency: 'USD', basePriceMXN: 1000 });
    const srvMXN = makeService({ id: 's-mxn', indicativeRateMXN: 5000 });
    const resSrv = calculateCommercialEstimate({
      product: productUSD,
      values: {},
      quantity: 1,
      selectedServiceIds: ['s-mxn'],
      catalog: [productUSD],
      services: [srvMXN],
      evaluation,
    });
    expect(resSrv.hasCurrencyMismatch).toBe(true);
    expect(resSrv.servicesTotal).toBe(0);
    expect(resSrv.isDefinitivePrice).toBe(false);
  });

  it('evalúa vigencia de promociones de forma determinista y permite promo 0 explícita', () => {
    const evaluation = evaluateConfiguration({ version: 1, parameters: [], rules: [] }, {});
    const promoProduct = makeProduct({
      basePriceMXN: 10000,
      promoPriceMXN: 8500,
      promoValidUntil: '2026-06-30',
    });

    const active = calculateCommercialEstimate({
      product: promoProduct,
      values: {},
      quantity: 1,
      catalog: [],
      services: [],
      evaluation,
      referenceDate: '2026-06-15',
    });
    expect(active.unitPrice).toBe(8500);

    const expired = calculateCommercialEstimate({
      product: promoProduct,
      values: {},
      quantity: 1,
      catalog: [],
      services: [],
      evaluation,
      referenceDate: '2026-07-01',
    });
    expect(expired.unitPrice).toBe(10000);

    const promoZero = calculateCommercialEstimate({
      product: makeProduct({ basePriceMXN: 10000, promoPriceMXN: 0, promoValidUntil: '2026-06-30' }),
      values: {},
      quantity: 1,
      catalog: [],
      services: [],
      evaluation,
      referenceDate: '2026-06-15',
    });
    expect(promoZero.unitPrice).toBe(0);
    expect(promoZero.mode).toBe('priced');
  });

  it('nunca entrega precio definitivo cuando existe revisión de ingeniería pendiente', () => {
    const product = makeProduct({ basePriceMXN: 10000 });
    const values = { review_opt: true };
    const evaluation = evaluateConfiguration(commercialSchema, values);
    expect(evaluation.requiresEngineeringReview).toBe(true);

    const res = calculateCommercialEstimate({
      product,
      schema: commercialSchema,
      values,
      quantity: 1,
      catalog: [],
      services: [],
      evaluation,
    });
    expect(res.mode).toBe('priced');
    expect(res.isPreliminary).toBe(true);
    expect(res.isDefinitivePrice).toBe(false);
    expect(res.requiresEngineeringReview).toBe(true);
    expect(res.displayLabel).toContain('preliminar');
  });
});
