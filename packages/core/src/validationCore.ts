import type { QuantityWithUnitValue } from './types/site';

/**
 * Núcleo puro de validación reutilizado entre formularios técnicos de servicios
 * (`technicalForm.ts`) y el motor de configuración de productos (`ProductConfigurationEngine.ts`).
 *
 * Sin dependencias de React, DOM ni almacenamiento.
 */

export interface NumericConstraintSpec {
  min?: number;
  max?: number;
  step?: number;
}

export interface TextConstraintSpec {
  minLength?: number;
  maxLength?: number;
  pattern?: string;
}

export function isQuantityWithUnit(value: unknown): value is QuantityWithUnitValue {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    'value' in value &&
    'unit' in value
  );
}

export function isRawValuePresent(value: unknown): boolean {
  if (value === undefined || value === null) return false;
  if (typeof value === 'boolean') return true;
  if (typeof value === 'number') return true;
  if (typeof value === 'string') return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;
  if (isQuantityWithUnit(value)) {
    return String(value.value ?? '').trim().length > 0;
  }
  return true;
}

export function isValueFilled(value: unknown): boolean {
  if (value === undefined || value === null) return false;
  if (typeof value === 'boolean') return true;
  if (typeof value === 'number') return Number.isFinite(value);
  if (typeof value === 'string') return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;
  if (isQuantityWithUnit(value)) {
    return String(value.value ?? '').trim().length > 0;
  }
  return false;
}

export function extractFiniteNumber(value: unknown): number | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === 'boolean' || value === null || value === undefined || Array.isArray(value)) {
    return null;
  }
  const raw = isQuantityWithUnit(value) ? value.value : value;
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : null;
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (trimmed === '') return null;
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

export function validateRegexPattern(pattern: string): { valid: boolean; regex?: RegExp; error?: string } {
  try {
    return { valid: true, regex: new RegExp(pattern) };
  } catch (err) {
    return {
      valid: false,
      error: err instanceof Error ? err.message : 'Expresión regular inválida.',
    };
  }
}

export function validateNumericConstraints(
  value: unknown,
  label: string,
  constraints?: NumericConstraintSpec
): string | null {
  const num = extractFiniteNumber(value);
  if (num === null) {
    return `Ingresa un valor numérico válido y finito para "${label}".`;
  }
  if (!constraints) return null;

  if (constraints.min !== undefined && Number.isFinite(constraints.min) && num < constraints.min) {
    return `El valor mínimo para "${label}" es ${constraints.min}.`;
  }
  if (constraints.max !== undefined && Number.isFinite(constraints.max) && num > constraints.max) {
    return `El valor máximo para "${label}" es ${constraints.max}.`;
  }
  if (constraints.step !== undefined && Number.isFinite(constraints.step) && constraints.step > 0) {
    const base = constraints.min !== undefined && Number.isFinite(constraints.min) ? constraints.min : 0;
    const stepStr = String(constraints.step);
    const decimals = stepStr.includes('.') ? stepStr.split('.')[1].length : 0;
    const scale = 10 ** Math.min(decimals, 8);
    const scaledDelta = Math.round((num - base) * scale);
    const scaledStep = Math.round(constraints.step * scale);
    if (scaledStep > 0 && scaledDelta % scaledStep !== 0) {
      return `El valor de "${label}" debe ser múltiplo de ${constraints.step}.`;
    }
  }
  return null;
}

export function validateTextConstraints(
  value: unknown,
  label: string,
  constraints?: TextConstraintSpec
): string | null {
  if (typeof value !== 'string') {
    return `El valor de "${label}" debe ser texto.`;
  }
  const text = value.trim();
  if (!constraints) return null;

  if (constraints.minLength !== undefined && text.length < constraints.minLength) {
    return `"${label}" requiere al menos ${constraints.minLength} caracteres.`;
  }
  if (constraints.maxLength !== undefined && text.length > constraints.maxLength) {
    return `"${label}" permite máximo ${constraints.maxLength} caracteres.`;
  }
  if (constraints.pattern) {
    const compiled = validateRegexPattern(constraints.pattern);
    if (compiled.valid && compiled.regex && !compiled.regex.test(text)) {
      return `El formato de "${label}" no coincide con la validación configurada.`;
    }
  }
  return null;
}

export function validateUnitAllowed(
  unit: string,
  allowedUnits: string[] | undefined,
  label: string
): string | null {
  if (!allowedUnits || allowedUnits.length === 0) return null;
  const normalized = unit.trim();
  if (!normalized || !allowedUnits.includes(normalized)) {
    return `La unidad "${normalized || '(vacía)'}" no está permitida para "${label}". Unidades válidas: ${allowedUnits.join(', ')}.`;
  }
  return null;
}

export function validateSelectedOptions(
  value: unknown,
  allowedValues: string[],
  isMultiple: boolean,
  label: string
): string | null {
  if (allowedValues.length === 0) {
    return `El parámetro "${label}" no tiene opciones válidas configuradas.`;
  }
  const allowedSet = new Set(allowedValues);

  if (isMultiple) {
    if (!Array.isArray(value)) {
      return `El parámetro "${label}" requiere una lista de opciones válidas.`;
    }
    for (const item of value) {
      if (typeof item !== 'string' || !allowedSet.has(item)) {
        return `La opción "${String(item)}" no existe en "${label}".`;
      }
    }
    return null;
  }

  if (typeof value !== 'string') {
    return `El parámetro "${label}" requiere seleccionar una opción válida.`;
  }
  if (!allowedSet.has(value)) {
    return `La opción "${value}" no existe en "${label}".`;
  }
  return null;
}

export function detectCircularDependencies(graph: Map<string, Set<string>>): string[] {
  const cycles: string[] = [];
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const stack: string[] = [];

  const dfs = (node: string) => {
    if (visited.has(node)) return;
    visiting.add(node);
    stack.push(node);

    const neighbors = graph.get(node);
    if (neighbors) {
      const sortedNeighbors = Array.from(neighbors).sort((a, b) => a.localeCompare(b));
      for (const next of sortedNeighbors) {
        if (visiting.has(next)) {
          const cycleStart = stack.indexOf(next);
          const cycle = [...stack.slice(cycleStart), next].join(' -> ');
          const msg = `Dependencia circular detectada: ${cycle}.`;
          if (!cycles.includes(msg)) {
            cycles.push(msg);
          }
        } else if (!visited.has(next)) {
          dfs(next);
        }
      }
    }

    stack.pop();
    visiting.delete(node);
    visited.add(node);
  };

  const sortedNodes = Array.from(graph.keys()).sort((a, b) => a.localeCompare(b));
  for (const node of sortedNodes) {
    dfs(node);
  }

  return cycles;
}
