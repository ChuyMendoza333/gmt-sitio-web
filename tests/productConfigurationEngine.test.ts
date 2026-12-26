import { describe, expect, it } from 'vitest';
import {
  RULE_PRIORITY_ORDER,
  buildCartLineKey,
  evaluateCondition,
  evaluateConfiguration,
  formatConfigurationSummary,
  getEffectiveParameterValue,
  serializeConfigurationValues,
  validateConfigurationSchema,
} from '@gmt/core';
import type {
  CatalogItem,
  ProductConfigurationSchema,
  ProductConfigurationValues,
} from '@gmt/core';

function deepFreeze<T>(obj: T): T {
  if (obj && typeof obj === 'object' && !Object.isFrozen(obj)) {
    Object.freeze(obj);
    for (const value of Object.values(obj as Record<string, unknown>)) {
      deepFreeze(value);
    }
  }
  return obj;
}

const baseSchema: ProductConfigurationSchema = {
  version: 1,
  parameters: [
    {
      id: 'mode',
      name: 'Modo de operación',
      type: 'single_select',
      required: true,
      group: 'General',
      order: 1,
      defaultValue: 'manual',
      options: [
        { id: 'o-man', value: 'manual', label: 'Manual' },
        { id: 'o-auto', value: 'auto', label: 'Automático' },
        { id: 'o-hyb', value: 'hibrido', label: 'Híbrido', requiresEngineeringReview: true },
      ],
    },
    {
      id: 'power',
      name: 'Potencia',
      type: 'number',
      required: false,
      group: 'General',
      order: 2,
    },
    {
      id: 'voltage',
      name: 'Tensión',
      type: 'quantity_unit',
      unit: 'VCA',
      unitOptions: ['VCA', 'VCD'],
      required: false,
      group: 'Eléctrico',
      order: 3,
      defaultValue: { value: '220', unit: 'VCA' },
    },
    {
      id: 'features',
      name: 'Funciones',
      type: 'multi_select',
      required: false,
      group: 'Control',
      order: 4,
      options: [
        { id: 'f-log', value: 'registro', label: 'Registro' },
        { id: 'f-rem', value: 'remoto', label: 'Remoto' },
      ],
    },
    {
      id: 'remote_flag',
      name: 'Supervisión remota',
      type: 'boolean',
      required: false,
      group: 'Control',
      order: 5,
    },
    {
      id: 'tag',
      name: 'Etiqueta de identificación',
      type: 'text',
      required: false,
      group: 'General',
      order: 6,
      constraints: { minLength: 2, maxLength: 10, pattern: '^[A-Z0-9-]+$' },
    },
    {
      id: 'plc_notes',
      name: 'Notas de PLC',
      type: 'text',
      required: false,
      group: 'Control',
      order: 7,
      visibilityCondition: {
        kind: 'leaf',
        parameterId: 'mode',
        operator: 'eq',
        value: 'auto',
      },
    },
    {
      id: 'advanced_flag',
      name: 'Ajuste avanzado',
      type: 'boolean',
      required: false,
      group: 'Control',
      order: 8,
      enabledCondition: {
        kind: 'leaf',
        parameterId: 'remote_flag',
        operator: 'eq',
        value: true,
      },
    },
  ],
  rules: [],
};

