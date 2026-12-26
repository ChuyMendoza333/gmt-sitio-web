import type {
  QuoteRequest,
  ServiceItem,
  ServiceTechnicalResponses,
  TechnicalFieldDefinition,
  TechnicalFieldType,
  TechnicalFieldValue,
} from './types/site';
import { formatMXN } from './money';
import {
  detectCircularDependencies,
  isQuantityWithUnit,
  isRawValuePresent,
  isValueFilled,
  validateNumericConstraints,
  validateRegexPattern,
  validateSelectedOptions,
  validateTextConstraints,
  validateUnitAllowed,
} from './validationCore';

export { isValueFilled };

export const TECHNICAL_FIELD_TYPE_LABELS: Record<TechnicalFieldType, string> = {
  text: 'Texto corto',
  textarea: 'Texto largo',
  number: 'Número',
  select: 'Selección única',
  multiselect: 'Selección múltiple',
  boolean: 'Sí / No (booleano)',
  dimension: 'Dimensión con unidad',
  electrical: 'Magnitud eléctrica con unidad',
  date: 'Fecha',
  document: 'Referencia documental',
};

export const DEFAULT_UNITS_BY_TYPE: Partial<Record<TechnicalFieldType, string[]>> = {
  dimension: ['mm', 'cm', 'm', 'in', 'ft'],
  electrical: ['VCA', 'VCD', 'A', 'mA', 'W', 'kW', 'HP', 'Hz', 'Ω'],
};

export interface TechnicalFormSchemaValidationReport {
  errors: string[];
  warnings: string[];
  circularDependencies: string[];
  brokenReferences: string[];
}

export function sortFields(fields?: TechnicalFieldDefinition[]): TechnicalFieldDefinition[] {
  if (!Array.isArray(fields)) return [];
  return [...fields].sort((a, b) => {
    const diff = a.order - b.order;
    if (diff !== 0) return diff;
    return a.id.localeCompare(b.id);
  });
}

function getAllowedUnitsForField(field: TechnicalFieldDefinition): string[] | undefined {
  if (field.unitOptions && field.unitOptions.length > 0) return field.unitOptions;
  if (field.unit) return [field.unit];
  return DEFAULT_UNITS_BY_TYPE[field.type];
}

function cloneFieldValue(value: TechnicalFieldValue): TechnicalFieldValue {
  if (Array.isArray(value)) return [...value];
  if (isQuantityWithUnit(value)) return { value: value.value, unit: value.unit };
  return value;
}

export function isFieldVisible(
  field: TechnicalFieldDefinition,
  responses: ServiceTechnicalResponses
): boolean {
  const cond = field.condition;
  if (!cond || !cond.fieldId) return true;
  const targetValue = responses[cond.fieldId];

  switch (cond.operator) {
    case 'filled':
      return isValueFilled(targetValue);
    case 'equals': {
      if (typeof targetValue === 'boolean') {
        return targetValue === Boolean(cond.value === true || cond.value === 'true');
      }
      if (isQuantityWithUnit(targetValue)) {
        return targetValue.value.trim() === String(cond.value ?? '').trim();
      }
      return String(targetValue ?? '') === String(cond.value ?? '');
    }
    case 'not_equals': {
      if (typeof targetValue === 'boolean') {
        return targetValue !== Boolean(cond.value === true || cond.value === 'true');
      }
      if (isQuantityWithUnit(targetValue)) {
        return targetValue.value.trim() !== String(cond.value ?? '').trim();
      }
      return String(targetValue ?? '') !== String(cond.value ?? '');
    }
    case 'includes': {
      const expected = String(cond.value ?? '');
      if (Array.isArray(targetValue)) {
        return targetValue.includes(expected);
      }
      return String(targetValue ?? '').toLowerCase().includes(expected.toLowerCase());
    }
    default:
      return true;
  }
}

export function getEffectiveFieldValue(
  field: TechnicalFieldDefinition,
  responses: ServiceTechnicalResponses
): TechnicalFieldValue {
  if (field.id in responses && responses[field.id] !== undefined) {
    return cloneFieldValue(responses[field.id]);
  }
  if (field.type === 'dimension' || field.type === 'electrical') {
    const fallbackUnit =
      field.unit || field.unitOptions?.[0] || DEFAULT_UNITS_BY_TYPE[field.type]?.[0] || '';
    if (isQuantityWithUnit(field.defaultValue)) {
      return { value: field.defaultValue.value, unit: field.defaultValue.unit || fallbackUnit };
    }
    if (
      field.defaultValue !== undefined &&
      field.defaultValue !== null &&
      !Array.isArray(field.defaultValue)
    ) {
      return { value: String(field.defaultValue), unit: fallbackUnit };
    }
    return { value: '', unit: fallbackUnit };
  }
  return cloneFieldValue(field.defaultValue as TechnicalFieldValue);
}

