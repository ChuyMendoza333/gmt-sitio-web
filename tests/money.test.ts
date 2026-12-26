import { describe, expect, it } from 'vitest';
import {
  applyPercentMinor,
  formatMinorCurrency,
  fromMinorUnits,
  isPromoDateValid,
  isValidNonNegativePrice,
  multiplyMinor,
  sumMinor,
  toMinorUnits,
} from '@gmt/core';

describe('money — aritmética monetaria exacta en centavos', () => {
  it('elimina deriva de punto flotante en sumas y multiplicaciones clásicas', () => {
    const a = toMinorUnits(0.1);
    const b = toMinorUnits(0.2);
    expect(a).toBe(10);
    expect(b).toBe(20);
    expect(fromMinorUnits(sumMinor([a!, b!]))).toBe(0.3);

    const unit = toMinorUnits(19.99)!;
    expect(multiplyMinor(unit, 3)).toBe(5997);
    expect(fromMinorUnits(multiplyMinor(unit, 3))).toBe(59.97);
  });

  it('aplica redondeo half-up exacto en conversiones y porcentajes', () => {
    expect(toMinorUnits(100.005)).toBe(10001);
    expect(toMinorUnits(100.004)).toBe(10000);
    expect(toMinorUnits(-1.005)).toBe(-101);

    // 100.00 MXN * 16% = 16.00 MXN (1600 centavos)
    expect(applyPercentMinor(10000, 16)).toBe(1600);
    // 10.05 MXN * 10% = 1.005 -> half-up 1.01 MXN (101 centavos)
    expect(applyPercentMinor(1005, 10)).toBe(101);
    // Porcentaje negativo exacto
    expect(applyPercentMinor(10000, -12.5)).toBe(-1250);
    // Notación científica pequeña
    expect(toMinorUnits(1e-7)).toBe(0);
    expect(applyPercentMinor(1000000, 0.005)).toBe(50);
  });

  it('no convierte null, undefined, NaN o Infinity a 0', () => {
    expect(toMinorUnits(null)).toBeNull();
    expect(toMinorUnits(undefined)).toBeNull();
    expect(toMinorUnits(Number.NaN)).toBeNull();
    expect(toMinorUnits(Number.POSITIVE_INFINITY)).toBeNull();
    expect(toMinorUnits(Number.NEGATIVE_INFINITY)).toBeNull();
    expect(applyPercentMinor(1000, Number.NaN)).toBeNull();
    expect(applyPercentMinor(Number.POSITIVE_INFINITY, 10)).toBeNull();
  });

  it('valida precios no negativos finitos y cero explícito', () => {
    expect(isValidNonNegativePrice(0)).toBe(true);
    expect(isValidNonNegativePrice(42500.5)).toBe(true);
    expect(isValidNonNegativePrice(-0.01)).toBe(false);
    expect(isValidNonNegativePrice(Number.NaN)).toBe(false);
    expect(isValidNonNegativePrice(Number.POSITIVE_INFINITY)).toBe(false);
    expect(isValidNonNegativePrice(null)).toBe(false);
    expect(isValidNonNegativePrice(undefined)).toBe(false);
    expect(isValidNonNegativePrice('100')).toBe(false);
  });

  it('evalúa vigencia de promociones de manera determinista', () => {
    expect(isPromoDateValid(undefined, '2026-06-15')).toBe(true);
    expect(isPromoDateValid('2026-06-15', '2026-06-15')).toBe(true);
    expect(isPromoDateValid('2026-06-16', '2026-06-15')).toBe(true);
    expect(isPromoDateValid('2026-06-14', '2026-06-15')).toBe(false);
    expect(isPromoDateValid('2026-06-15', new Date('2026-06-15T12:00:00Z'))).toBe(true);
    expect(isPromoDateValid('fecha-invalida', '2026-06-15')).toBe(false);
  });

  it('formatea importes en centavos respetando moneda y decimales', () => {
    expect(formatMinorCurrency(4250000, 'MXN')).toContain('42,500');
    expect(formatMinorCurrency(5997, 'USD')).toContain('59.97');
    expect(formatMinorCurrency(10000, 'MXN', { showDecimals: true })).toContain('100.00');
  });
});
