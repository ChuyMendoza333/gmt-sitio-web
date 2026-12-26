import { formatMinorCurrency, type QuoteCalculationResult } from '@gmt/core';

export interface QuoteCommercialSummaryProps {
  totals: QuoteCalculationResult;
  title?: string;
}

export function QuoteCommercialSummary({
  totals,
  title = 'Referencias económicas disponibles',
}: QuoteCommercialSummaryProps) {
  return (
    <div className="rounded-md border border-[#1E3249] bg-[#07111C] p-4">
      <div className="flex items-center justify-between gap-2 border-b border-[#1E3249] pb-2">
        <p className="text-xs font-semibold text-[#F8FAFC]">{title}</p>
        <span className="font-['IBM_Plex_Mono'] text-[10px] text-[#94A3B8]">
          {totals.currency}
        </span>
      </div>

      <dl className="mt-3 space-y-1.5 text-xs">
        <div className="flex justify-between gap-3 text-[#CBD5E1]">
          <dt>Subtotal conocido</dt>
          <dd className="font-['IBM_Plex_Mono'] tabular-nums text-[#F1F5F9]">
            {formatMinorCurrency(totals.knownSubtotalMinor, totals.currency)}
          </dd>
        </div>

        {totals.linesDiscountMinor > 0 && (
          <div className="flex justify-between gap-3 text-[#CBD5E1]">
            <dt>Descuentos en partidas</dt>
            <dd className="font-['IBM_Plex_Mono'] tabular-nums text-emerald-300">
              -{formatMinorCurrency(totals.linesDiscountMinor, totals.currency)}
            </dd>
          </div>
        )}

        {totals.globalDiscountMinor > 0 && (
          <div className="flex justify-between gap-3 text-[#CBD5E1]">
            <dt>Descuento global</dt>
            <dd className="font-['IBM_Plex_Mono'] tabular-nums text-emerald-300">
              -{formatMinorCurrency(totals.globalDiscountMinor, totals.currency)}
            </dd>
          </div>
        )}

        {totals.additionalCostsKnownMinor > 0 && (
          <div className="flex justify-between gap-3 text-[#CBD5E1]">
            <dt>Costos adicionales conocidos</dt>
            <dd className="font-['IBM_Plex_Mono'] tabular-nums text-[#F1F5F9]">
              {formatMinorCurrency(totals.additionalCostsKnownMinor, totals.currency)}
            </dd>
          </div>
        )}

        {totals.taxAmountMinor !== null && totals.taxRatePercent !== null && (
          <div className="flex justify-between gap-3 text-[#CBD5E1]">
            <dt>Impuesto ({totals.taxRatePercent}%)</dt>
            <dd className="font-['IBM_Plex_Mono'] tabular-nums text-[#F1F5F9]">
              {formatMinorCurrency(totals.taxAmountMinor, totals.currency)}
            </dd>
          </div>
        )}

        <div className="flex justify-between gap-3 border-t border-[#1E3249] pt-2 text-sm font-semibold text-[#F8FAFC]">
          <dt>{totals.hasPendingPrices ? 'Importe final' : 'Referencia total'}</dt>
          <dd className="font-['IBM_Plex_Mono'] tabular-nums text-[#38BDF8]">
            {totals.hasPendingPrices
              ? 'Pendiente de determinar'
              : formatMinorCurrency(totals.totalMinor, totals.currency)}
          </dd>
        </div>

        {totals.advanceAmountMinor !== null && totals.advancePercent !== null && !totals.hasPendingPrices && (
          <>
            <div className="flex justify-between gap-3 text-[#CBD5E1]">
              <dt>Anticipo ({totals.advancePercent}%)</dt>
              <dd className="font-['IBM_Plex_Mono'] tabular-nums">
                {formatMinorCurrency(totals.advanceAmountMinor, totals.currency)}
              </dd>
            </div>
            <div className="flex justify-between gap-3 text-[#CBD5E1]">
              <dt>Saldo</dt>
              <dd className="font-['IBM_Plex_Mono'] tabular-nums">
                {formatMinorCurrency(totals.balanceAmountMinor ?? 0, totals.currency)}
              </dd>
            </div>
          </>
        )}
      </dl>

      <div className="mt-3 space-y-1 text-[11px] leading-relaxed text-[#94A3B8]">
        {totals.hasPendingPrices && (
          <p className="text-amber-200">
            Existen {totals.pendingLineIds.length + totals.pendingAdditionalCostIds.length} partida(s) o cargo(s) sin precio definido. El subtotal conocido no equivale al importe final.
          </p>
        )}
        {totals.hasCurrencyMismatch && (
          <p className="text-orange-200">
            Hay partidas en moneda distinta a {totals.currency}; no se mezclan ni convierten automáticamente.
          </p>
        )}
        {!totals.isDefinitive && (
          <p>
            Documento no vinculante: únicamente el entorno administrativo de GMT puede autorizar precios y emitir una cotización formal.
          </p>
        )}
      </div>
    </div>
  );
}
