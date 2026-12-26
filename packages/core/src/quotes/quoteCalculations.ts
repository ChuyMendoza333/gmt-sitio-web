import type {
  QuoteAdditionalCost,
  QuoteCalculationLineBreakdown,
  QuoteCalculationResult,
  QuoteCommercialConditions,
  QuoteDiscountSpec,
  QuoteLineItem,
} from '../types/quotes';
import type { ProductCurrency } from '../types/site';
import {
  applyPercentMinor,
  fromMinorUnits,
  isValidNonNegativePrice,
  multiplyMinor,
  sumMinor,
  toMinorUnits,
} from '../money';

export const QUOTE_CALCULATION_ORDER = [
  'line_gross_subtotal',
  'line_discount',
  'known_subtotal',
  'global_discount',
  'additional_costs',
  'tax',
  'total',
  'advance_and_balance',
] as const;

export interface CalculateQuoteTotalsInput {
  lines: QuoteLineItem[];
  additionalCosts?: QuoteAdditionalCost[];
  globalDiscount?: QuoteDiscountSpec;
  conditions: QuoteCommercialConditions;
  hasValidationErrors?: boolean;
}

function computeDiscountMinor(
  baseMinor: number,
  discount: QuoteDiscountSpec | undefined,
  label: string,
  invalidValueReasons: string[]
): number {
  if (!discount) return 0;
  if (!Number.isFinite(discount.value) || discount.value < 0) {
    invalidValueReasons.push(`Descuento inválido en "${label}" (negativo o no finito).`);
    return 0;
  }
  if (discount.value === 0) return 0;
  const rawMinor =
    discount.mode === 'fixed'
      ? (toMinorUnits(discount.value) ?? 0)
      : (applyPercentMinor(baseMinor, Math.min(100, discount.value)) ?? 0);
  return Math.min(Math.max(0, rawMinor), Math.max(0, baseMinor));
}