export function validateTechnicalFormSchema(
  fields: TechnicalFieldDefinition[]
): TechnicalFormSchemaValidationReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  const brokenReferences: string[] = [];

  const fieldMap = new Map<string, TechnicalFieldDefinition>();
  for (const field of fields) {
    if (!field.id.trim()) {
      errors.push('Todos los campos técnicos deben tener un identificador.');
      continue;
    }
    if (fieldMap.has(field.id)) {
      errors.push(`ID de campo técnico duplicado ("${field.id}").`);
    } else {
      fieldMap.set(field.id, field);
    }
    if (!field.label.trim()) {
      errors.push(`El campo técnico "${field.id}" no tiene etiqueta.`);
    }
    if (field.type === 'select' || field.type === 'multiselect') {
      const options = field.options ?? [];
      if (options.length === 0) {
        warnings.push(`El campo "${field.label || field.id}" es de selección pero no tiene opciones.`);
      }
      const seen = new Set<string>();
      for (const opt of options) {
        if (seen.has(opt)) {
          errors.push(`Opción duplicada ("${opt}") en el campo "${field.label || field.id}".`);
        }
        seen.add(opt);
      }
    }
    const rules = field.validations;
    if (rules) {
      if (rules.min !== undefined && rules.max !== undefined && rules.min > rules.max) {
        errors.push(`Rango numérico inválido en "${field.label || field.id}": min > max.`);
      }
      if (
        rules.minLength !== undefined &&
        rules.maxLength !== undefined &&
        rules.minLength > rules.maxLength
      ) {
        errors.push(`Rango de longitud inválido en "${field.label || field.id}": minLength > maxLength.`);
      }
      if (rules.pattern) {
        const regexCheck = validateRegexPattern(rules.pattern);
        if (!regexCheck.valid) {
          errors.push(
            `Expresión regular inválida en "${field.label || field.id}": ${regexCheck.error}`
          );
        }
      }
    }
  }

  const graph = new Map<string, Set<string>>();
  for (const field of fields) {
    const depId = field.condition?.fieldId?.trim();
    if (!depId) continue;
    if (!fieldMap.has(depId)) {
      const msg = `El campo "${field.label || field.id}" referencia un campo inexistente ("${depId}").`;
      brokenReferences.push(msg);
      errors.push(msg);
    } else {
      if (!graph.has(field.id)) graph.set(field.id, new Set());
      graph.get(field.id)!.add(depId);
    }
  }

  const circularDependencies = detectCircularDependencies(graph);
  errors.push(...circularDependencies);

  return { errors, warnings, circularDependencies, brokenReferences };
}

export function formatFieldValue(
  field: TechnicalFieldDefinition,
  value: TechnicalFieldValue
): string {
  if (!isValueFilled(value)) return '';
  if (typeof value === 'boolean') return value ? 'Sí' : 'No';
  if (Array.isArray(value)) return value.join(', ');
  if (isQuantityWithUnit(value)) {
    return `${value.value.trim()} ${value.unit || field.unit || ''}`.trim();
  }
  const str = String(value).trim();
  if (field.unit && field.type === 'number') {
    return `${str} ${field.unit}`;
  }
  return str;
}

export function validateTechnicalFields(
  fields: TechnicalFieldDefinition[],
  responses: ServiceTechnicalResponses
): Record<string, string> {
  const errors: Record<string, string> = {};
  const sorted = sortFields(fields);

  const effectiveResponses: ServiceTechnicalResponses = { ...responses };
  for (const field of sorted) {
    if (!(field.id in effectiveResponses) || effectiveResponses[field.id] === undefined) {
      const eff = getEffectiveFieldValue(field, responses);
      if (eff !== undefined) effectiveResponses[field.id] = eff;
    }
  }

  for (const field of sorted) {
    if (!isFieldVisible(field, effectiveResponses)) continue;
    const rawValue = getEffectiveFieldValue(field, responses);
    const present = isRawValuePresent(rawValue);
    const filled = isValueFilled(rawValue);

    if (field.required && !present) {
      errors[field.id] = `El campo "${field.label}" es obligatorio.`;
      continue;
    }

    if (!present) continue;

    if (field.type === 'number' || field.type === 'dimension' || field.type === 'electrical') {
      const numErr = validateNumericConstraints(rawValue, field.label, field.validations);
      if (numErr) {
        errors[field.id] = numErr;
        continue;
      }
      if ((field.type === 'dimension' || field.type === 'electrical') && isQuantityWithUnit(rawValue)) {
        const unitErr = validateUnitAllowed(
          rawValue.unit,
          getAllowedUnitsForField(field),
          field.label
        );
        if (unitErr) {
          errors[field.id] = unitErr;
        }
      }
      continue;
    }

    if (field.type === 'select' || field.type === 'multiselect') {
      const optErr = validateSelectedOptions(
        rawValue,
        field.options ?? [],
        field.type === 'multiselect',
        field.label
      );
      if (optErr) {
        errors[field.id] = optErr;
      }
      continue;
    }

    if (field.type === 'boolean') {
      if (typeof rawValue !== 'boolean') {
        errors[field.id] = `El campo "${field.label}" requiere una respuesta Sí / No.`;
      }
      continue;
    }

    if (field.type === 'text' || field.type === 'textarea' || field.type === 'document') {
      if (!filled && field.required) {
        errors[field.id] = `El campo "${field.label}" es obligatorio.`;
        continue;
      }
      const txtErr = validateTextConstraints(rawValue, field.label, field.validations);
      if (txtErr) {
        errors[field.id] = txtErr;
      }
    }
  }

  return errors;
}

