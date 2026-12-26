import { describe, expect, it } from 'vitest';
import { DEFAULT_SITE_CONTENT } from '@gmt/content';
import { getPublishedCatalog, getEffectiveVariantView, evaluateConfiguration, calculateCommercialEstimate, resolveQuoteCart, validateConfigurationSchema } from '@gmt/core';

describe('Catálogo comercial GMT', () => {
  const catalog = DEFAULT_SITE_CONTENT.catalog;
  const published = getPublishedCatalog(catalog);
  const direct = published.find(p => p.id === 'prod-gmt-arranque-directo')!;
  const smart = published.find(p => p.id === 'prod-gmt-tablero-inteligente')!;

  it('publica las dos líneas reales y retira los productos de demostración', () => {
    expect(published.map(p => p.id)).toEqual(expect.arrayContaining(['prod-gmt-arranque-directo', 'prod-gmt-tablero-inteligente']));
    expect([direct, smart].every(p => p.basePriceMXN === null)).toBe(true);
    expect(catalog.filter(p => p.publicationStatus === 'archived').every(p => !p.available)).toBe(true);
  });

  it('conserva las variantes de arranque directo al pasar al cotizador', () => {
    expect(direct.variants?.map(v => v.attributes.version)).toEqual(['Básico', 'Pro']);
    const pro = direct.variants!.find(v => v.attributes.version === 'Pro')!;
    expect(getEffectiveVariantView(direct, pro).priceMXN).toBeNull();
    const [line] = resolveQuoteCart([{ catalogId: direct.id, variantId: pro.id, quantity: 1 }], catalog);
    expect(line.variantId).toBe(pro.id);
    expect(line.variantLabel).toBe(pro.name);
    expect(line.unitPriceMXN).toBeNull();
    expect(line.available).toBe(true);
  });

  it('mantiene la revisión de ingeniería y no inventa un precio', () => {
    const schema = smart.configuration!;
    expect(validateConfigurationSchema(schema, catalog).errors).toEqual([]);
    const values = {motor_power:{value:'10',unit:'HP'},motor_voltage:{value:'220',unit:'VCA'},motor_phases:'3 fases',supply_voltage:{value:'220',unit:'VCA'},supply_phases:'1 fase',starting_method:'variador_frecuencia',safety_estop:'Por definir con ingeniería'};
    const result = evaluateConfiguration(schema, values);
    expect(result.requiresEngineeringReview).toBe(true);
    expect(result.isTechnicallyCertified).toBe(false);
    const estimate = calculateCommercialEstimate({product:smart,schema,values,quantity:1,catalog,services:[],evaluation:result});
    expect(estimate.mode).toBe('request_quote');
    expect(estimate.total).toBeNull();
  });
});
