import { describe, expect, it } from 'vitest';
import {
  buildStructuredTechnicalSummary,
  getEffectiveFieldValue,
  isFieldVisible,
  validateTechnicalFields,
  validateTechnicalFormSchema,
} from '@gmt/core';
import type { ServiceItem, TechnicalFieldDefinition } from '@gmt/core';

describe('technicalForm — validación y auditoría de formularios técnicos de servicios', () => {
  it('valida números y rechaza valores no finitos incluso SIN objeto validations', () => {
    const fields: TechnicalFieldDefinition[] = [
      { id: 'qty', label: 'Cantidad de estaciones', type: 'number', required: false, order: 1 },
      { id: 'volt', label: 'Tensión', type: 'electrical', required: false, order: 2 },
    ];

    expect(validateTechnicalFields(fields, { qty: Number.NaN }).qty).toContain('finito');
    expect(validateTechnicalFields(fields, { qty: Number.POSITIVE_INFINITY }).qty).toContain('finito');
    expect(validateTechnicalFields(fields, { qty: Number.NEGATIVE_INFINITY }).qty).toContain('finito');
    expect(
      validateTechnicalFields(fields, { volt: { value: 'abc', unit: 'VCA' } }).volt
    ).toContain('finito');
    expect(
      validateTechnicalFields(fields, { qty: 4, volt: { value: '440', unit: 'VCA' } })
    ).toEqual({});
  });

  it('rechaza opciones no permitidas en select y multiselect sin depender de validations', () => {
    const fields: TechnicalFieldDefinition[] = [
      {
        id: 'plc',
        label: 'Marca PLC',
        type: 'select',
        options: ['Siemens', 'Allen-Bradley', 'Delta'],
        required: true,
        order: 1,
      },
      {
        id: 'comm',
        label: 'Protocolos',
        type: 'multiselect',
        options: ['Modbus TCP', 'PROFINET'],
        required: false,
        order: 2,
      },
    ];

    expect(validateTechnicalFields(fields, { plc: 'Desconocida' }).plc).toContain('no existe');
    expect(
      validateTechnicalFields(fields, { plc: 'Siemens', comm: ['Modbus TCP', 'CANopen'] }).comm
    ).toContain('CANopen');
    expect(
      validateTechnicalFields(fields, { plc: 'Siemens', comm: ['Modbus TCP'] })
    ).toEqual({});
  });

  it('rechaza unidades no permitidas en dimension y electrical', () => {
    const fields: TechnicalFieldDefinition[] = [
      {
        id: 'len',
        label: 'Longitud',
        type: 'dimension',
        unitOptions: ['mm', 'm'],
        required: true,
        order: 1,
      },
      {
        id: 'power',
        label: 'Potencia',
        type: 'electrical',
        required: false,
        order: 2,
      },
    ];

    expect(
      validateTechnicalFields(fields, { len: { value: '120', unit: 'kg' } }).len
    ).toContain('kg');
    expect(
      validateTechnicalFields(fields, {
        len: { value: '2.5', unit: 'm' },
        power: { value: '15', unit: 'PSI' },
      }).power
    ).toContain('PSI');
    expect(
      validateTechnicalFields(fields, {
        len: { value: '2.5', unit: 'm' },
        power: { value: '15', unit: 'HP' },
      })
    ).toEqual({});
  });

  it('resuelve valores iniciales y respeta campos ocultos (incluyendo not_equals en magnitudes con unidad)', () => {
    const fields: TechnicalFieldDefinition[] = [
      {
        id: 'has_plc',
        label: 'Incluye PLC',
        type: 'boolean',
        defaultValue: false,
        required: true,
        order: 1,
      },
      {
        id: 'plc_model',
        label: 'Modelo PLC',
        type: 'text',
        required: true,
        order: 2,
        condition: { fieldId: 'has_plc', operator: 'equals', value: true },
      },
      {
        id: 'voltage',
        label: 'Tensión',
        type: 'electrical',
        unit: 'VCA',
        defaultValue: '440',
        required: false,
        order: 3,
      },
      {
        id: 'transformer_note',
        label: 'Nota de transformador',
        type: 'text',
        required: false,
        order: 4,
        condition: { fieldId: 'voltage', operator: 'not_equals', value: '440' },
      },
    ];

    expect(getEffectiveFieldValue(fields[2], {})).toEqual({ value: '440', unit: 'VCA' });
    // Con defaultValue false, plc_model queda oculto y no falla aunque sea required
    expect(validateTechnicalFields(fields, {})).toEqual({});
    // Con voltage.value === '440', transformer_note permanece oculto
    expect(
      isFieldVisible(fields[3], { voltage: { value: '440', unit: 'VCA' } })
    ).toBe(false);
    expect(
      isFieldVisible(fields[3], { voltage: { value: '220', unit: 'VCA' } })
    ).toBe(true);

    const service: ServiceItem = {
      id: 'srv-test',
      slug: 'srv-test',
      index: '01',
      title: 'Servicio prueba',
      summary: '',
      deliverables: [],
      typicalDuration: '2 semanas',
      indicativeRateMXN: 5000,
      customFields: fields,
    };
    const summary = buildStructuredTechnicalSummary([service], ['srv-test'], {});
    expect(summary[0].parameters).toEqual([
      { label: 'Incluye PLC', value: 'No' },
      { label: 'Tensión', value: '440 VCA' },
    ]);
  });

  it('no colapsa ante expresiones regulares inválidas en ejecución y las reporta en auditoría', () => {
    const fields: TechnicalFieldDefinition[] = [
      {
        id: 'serial',
        label: 'Número de serie',
        type: 'text',
        required: true,
        order: 1,
        validations: { pattern: '(unclosed' },
      },
    ];

    const audit = validateTechnicalFormSchema(fields);
    expect(audit.errors.some((e) => e.includes('Expresión regular inválida'))).toBe(true);
    expect(validateTechnicalFields(fields, { serial: 'SN-100' })).toEqual({});
  });

  it('detecta dependencias circulares y referencias inexistentes en validateTechnicalFormSchema', () => {
    const fields: TechnicalFieldDefinition[] = [
      {
        id: 'a',
        label: 'Campo A',
        type: 'boolean',
        required: false,
        order: 1,
        condition: { fieldId: 'b', operator: 'equals', value: true },
      },
      {
        id: 'b',
        label: 'Campo B',
        type: 'boolean',
        required: false,
        order: 2,
        condition: { fieldId: 'a', operator: 'equals', value: true },
      },
      {
        id: 'c',
        label: 'Campo C',
        type: 'text',
        required: false,
        order: 3,
        condition: { fieldId: 'ghost', operator: 'filled' },
      },
      {
        id: 'd',
        label: 'Campo D',
        type: 'number',
        required: false,
        order: 4,
        validations: { min: 10, max: 5 },
      },
    ];

    const audit = validateTechnicalFormSchema(fields);
    expect(audit.circularDependencies.length).toBeGreaterThan(0);
    expect(audit.brokenReferences.length).toBe(1);
    expect(audit.errors.some((e) => e.includes('min > max'))).toBe(true);
  });
});
