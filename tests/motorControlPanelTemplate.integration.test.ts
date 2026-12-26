import { describe, expect, it } from 'vitest';
import {
  MOTOR_CONTROL_PANEL_TEMPLATE_ID,
  createMotorControlPanelTemplate,
} from '@gmt/content';
import {
  calculateCommercialEstimate,
  evaluateConfiguration,
  validateConfigurationSchema,
} from '@gmt/core';
import type { CatalogItem } from '@gmt/core';

describe('motorControlPanelTemplate — caso de integración de ingeniería industrial', () => {
  it('es estructuralmente válido (sin errores, sin advertencias, sin ciclos ni referencias rotas)', () => {
    const tpl = createMotorControlPanelTemplate();
    expect(tpl.templateId).toBe(MOTOR_CONTROL_PANEL_TEMPLATE_ID);
    const report = validateConfigurationSchema(tpl);
    expect(report.errors).toEqual([]);
    expect(report.warnings).toEqual([]);
    expect(report.circularDependencies).toEqual([]);
    expect(report.brokenReferences).toEqual([]);
  });

  it('cubre las 6 secciones y trata seguridad como obligatoria (no accesorios opcionales)', () => {
    const tpl = createMotorControlPanelTemplate();
    const groups = new Set(tpl.parameters.map((p) => p.group));
    expect(Array.from(groups)).toEqual([
      'Motor',
      'Alimentación',
      'Método de arranque',
      'Control',
      'Gabinete',
      'Seguridad y requisitos',
    ]);

    const estop = tpl.parameters.find((p) => p.id === 'safety_estop');
    const protections = tpl.parameters.find((p) => p.id === 'safety_protections');
    expect(estop?.isSafetyParameter).toBe(true);
    expect(estop?.required).toBe(true);
    expect(protections?.isSafetyParameter).toBe(true);
    expect(tpl.pricing?.optionalAccessoryIds ?? []).toEqual([]);
    expect(tpl.alwaysRequiresEngineeringReview).toBe(true);
    expect(tpl.disclaimer).toContain('No calcula protecciones');
  });

  it('no inventa precios ni dimensionamientos eléctricos automáticos', () => {
    const tpl = createMotorControlPanelTemplate();
    for (const p of tpl.parameters) {
      for (const opt of p.options ?? []) {
        expect(opt.fixedAdjustment).toBeUndefined();
        expect(opt.percentAdjustment).toBeUndefined();
      }
    }
    expect(tpl.pricing?.quantityTiers ?? []).toEqual([]);
    expect(tpl.pricing?.authorizedDiscounts ?? []).toEqual([]);
    expect(tpl.rules.some((r) => r.type === 'apply_commercial_adjustment')).toBe(false);
  });

  it('marca configuraciones incompletas como inválidas y requeridas de revisión', () => {
    const tpl = createMotorControlPanelTemplate();
    const incomplete = evaluateConfiguration(tpl, {
      motor_power: { value: '15', unit: 'HP' },
    });
    expect(incomplete.isValid).toBe(false);
    expect(incomplete.requiresEngineeringReview).toBe(true);
    expect(incomplete.isTechnicallyCertified).toBe(false);
  });

  it('nunca certifica compatibilidad eléctrica automáticamente y dispara advertencias/revisiones esperadas', () => {
    const tpl = createMotorControlPanelTemplate();
    const completeBasic = evaluateConfiguration(tpl, {
      motor_power: { value: '10', unit: 'HP' },
      motor_voltage: { value: '440', unit: 'VCA' },
      motor_phases: '3 fases',
      supply_voltage: { value: '440', unit: 'VCA' },
      supply_phases: '3 fases',
      starting_method: 'arranque_directo',
      safety_estop: 'Paro en puerta y estación remota',
    });
    expect(completeBasic.isValid).toBe(true);
    expect(completeBasic.requiresEngineeringReview).toBe(true);
    expect(completeBasic.isTechnicallyCertified).toBe(false);

    // Discrepancia de fases motor trifásico vs alimentación monofásica
    const mismatch = evaluateConfiguration(tpl, {
      motor_power: { value: '5', unit: 'HP' },
      motor_voltage: { value: '220', unit: 'VCA' },
      motor_phases: '3 fases',
      supply_voltage: { value: '220', unit: 'VCA' },
      supply_phases: '1 fase',
      starting_method: 'arranque_directo',
      safety_estop: 'Paro de emergencia estándar',
    });
    expect(mismatch.warnings.some((w) => w.ruleId === 'rule-phase-mismatch-warning')).toBe(true);
    expect(mismatch.isTechnicallyCertified).toBe(false);

    // Estrella-triángulo exige FLA
    const starDelta = evaluateConfiguration(tpl, {
      motor_power: { value: '25', unit: 'HP' },
      motor_voltage: { value: '440', unit: 'VCA' },
      motor_phases: '3 fases',
      supply_voltage: { value: '440', unit: 'VCA' },
      supply_phases: '3 fases',
      starting_method: 'estrella_triangulo',
      safety_estop: 'Requerido en tablero',
    });
    expect(starDelta.isValid).toBe(false);
    expect(starDelta.parametersById.motor_fla.required).toBe(true);

    // VFD y PLC exigen revisión de ingeniería explícita
    const vfdAndPlc = evaluateConfiguration(tpl, {
      motor_power: { value: '20', unit: 'HP' },
      motor_voltage: { value: '440', unit: 'VCA' },
      motor_phases: '3 fases',
      supply_voltage: { value: '440', unit: 'VCA' },
      supply_phases: '3 fases',
      starting_method: 'variador_frecuencia',
      ctrl_plc: true,
      safety_estop: 'Categoría por definir con ingeniería',
    });
    expect(vfdAndPlc.engineeringReviews.some((r) => r.ruleId === 'rule-vfd-review')).toBe(true);
    expect(vfdAndPlc.engineeringReviews.some((r) => r.ruleId === 'rule-plc-or-hmi-review')).toBe(true);
  });

  it('las reglas comerciales nunca sustituyen la validación de ingeniería', () => {
    const tpl = createMotorControlPanelTemplate();
    const productUnpriced: CatalogItem = {
      id: 'cat-tablero-motor',
      slug: 'tablero-motor',
      sku: 'GMT-TM-01',
      name: 'Tablero de control de motor',
      category: 'Tableros de control',
      description: '',
      basePriceMXN: null,
      leadTimeWeeks: 6,
      unit: 'pza',
      available: true,
      specs: [],
      imageUrl: '',
      configuration: tpl,
    };
    const vals = {
      motor_power: { value: '10', unit: 'HP' },
      motor_voltage: { value: '440', unit: 'VCA' },
      motor_phases: '3 fases',
      supply_voltage: { value: '440', unit: 'VCA' },
      supply_phases: '3 fases',
      starting_method: 'arranque_directo',
      safety_estop: 'Requerido',
    };
    const evalRes = evaluateConfiguration(tpl, vals);

    const estUnpriced = calculateCommercialEstimate({
      product: productUnpriced,
      schema: tpl,
      values: vals,
      quantity: 1,
      catalog: [productUnpriced],
      services: [],
      evaluation: evalRes,
    });
    expect(estUnpriced.mode).toBe('request_quote');
    expect(estUnpriced.total).toBeNull();
    expect(estUnpriced.isDefinitivePrice).toBe(false);
    expect(estUnpriced.requiresEngineeringReview).toBe(true);

    // Incluso si alguien asigna un precio base, sigue siendo preliminar y NO definitivo
    const estPriced = calculateCommercialEstimate({
      product: { ...productUnpriced, basePriceMXN: 45000 },
      schema: tpl,
      values: vals,
      quantity: 1,
      catalog: [productUnpriced],
      services: [],
      evaluation: evalRes,
    });
    expect(estPriced.mode).toBe('priced');
    expect(estPriced.isPreliminary).toBe(true);
    expect(estPriced.isDefinitivePrice).toBe(false);
  });
});