export function buildStructuredTechnicalSummary(
  services: ServiceItem[],
  selectedServiceIds: string[],
  responsesByService: Record<string, ServiceTechnicalResponses>
): Array<{
  serviceId: string;
  serviceTitle: string;
  parameters: Array<{ label: string; value: string }>;
}> {
  const result: Array<{
    serviceId: string;
    serviceTitle: string;
    parameters: Array<{ label: string; value: string }>;
  }> = [];

  for (const serviceId of selectedServiceIds) {
    const service = services.find((s) => s.id === serviceId);
    if (!service) continue;
    const responses = responsesByService[serviceId] ?? {};
    const fields = sortFields(service.customFields);
    const effectiveResponses: ServiceTechnicalResponses = { ...responses };
    for (const field of fields) {
      if (!(field.id in effectiveResponses) || effectiveResponses[field.id] === undefined) {
        const eff = getEffectiveFieldValue(field, responses);
        if (eff !== undefined) effectiveResponses[field.id] = eff;
      }
    }
    const parameters: Array<{ label: string; value: string }> = [];

    for (const field of fields) {
      if (!isFieldVisible(field, effectiveResponses)) continue;
      const val = getEffectiveFieldValue(field, responses);
      const formatted = formatFieldValue(field, val);
      if (formatted) {
        parameters.push({ label: field.label, value: formatted });
      }
    }

    result.push({
      serviceId: service.id,
      serviceTitle: service.title,
      parameters,
    });
  }

  return result;
}

export function buildPlainTextQuoteExport(params: {
  companyName: string;
  folio?: string;
  selectedServices: Array<{ serviceId: string; title: string; indicativeRateMXN: number }>;
  technicalSummary: ReturnType<typeof buildStructuredTechnicalSummary>;
  cartItems: Array<{ sku: string; name: string; quantity: number; unitPriceMXN: number | null }>;
  notes?: string;
  estimatedTotalMXN: number;
  hasCustomPricingItems: boolean;
  contact?: Pick<QuoteRequest, 'clientName' | 'company' | 'email' | 'phone' | 'sector' | 'urgency'>;
}): string {
  const lines: string[] = [];
  lines.push(`RESUMEN TÉCNICO DE BORRADOR — ${params.companyName}`);
  if (params.folio) lines.push(`Folio local de referencia: ${params.folio}`);
  lines.push(`Fecha: ${new Date().toLocaleString('es-MX')}`);
  lines.push('Aviso: Este documento es un borrador indicativo; NO constituye una cotización definitiva ni fue enviado a un servidor.');
  lines.push('');

  if (params.contact) {
    lines.push('--- DATOS DE CONTACTO (NO ALMACENADOS) ---');
    lines.push(`Nombre: ${params.contact.clientName}`);
    lines.push(`Empresa: ${params.contact.company}`);
    lines.push(`Correo: ${params.contact.email}`);
    lines.push(`Teléfono: ${params.contact.phone}`);
    lines.push(`Sector: ${params.contact.sector}`);
    lines.push(`Horizonte: ${params.contact.urgency}`);
    lines.push('');
  }

  lines.push('--- SERVICIOS SELECCIONADOS ---');
  if (params.selectedServices.length === 0) {
    lines.push('(Ninguno)');
  } else {
    for (const srv of params.selectedServices) {
      const rate = srv.indicativeRateMXN > 0 ? `Ref. ${formatMXN(srv.indicativeRateMXN)} MXN` : 'A medida';
      lines.push(`• ${srv.title} [${srv.serviceId}] — ${rate}`);
      const tech = params.technicalSummary.find((t) => t.serviceId === srv.serviceId);
      if (tech && tech.parameters.length > 0) {
        for (const p of tech.parameters) {
          lines.push(`   - ${p.label}: ${p.value}`);
        }
      }
    }
  }
  lines.push('');

  lines.push('--- EQUIPOS DEL CATÁLOGO ---');
  if (params.cartItems.length === 0) {
    lines.push('(Ninguno)');
  } else {
    for (const item of params.cartItems) {
      const price = item.unitPriceMXN !== null ? formatMXN(item.unitPriceMXN) : 'Bajo cotización';
      lines.push(`• ${item.sku} — ${item.name} x${item.quantity} (${price})`);
    }
  }
  lines.push('');

  if (params.notes?.trim()) {
    lines.push('--- NOTAS TÉCNICAS ---');
    lines.push(params.notes.trim());
    lines.push('');
  }

  lines.push('--- REFERENCIA INDICATIVA ---');
  lines.push(
    `Total referencial antes de IVA: ${formatMXN(params.estimatedTotalMXN)} MXN${
      params.hasCustomPricingItems ? ' (+ partidas bajo cotización técnica)' : ''
    }`
  );
  return lines.join('\n');
}