describe('ProductConfigurationEngine — validación y reglas', () => {
  it('documenta explícitamente el orden de prioridad de las reglas', () => {
    expect(RULE_PRIORITY_ORDER).toEqual([
      'visibility',
      'option_availability',
      'requirement',
      'exclusion',
      'accessory',
      'diagnostics',
      'commercial_adjustment',
    ]);
  });

  it('resuelve valores iniciales (defaultValue y quantity_unit)', () => {
    const res = evaluateConfiguration(baseSchema, {});
    expect(res.parametersById.mode.effectiveValue).toBe('manual');
    expect(res.parametersById.voltage.effectiveValue).toEqual({ value: '220', unit: 'VCA' });
    expect(res.isValid).toBe(true);
    expect(res.isTechnicallyCertified).toBe(false);

    // Clona objetos por defecto para no exponer referencias mutables
    const eff = getEffectiveParameterValue(baseSchema.parameters[2], {}) as { value: string; unit: string };
    eff.value = '999';
    expect(baseSchema.parameters[2].defaultValue).toEqual({ value: '220', unit: 'VCA' });
  });

  it('valida parámetros obligatorios y tipos estrictos', () => {
    const schemaNoDefault: ProductConfigurationSchema = {
      version: 1,
      parameters: [
        { id: 'req_txt', name: 'Nombre', type: 'text', required: true, group: 'G', order: 1 },
        { id: 'flag', name: 'Activo', type: 'boolean', required: false, group: 'G', order: 2 },
      ],
      rules: [],
    };
    const missing = evaluateConfiguration(schemaNoDefault, {});
    expect(missing.isValid).toBe(false);
    expect(missing.parametersById.req_txt.error).toContain('obligatorio');

    const badBool = evaluateConfiguration(schemaNoDefault, {
      req_txt: 'OK',
      flag: 'si' as unknown as boolean,
    });
    expect(badBool.isValid).toBe(false);
    expect(badBool.parametersById.flag.error).toContain('booleano');
  });

  it('rechaza números no finitos incluso cuando el parámetro NO define constraints', () => {
    for (const bad of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      const res = evaluateConfiguration(baseSchema, { power: bad });
      expect(res.isValid).toBe(false);
      expect(res.parametersById.power.error).toContain('finito');
    }

    const resBadStr = evaluateConfiguration(baseSchema, {
      voltage: { value: 'abc', unit: 'VCA' },
    });
    expect(resBadStr.isValid).toBe(false);
    expect(resBadStr.parametersById.voltage.error).toContain('numérico');
  });

  it('rechaza opciones inexistentes en single_select y multi_select', () => {
    const badSingle = evaluateConfiguration(baseSchema, { mode: 'turbo' });
    expect(badSingle.isValid).toBe(false);
    expect(badSingle.parametersById.mode.error).toContain('no existe');

    const badMulti = evaluateConfiguration(baseSchema, { features: ['registro', 'inexistente'] });
    expect(badMulti.isValid).toBe(false);
    expect(badMulti.parametersById.features.error).toContain('inexistente');

    const badMultiType = evaluateConfiguration(baseSchema, {
      features: 'registro' as unknown as string[],
    });
    expect(badMultiType.isValid).toBe(false);
  });

  it('rechaza unidades no permitidas en quantity_unit', () => {
    const res = evaluateConfiguration(baseSchema, {
      voltage: { value: '220', unit: 'PSI' },
    });
    expect(res.isValid).toBe(false);
    expect(res.parametersById.voltage.error).toContain('PSI');
  });

  it('evalúa correctamente todos los operadores de comparación y grupos AND/OR', () => {
    const vals: ProductConfigurationValues = {
      a: 10,
      b: 'x',
      c: true,
      d: ['uno', 'dos'],
      e: undefined,
      f: Number.NaN,
    };

    expect(evaluateCondition({ kind: 'leaf', parameterId: 'a', operator: 'eq', value: 10 }, vals)).toBe(true);
    expect(evaluateCondition({ kind: 'leaf', parameterId: 'a', operator: 'neq', value: 5 }, vals)).toBe(true);
    expect(evaluateCondition({ kind: 'leaf', parameterId: 'a', operator: 'gt', value: 9 }, vals)).toBe(true);
    expect(evaluateCondition({ kind: 'leaf', parameterId: 'a', operator: 'gt', value: 10 }, vals)).toBe(false);
    expect(evaluateCondition({ kind: 'leaf', parameterId: 'a', operator: 'gte', value: 10 }, vals)).toBe(true);
    expect(evaluateCondition({ kind: 'leaf', parameterId: 'a', operator: 'lt', value: 11 }, vals)).toBe(true);
    expect(evaluateCondition({ kind: 'leaf', parameterId: 'a', operator: 'lte', value: 10 }, vals)).toBe(true);
    expect(evaluateCondition({ kind: 'leaf', parameterId: 'b', operator: 'in', value: ['x', 'y'] }, vals)).toBe(true);
    expect(evaluateCondition({ kind: 'leaf', parameterId: 'b', operator: 'not_in', value: ['y', 'z'] }, vals)).toBe(true);
    expect(evaluateCondition({ kind: 'leaf', parameterId: 'd', operator: 'in', value: ['dos', 'tres'] }, vals)).toBe(true);
    expect(evaluateCondition({ kind: 'leaf', parameterId: 'c', operator: 'eq', value: true }, vals)).toBe(true);
    expect(evaluateCondition({ kind: 'leaf', parameterId: 'e', operator: 'exists' }, vals)).toBe(false);
    expect(evaluateCondition({ kind: 'leaf', parameterId: 'f', operator: 'exists' }, vals)).toBe(false);

    // Edge cases: undefined/NaN no deben coincidir con '' ni coerción numérica a 0
    expect(evaluateCondition({ kind: 'leaf', parameterId: 'e', operator: 'eq', value: '' }, vals)).toBe(false);
    expect(evaluateCondition({ kind: 'leaf', parameterId: 'e', operator: 'neq', value: 'x' }, vals)).toBe(false);
    expect(evaluateCondition({ kind: 'leaf', parameterId: 'a', operator: 'gt', value: '' }, vals)).toBe(false);
    expect(evaluateCondition({ kind: 'leaf', parameterId: 'f', operator: 'eq', value: 'NaN' }, vals)).toBe(false);

    // Grupos AND / OR y grupo vacío
    expect(evaluateCondition({ kind: 'group', combinator: 'AND', conditions: [] }, vals)).toBe(false);
    expect(
      evaluateCondition(
        {
          kind: 'group',
          combinator: 'AND',
          conditions: [
            { kind: 'leaf', parameterId: 'a', operator: 'gte', value: 10 },
            {
              kind: 'group',
              combinator: 'OR',
              conditions: [
                { kind: 'leaf', parameterId: 'b', operator: 'eq', value: 'z' },
                { kind: 'leaf', parameterId: 'c', operator: 'eq', value: true },
              ],
            },
          ],
        },
        vals
      )
    ).toBe(true);
  });

  it('respeta condiciones de visibilidad y habilitación y omite validación en ocultos/deshabilitados', () => {
    const hidden = evaluateConfiguration(baseSchema, {
      mode: 'manual',
      plc_notes: 'x', // oculto
      advanced_flag: 'invalido' as unknown as boolean, // deshabilitado
    });
    expect(hidden.parametersById.plc_notes.visible).toBe(false);
    expect(hidden.parametersById.advanced_flag.enabled).toBe(false);
    expect(hidden.isValid).toBe(true);

    const visible = evaluateConfiguration(baseSchema, {
      mode: 'auto',
      remote_flag: true,
    });
    expect(visible.parametersById.plc_notes.visible).toBe(true);
    expect(visible.parametersById.advanced_flag.enabled).toBe(true);
  });

  it('valida restricciones de texto y no falla si el regex del esquema es inválido', () => {
    const badTag = evaluateConfiguration(baseSchema, { tag: 'a' });
    expect(badTag.isValid).toBe(false);
    const badPattern = evaluateConfiguration(baseSchema, { tag: 'abc_123' });
    expect(badPattern.isValid).toBe(false);

    const schemaInvalidRegex: ProductConfigurationSchema = {
      version: 1,
      parameters: [
        {
          id: 'code',
          name: 'Código',
          type: 'text',
          required: false,
          group: 'G',
          order: 1,
          constraints: { pattern: '[unclosed' },
        },
      ],
      rules: [],
    };
    const report = validateConfigurationSchema(schemaInvalidRegex);
    expect(report.errors.some((e) => e.includes('Expresión regular inválida'))).toBe(true);

    const runtime = evaluateConfiguration(schemaInvalidRegex, { code: 'ABC' });
    expect(runtime.isValid).toBe(true);
  });

  it('detecta dependencias circulares y referencias inexistentes en validateConfigurationSchema', () => {
    const cyclicSchema: ProductConfigurationSchema = {
      version: 1,
      parameters: [
        {
          id: 'p1',
          name: 'P1',
          type: 'boolean',
          required: false,
          group: 'G',
          order: 1,
          visibilityCondition: { kind: 'leaf', parameterId: 'p2', operator: 'eq', value: true },
        },
        {
          id: 'p2',
          name: 'P2',
          type: 'boolean',
          required: false,
          group: 'G',
          order: 2,
          visibilityCondition: { kind: 'leaf', parameterId: 'p1', operator: 'eq', value: true },
        },
        {
          id: 'p3',
          name: 'P3',
          type: 'text',
          required: false,
          group: 'G',
          order: 3,
          visibilityCondition: { kind: 'leaf', parameterId: 'missing_param', operator: 'exists' },
        },
      ],
      rules: [
        {
          id: 'r-bad-target',
          name: 'Target roto',
          type: 'require_parameter',
          targetParameterId: 'no_existe',
          condition: { kind: 'leaf', parameterId: 'p1', operator: 'eq', value: true },
          enabled: true,
          order: 1,
        },
        {
          id: 'r-bad-opt',
          name: 'Opción rota',
          type: 'disable_option',
          targetParameterId: 'p1',
          targetOptionValues: ['no_opt'],
          condition: { kind: 'leaf', parameterId: 'p2', operator: 'eq', value: true },
          enabled: true,
          order: 2,
        },
        {
          id: 'r-bad-acc',
          name: 'Accesorio roto',
          type: 'require_accessory',
          targetAccessoryCatalogId: 'acc-no-existe',
          condition: { kind: 'leaf', parameterId: 'p1', operator: 'eq', value: true },
          enabled: true,
          order: 3,
        },
      ],
    };

    const dummyCatalog: CatalogItem[] = [
      {
        id: 'cat-1',
        slug: 'cat-1',
        sku: 'SKU-1',
        name: 'Equipo 1',
        category: 'Cat',
        description: '',
        basePriceMXN: 1000,
        leadTimeWeeks: 1,
        unit: 'pza',
        available: true,
        specs: [],
        imageUrl: '',
      },
    ];

    const report = validateConfigurationSchema(cyclicSchema, dummyCatalog);
    expect(report.circularDependencies.length).toBeGreaterThan(0);
    expect(report.brokenReferences.length).toBeGreaterThanOrEqual(3);
  });

  it('aplica combinaciones excluidas, accesorios requeridos, advertencias y revisión de ingeniería', () => {
    const schema: ProductConfigurationSchema = {
      ...baseSchema,
      rules: [
        {
          id: 'r-excl',
          name: 'Excluir auto + remoto',
          type: 'exclude_combination',
          severity: 'error',
          enabled: true,
          order: 1,
          condition: {
            kind: 'group',
            combinator: 'AND',
            conditions: [
              { kind: 'leaf', parameterId: 'mode', operator: 'eq', value: 'auto' },
              { kind: 'leaf', parameterId: 'remote_flag', operator: 'eq', value: true },
            ],
          },
          message: 'Combinación no permitida.',
        },
        {
          id: 'r-acc',
          name: 'Requiere accesorio',
          type: 'require_accessory',
          enabled: true,
          order: 2,
          targetAccessoryCatalogId: 'acc-kit',
          condition: { kind: 'leaf', parameterId: 'mode', operator: 'eq', value: 'auto' },
        },
        {
          id: 'r-warn',
          name: 'Advertencia técnica',
          type: 'show_warning',
          severity: 'warning',
          enabled: true,
          order: 3,
          condition: { kind: 'leaf', parameterId: 'power', operator: 'gt', value: 50 },
          message: 'Verificar disipación térmica.',
        },
        {
          id: 'r-rev',
          name: 'Revisión ingeniería',
          type: 'request_engineering_review',
          enabled: true,
          order: 4,
          condition: { kind: 'leaf', parameterId: 'power', operator: 'gt', value: 100 },
          message: 'Requiere cálculo térmico.',
        },
      ],
    };

    const res = evaluateConfiguration(schema, {
      mode: 'auto',
      remote_flag: true,
      power: 120,
    });
    expect(res.isValid).toBe(false);
    expect(res.errors.some((e) => e.ruleId === 'r-excl')).toBe(true);
    expect(res.requiredAccessoryIds).toContain('acc-kit');
    expect(res.warnings.some((w) => w.ruleId === 'r-warn')).toBe(true);
    expect(res.engineeringReviews.some((r) => r.ruleId === 'r-rev')).toBe(true);
    expect(res.requiresEngineeringReview).toBe(true);
    expect(res.isTechnicallyCertified).toBe(false);

    // También marca revisión cuando se elige una opción con requiresEngineeringReview
    const resOpt = evaluateConfiguration(baseSchema, { mode: 'hibrido' });
    expect(resOpt.requiresEngineeringReview).toBe(true);
    expect(resOpt.isTechnicallyCertified).toBe(false);
  });

  it('detecta reglas contradictorias (show/hide, enable/disable, require/hide) y nunca valida como true', () => {
    const contradictory: ProductConfigurationSchema = {
      version: 1,
      parameters: [
        {
          id: 'trigger',
          name: 'Disparador',
          type: 'boolean',
          required: true,
          group: 'G',
          order: 1,
        },
        {
          id: 'target',
          name: 'Objetivo',
          type: 'single_select',
          required: false,
          group: 'G',
          order: 2,
          options: [
            { id: 'o1', value: 'a', label: 'A' },
            { id: 'o2', value: 'b', label: 'B' },
          ],
        },
      ],
      rules: [
        {
          id: 'r-show',
          name: 'Mostrar',
          type: 'show_parameter',
          targetParameterId: 'target',
          condition: { kind: 'leaf', parameterId: 'trigger', operator: 'eq', value: true },
          enabled: true,
          order: 1,
        },
        {
          id: 'r-hide',
          name: 'Ocultar',
          type: 'hide_parameter',
          targetParameterId: 'target',
          condition: { kind: 'leaf', parameterId: 'trigger', operator: 'eq', value: true },
          enabled: true,
          order: 2,
        },
        {
          id: 'r-req',
          name: 'Exigir',
          type: 'require_parameter',
          targetParameterId: 'target',
          condition: { kind: 'leaf', parameterId: 'trigger', operator: 'eq', value: true },
          enabled: true,
          order: 3,
        },
        {
          id: 'r-dis',
          name: 'Deshabilitar A',
          type: 'disable_option',
          targetParameterId: 'target',
          targetOptionValues: ['a'],
          condition: { kind: 'leaf', parameterId: 'trigger', operator: 'eq', value: true },
          enabled: true,
          order: 4,
        },
        {
          id: 'r-en',
          name: 'Habilitar A',
          type: 'enable_option',
          targetParameterId: 'target',
          targetOptionValues: ['a'],
          condition: { kind: 'leaf', parameterId: 'trigger', operator: 'eq', value: true },
          enabled: true,
          order: 5,
        },
      ],
    };

    const res = evaluateConfiguration(contradictory, { trigger: true, target: 'a' });
    expect(res.hasConflictingRules).toBe(true);
    expect(res.isValid).toBe(false);
    expect(res.conflicts.length).toBe(3);
  });

  it('es determinista e inmutable incluso con datos congelados (Object.freeze)', () => {
    const frozenSchema = deepFreeze({
      ...baseSchema,
      rules: [
        {
          id: 'b-rule',
          name: 'Regla B',
          type: 'show_warning' as const,
          enabled: true,
          order: 1,
          condition: { kind: 'leaf' as const, parameterId: 'mode', operator: 'eq' as const, value: 'manual' },
          message: 'Aviso B',
        },
        {
          id: 'a-rule',
          name: 'Regla A',
          type: 'show_warning' as const,
          enabled: true,
          order: 1,
          condition: { kind: 'leaf' as const, parameterId: 'mode', operator: 'eq' as const, value: 'manual' },
          message: 'Aviso A',
        },
      ],
    });
    const frozenSchemaReversed = deepFreeze({
      ...frozenSchema,
      rules: [...frozenSchema.rules].reverse(),
    });
    const frozenValues = deepFreeze<ProductConfigurationValues>({
      mode: 'manual',
      features: ['registro'],
      voltage: { value: '220', unit: 'VCA' },
    });

    const r1 = evaluateConfiguration(frozenSchema, frozenValues);
    const r2 = evaluateConfiguration(frozenSchemaReversed, frozenValues);
    expect(r1.messages.map((m) => m.id)).toEqual(['msg-a-rule', 'msg-b-rule']);
    expect(r1).toEqual(r2);

    // Serialización, resumen y clave estable de línea
    expect(serializeConfigurationValues({ a: '1', b: '', c: Number.NaN })).toEqual({ a: '1' });
    expect(buildCartLineKey('p1', 'v1', { b: '2', a: '1' })).toBe(
      buildCartLineKey('p1', 'v1', { a: '1', b: '2' })
    );
    expect(formatConfigurationSummary(baseSchema, { mode: 'auto', features: ['registro'] })).toEqual([
      { label: 'Modo de operación', value: 'Automático' },
      { label: 'Tensión', value: '220 VCA' },
      { label: 'Funciones', value: 'Registro' },
    ]);
  });
});