export function calculateQuoteTotals(input: CalculateQuoteTotalsInput): QuoteCalculationResult {
  const {
    lines,
    additionalCosts = [],
    globalDiscount,
    conditions,
    hasValidationErrors = false,
  } = input;

  const currency: ProductCurrency = conditions.currency ?? 'MXN';
  const lineBreakdowns: QuoteCalculationLineBreakdown[] = [];
  const pendingLineIds: string[] = [];
  const pendingAdditionalCostIds: string[] = [];
  const currencyMismatchReasons: string[] = [];
  const invalidValueReasons: string[] = [];

  let knownSubtotalMinor = 0;
  let knownTaxableLinesMinor = 0;
  let linesDiscountMinor = 0;
  let requiresEngineeringReview = false;

  for (const line of lines) {
    if (line.requiresEngineeringReview) {
      requiresEngineeringReview = true;
    }
    const safeQty =
      Number.isFinite(line.quantity) && line.quantity >= 1
        ? Math.floor(line.quantity)
        : 0;
    if (safeQty === 0) {
      invalidValueReasons.push(`La partida "${line.title}" tiene una cantidad inválida.`);
    }

    if (line.currency && line.currency !== currency) {
      currencyMismatchReasons.push(
        `La partida "${line.title}" está en ${line.currency} y no se suma directamente a ${currency}.`
      );
      lineBreakdowns.push({
        lineId: line.id,
        unitPriceMinor: null,
        grossSubtotalMinor: null,
        discountMinor: 0,
        netSubtotalMinor: null,
        isPendingPrice: true,
      });
      pendingLineIds.push(line.id);
      continue;
    }

    if (line.unitPrice === null || line.unitPrice === undefined) {
      pendingLineIds.push(line.id);
      lineBreakdowns.push({
        lineId: line.id,
        unitPriceMinor: null,
        grossSubtotalMinor: null,
        discountMinor: 0,
        netSubtotalMinor: null,
        isPendingPrice: true,
      });
      continue;
    }

    if (!isValidNonNegativePrice(line.unitPrice)) {
      invalidValueReasons.push(`La partida "${line.title}" tiene un precio unitario inválido.`);
      pendingLineIds.push(line.id);
      lineBreakdowns.push({
        lineId: line.id,
        unitPriceMinor: null,
        grossSubtotalMinor: null,
        discountMinor: 0,
        netSubtotalMinor: null,
        isPendingPrice: true,
      });
      continue;
    }

    const unitPriceMinor = toMinorUnits(line.unitPrice) ?? 0;
    const grossSubtotalMinor = multiplyMinor(unitPriceMinor, Math.max(1, safeQty));
    const discountMinor = computeDiscountMinor(
      grossSubtotalMinor,
      line.discount,
      line.title,
      invalidValueReasons
    );
    const netSubtotalMinor = Math.max(0, grossSubtotalMinor - discountMinor);

    knownSubtotalMinor = sumMinor([knownSubtotalMinor, netSubtotalMinor]);
    linesDiscountMinor = sumMinor([linesDiscountMinor, discountMinor]);
    if (line.isTaxable !== false) {
      knownTaxableLinesMinor = sumMinor([knownTaxableLinesMinor, netSubtotalMinor]);
    }

    lineBreakdowns.push({
      lineId: line.id,
      unitPriceMinor,
      grossSubtotalMinor,
      discountMinor,
      netSubtotalMinor,
      isPendingPrice: false,
    });
  }

  const globalDiscountMinor = computeDiscountMinor(
    knownSubtotalMinor,
    globalDiscount,
    'descuento global',
    invalidValueReasons
  );

  const globalDiscountOnTaxableMinor =
    knownSubtotalMinor > 0 && knownTaxableLinesMinor > 0 && globalDiscountMinor > 0
      ? Math.min(
          knownTaxableLinesMinor,
          Math.round((globalDiscountMinor * knownTaxableLinesMinor) / knownSubtotalMinor)
        )
      : 0;

  let additionalCostsKnownMinor = 0;
  let additionalCostsTaxableMinor = 0;
  for (const cost of additionalCosts) {
    if (cost.amount === null || cost.amount === undefined) {
      pendingAdditionalCostIds.push(cost.id);
      continue;
    }
    if (!isValidNonNegativePrice(cost.amount)) {
      invalidValueReasons.push(`El costo adicional "${cost.label}" tiene un importe inválido.`);
      pendingAdditionalCostIds.push(cost.id);
      continue;
    }
    const costMinor = toMinorUnits(cost.amount) ?? 0;
    additionalCostsKnownMinor = sumMinor([additionalCostsKnownMinor, costMinor]);
    if (cost.isTaxable !== false) {
      additionalCostsTaxableMinor = sumMinor([additionalCostsTaxableMinor, costMinor]);
    }
  }

  const netBeforeTaxMinor = Math.max(
    0,
    knownSubtotalMinor - globalDiscountMinor + additionalCostsKnownMinor
  );
  const taxableBaseMinor = Math.max(
    0,
    knownTaxableLinesMinor - globalDiscountOnTaxableMinor + additionalCostsTaxableMinor
  );

  let taxRatePercent: number | null = null;
  let taxAmountMinor: number | null = null;
  if (conditions.taxRatePercent !== null && conditions.taxRatePercent !== undefined) {
    if (
      !Number.isFinite(conditions.taxRatePercent) ||
      conditions.taxRatePercent < 0 ||
      conditions.taxRatePercent > 100
    ) {
      invalidValueReasons.push('La tasa de impuesto configurada es inválida (debe estar entre 0 y 100).');
    } else {
      taxRatePercent = conditions.taxRatePercent;
      taxAmountMinor = applyPercentMinor(taxableBaseMinor, taxRatePercent) ?? 0;
    }
  }

  const totalMinor = sumMinor([netBeforeTaxMinor, taxAmountMinor ?? 0]);

  let advancePercent: number | null = null;
  let advanceAmountMinor: number | null = null;
  let balanceAmountMinor: number | null = null;
  if (conditions.advancePercent !== null && conditions.advancePercent !== undefined) {
    if (
      !Number.isFinite(conditions.advancePercent) ||
      conditions.advancePercent < 0 ||
      conditions.advancePercent > 100
    ) {
      invalidValueReasons.push('El porcentaje de anticipo configurado es inválido (debe estar entre 0 y 100).');
    } else {
      advancePercent = conditions.advancePercent;
      advanceAmountMinor = applyPercentMinor(totalMinor, advancePercent) ?? 0;
      balanceAmountMinor = Math.max(0, totalMinor - advanceAmountMinor);
    }
  }

  const hasPendingPrices = pendingLineIds.length > 0 || pendingAdditionalCostIds.length > 0;
  const hasCurrencyMismatch = currencyMismatchReasons.length > 0;
  const isDefinitive =
    !hasPendingPrices &&
    !hasCurrencyMismatch &&
    !requiresEngineeringReview &&
    !hasValidationErrors &&
    invalidValueReasons.length === 0 &&
    lines.length > 0;

  return {
    currency,
    lineBreakdowns,
    knownSubtotalMinor,
    knownSubtotal: fromMinorUnits(knownSubtotalMinor),
    linesDiscountMinor,
    linesDiscount: fromMinorUnits(linesDiscountMinor),
    globalDiscountMinor,
    globalDiscount: fromMinorUnits(globalDiscountMinor),
    additionalCostsKnownMinor,
    additionalCostsKnown: fromMinorUnits(additionalCostsKnownMinor),
    taxableBaseMinor,
    taxRatePercent,
    taxAmountMinor,
    taxAmount: taxAmountMinor !== null ? fromMinorUnits(taxAmountMinor) : null,
    totalMinor,
    total: fromMinorUnits(totalMinor),
    advancePercent,
    advanceAmountMinor,
    advanceAmount: advanceAmountMinor !== null ? fromMinorUnits(advanceAmountMinor) : null,
    balanceAmountMinor,
    balanceAmount: balanceAmountMinor !== null ? fromMinorUnits(balanceAmountMinor) : null,
    hasPendingPrices,
    pendingLineIds,
    pendingAdditionalCostIds,
    hasCurrencyMismatch,
    currencyMismatchReasons,
    invalidValueReasons,
    requiresEngineeringReview,
    isDefinitive,
  };
}
