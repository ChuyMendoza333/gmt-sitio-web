import type { ProductCurrency } from './types/site';

/**
 * Aritmética monetaria exacta en unidades mínimas enteras (centavos, escala 100).
 *
 * Reglas:
 * - Todo importe comercial se convierte a entero en centavos antes de sumar/restar/multiplicar.
 * - Los porcentajes se calculan con redondeo explícito half-up (`>= 0.5` hacia magnitud mayor).
 * - Nunca se convierte `null` o `undefined` a `0`: un precio ausente permanece inválido/ausente.
 * - No depende de React ni del DOM.
 */

export const MINOR_UNIT_SCALE = 100;

/**
 * Redondeo entero half-up simétrico para valores positivos y negativos.
 */
function roundHalfUpBigInt(numerator: bigint, denominator: bigint): bigint {
  if (denominator <= 0n) {
    throw new Error('El denominador debe ser positivo.');
  }
  const negative = numerator < 0n;
  const absNum = negative ? -numerator : numerator;
  const quotient = absNum / denominator;
  const remainder = absNum % denominator;
  const rounded = remainder * 2n >= denominator ? quotient + 1n : quotient;
  return negative ? -rounded : rounded;
}

/**
 * Convierte un número o cadena decimal a `BigInt` escalado por `scaleDigits` decimales
 * con redondeo half-up exacto si tiene más decimales.
 */
function parseDecimalToScaledBigInt(value: number | string, extraScaleDigits: number): bigint | null {
  if (typeof value === 'number' && !Number.isFinite(value)) return null;
  const str = (typeof value === 'number' ? formatPlainDecimal(value) : value).trim();
  const match = /^([+-]?)(\d+)(?:\.(\d+))?$/.exec(str);
  if (!match) return null;

  const sign = match[1] === '-' ? -1n : 1n;
  const intPart = match[2];
  const fracPart = match[3] ?? '';
  const targetDigits = extraScaleDigits;

  if (fracPart.length <= targetDigits) {
    const padded = fracPart.padEnd(targetDigits, '0');
    return sign * BigInt(intPart + padded);
  }

  const keep = fracPart.slice(0, targetDigits);
  const dropped = fracPart.slice(targetDigits);
  const scaled = BigInt(intPart + keep);
  const denom = 10n ** BigInt(dropped.length);
  const num = BigInt(dropped);
  const rounded = num * 2n >= denom ? scaled + 1n : scaled;
  return sign * rounded;
}

function formatPlainDecimal(value: number): string {
  const str = String(value);
  if (!/[eE]/.test(str)) return str;
  const [mantissa, expStr] = str.split(/[eE]/);
  const exp = Number(expStr);
  const negative = mantissa.startsWith('-');
  const unsigned = negative ? mantissa.slice(1) : mantissa;
  const [intPart, fracPart = ''] = unsigned.split('.');
  const digits = intPart + fracPart;
  const decimalPos = intPart.length + exp;

  let expanded: string;
  if (decimalPos <= 0) {
    expanded = `0.${'0'.repeat(-decimalPos)}${digits}`;
  } else if (decimalPos >= digits.length) {
    expanded = `${digits}${'0'.repeat(decimalPos - digits.length)}`;
  } else {
    expanded = `${digits.slice(0, decimalPos)}.${digits.slice(decimalPos)}`;
  }
  return negative ? `-${expanded}` : expanded;
}

/**
 * Convierte un importe en unidad mayor (ej. MXN/USD) a centavos enteros.
 * Devuelve `null` si el valor es `null`, `undefined`, `NaN` o infinito.
 */
export function toMinorUnits(value: number | null | undefined): number | null {
  if (value === null || value === undefined || typeof value !== 'number' || !Number.isFinite(value)) {
    return null;
  }
  const scaled = parseDecimalToScaledBigInt(value, 2);
  if (scaled === null) return null;
  const asNum = Number(scaled);
  return Number.isSafeInteger(asNum) ? asNum : null;
}

/**
 * Convierte centavos enteros a unidad mayor exacta a 2 decimales.
 */
export function fromMinorUnits(minor: number): number {
  if (!Number.isFinite(minor)) return 0;
  return Number((Math.trunc(minor) / MINOR_UNIT_SCALE).toFixed(2));
}

/**
 * Aplica un porcentaje exacto (ej. `10` = +10%, `-12.5` = -12.5%, `16` = +16%)
 * a un importe en centavos usando `BigInt` y redondeo half-up.
 */
export function applyPercentMinor(baseMinor: number, percent: number): number | null {
  if (!Number.isFinite(baseMinor) || !Number.isFinite(percent)) return null;
  const pctScaled = parseDecimalToScaledBigInt(percent, 6);
  if (pctScaled === null) return null;
  const numerator = BigInt(Math.trunc(baseMinor)) * pctScaled;
  const result = roundHalfUpBigInt(numerator, 100_000_000n);
  const asNum = Number(result);
  return Number.isSafeInteger(asNum) ? asNum : null;
}

/**
 * Multiplica un importe en centavos por una cantidad entera positiva.
 */
export function multiplyMinor(unitMinor: number, quantity: number): number {
  const safeUnit = Math.trunc(unitMinor);
  const safeQty = Math.trunc(quantity);
  return safeUnit * safeQty;
}

/**
 * Suma segura de centavos enteros.
 */
export function sumMinor(values: number[]): number {
  let acc = 0;
  for (const v of values) {
    if (Number.isSafeInteger(v)) acc += v;
  }
  return acc;
}

/**
 * Indica si un valor de precio representa un importe válido no negativo y finito.
 */
export function isValidNonNegativePrice(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

/**
 * Valida una fecha de vigencia comercial `YYYY-MM-DD`.
 */
export function isPromoDateValid(
  promoValidUntil: string | undefined,
  referenceDate?: string | Date
): boolean {
  if (!promoValidUntil) return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(promoValidUntil)) return false;
  const today =
    referenceDate === undefined
      ? new Date().toISOString().slice(0, 10)
      : referenceDate instanceof Date
        ? referenceDate.toISOString().slice(0, 10)
        : referenceDate.slice(0, 10);
  return promoValidUntil >= today;
}

/**
 * Formatea centavos enteros en formato legible conservando moneda.
 */
export function formatMinorCurrency(
  minor: number,
  currency: ProductCurrency = 'MXN',
  options?: { showDecimals?: boolean }
): string {
  const major = fromMinorUnits(minor);
  const hasCents = Math.abs(Math.trunc(minor)) % 100 !== 0;
  const useDecimals = options?.showDecimals ?? hasCents;
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency,
    minimumFractionDigits: useDecimals ? 2 : 0,
    maximumFractionDigits: useDecimals ? 2 : 0,
  }).format(major);
}

/**
 * Formatea un importe entero en pesos mexicanos (MXN) sin decimales.
 */
export function formatMXN(value: number): string {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    maximumFractionDigits: 0,
  }).format(value);
}
