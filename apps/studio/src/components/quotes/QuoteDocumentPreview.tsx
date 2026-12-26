import { Printer, X } from 'lucide-react';
import {
  QUOTE_LIFECYCLE_LABELS,
  formatMinorCurrency,
  formatRevisionLabel,
  toMinorUnits,
  type FormalQuoteDocument,
} from '@gmt/core';

interface QuoteDocumentPreviewProps {
  document: FormalQuoteDocument;
  onClose?: () => void;
}

export function QuoteDocumentPreview({ document, onClose }: QuoteDocumentPreviewProps) {
  const { companySnapshot: company, client, conditions, totals } = document;

  const fmt = (minor: number | null) =>
    minor === null ? 'Pendiente' : formatMinorCurrency(minor, totals.currency);

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#1E3249] bg-[#07111C] p-3">
        <p className="text-xs text-[#CBD5E1]">
          Vista previa imprimible de la cotización comercial{' '}
          <strong className="font-['IBM_Plex_Mono'] text-[#38BDF8]">
            {document.folio} {formatRevisionLabel(document.revisionNumber)}
          </strong>
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#0284C7] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0369A1]"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            Imprimir / PDF
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#2A425E] px-3 py-1.5 text-xs text-[#CBD5E1] hover:border-[#38BDF8]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Cerrar
            </button>
          )}
        </div>
      </div>

      <article className="gmt-print-document mx-auto max-w-4xl rounded-lg border border-slate-200 bg-white p-8 text-slate-900 shadow-sm sm:p-10">
        <header className="flex flex-col justify-between gap-4 border-b border-slate-300 pb-6 sm:flex-row sm:items-start">
          <div>
            <h2 className="font-['Manrope'] text-xl font-bold tracking-tight text-slate-900">
              {company.legalName}
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              {[company.city, company.country].filter(Boolean).join(', ')}
            </p>
            <p className="mt-0.5 text-xs text-slate-600">
              {[company.email, company.phone].filter(Boolean).join(' · ')}
            </p>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-700">
              Cotización comercial
            </p>
            <p className="mt-1 font-['IBM_Plex_Mono'] text-lg font-bold text-slate-900">
              {document.folio}
            </p>
            <p className="font-['IBM_Plex_Mono'] text-xs text-slate-600">
              Revisión: {formatRevisionLabel(document.revisionNumber)} · Estado:{' '}
              {QUOTE_LIFECYCLE_LABELS[document.status]}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Emisión:{' '}
              {document.issuedAt
                ? new Date(document.issuedAt).toLocaleDateString('es-MX')
                : 'Borrador sin emitir'}
            </p>
            {document.validUntil && (
              <p className="text-xs text-slate-600">Vigencia: {document.validUntil}</p>
            )}
          </div>
        </header>

        <section className="mt-6 grid grid-cols-1 gap-4 border-b border-slate-200 pb-5 text-xs sm:grid-cols-2">
          <div>
            <p className="font-semibold uppercase tracking-wider text-slate-500">Cliente</p>
            <p className="mt-1 font-semibold text-slate-900">{client.company || 'Sin empresa'}</p>
            <p className="text-slate-700">{client.clientName || 'Sin contacto'}</p>
            {client.rfc && <p className="text-slate-600">RFC: {client.rfc}</p>}
            <p className="text-slate-600">
              {[client.email, client.phone].filter(Boolean).join(' · ')}
            </p>
          </div>
          <div>
            <p className="font-semibold uppercase tracking-wider text-slate-500">
              Referencia de proyecto
            </p>
            <p className="mt-1 text-slate-900">
              {document.projectReference || client.projectReference || 'No especificada'}
            </p>
            {client.sector && <p className="text-slate-600">Sector: {client.sector}</p>}
            {conditions.deliveryTime && (
              <p className="text-slate-600">Tiempo de entrega: {conditions.deliveryTime}</p>
            )}
          </div>
        </section>

        <section className="mt-6">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b-2 border-slate-300 text-[11px] uppercase tracking-wider text-slate-600">
                <th className="py-2 pr-2">#</th>
                <th className="py-2 pr-2">Descripción</th>
                <th className="py-2 px-2 text-right">Cant.</th>
                <th className="py-2 px-2 text-right">P. unitario</th>
                <th className="py-2 px-2 text-right">Desc.</th>
                <th className="py-2 pl-2 text-right">Importe</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {document.lines.map((line, idx) => {
                const bd = totals.lineBreakdowns.find((b) => b.lineId === line.id);
                const unitMinor =
                  line.unitPrice !== null ? toMinorUnits(line.unitPrice) : null;
                return (
                  <tr key={line.id} className="align-top">
                    <td className="py-3 pr-2 font-['IBM_Plex_Mono'] text-slate-500">
                      {idx + 1}
                    </td>
                    <td className="py-3 pr-2">
                      <p className="font-semibold text-slate-900">
                        {line.sku ? `${line.sku} — ` : ''}
                        {line.title}
                      </p>
                      {line.technicalDescription && (
                        <p className="mt-0.5 text-[11px] text-slate-600">
                          {line.technicalDescription}
                        </p>
                      )}
                      {line.configurationSummary && line.configurationSummary.length > 0 && (
                        <p className="mt-1 text-[11px] text-slate-600">
                          {line.configurationSummary
                            .map((p) => `${p.label}: ${p.value}`)
                            .join(' · ')}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-2 text-right font-['IBM_Plex_Mono'] tabular-nums">
                      {line.quantity}
                    </td>
                    <td className="py-3 px-2 text-right font-['IBM_Plex_Mono'] tabular-nums">
                      {unitMinor !== null ? fmt(unitMinor) : 'Pendiente'}
                    </td>
                    <td className="py-3 px-2 text-right font-['IBM_Plex_Mono'] tabular-nums text-slate-600">
                      {bd && bd.discountMinor > 0 ? `-${fmt(bd.discountMinor)}` : '—'}
                    </td>
                    <td className="py-3 pl-2 text-right font-['IBM_Plex_Mono'] font-medium tabular-nums">
                      {bd?.netSubtotalMinor !== null && bd?.netSubtotalMinor !== undefined
                        ? fmt(bd.netSubtotalMinor)
                        : 'Pendiente'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>

        <section className="mt-6 flex justify-end border-t border-slate-200 pt-5">
          <dl className="w-full max-w-xs space-y-1.5 text-xs">
            <div className="flex justify-between">
              <dt className="text-slate-600">Subtotal conocido</dt>
              <dd className="font-['IBM_Plex_Mono'] tabular-nums">{fmt(totals.knownSubtotalMinor)}</dd>
            </div>
            {totals.globalDiscountMinor > 0 && (
              <div className="flex justify-between">
                <dt className="text-slate-600">Descuento global</dt>
                <dd className="font-['IBM_Plex_Mono'] tabular-nums">
                  -{fmt(totals.globalDiscountMinor)}
                </dd>
              </div>
            )}
            {document.additionalCosts.map((c) => (
              <div key={c.id} className="flex justify-between">
                <dt className="text-slate-600">{c.label}</dt>
                <dd className="font-['IBM_Plex_Mono'] tabular-nums">
                  {c.amount === null ? 'Pendiente' : fmt(toMinorUnits(c.amount))}
                </dd>
              </div>
            ))}
            {totals.taxAmountMinor !== null && totals.taxRatePercent !== null && (
              <div className="flex justify-between">
                <dt className="text-slate-600">
                  {conditions.taxLabel || 'Impuesto'} ({totals.taxRatePercent}%)
                </dt>
                <dd className="font-['IBM_Plex_Mono'] tabular-nums">{fmt(totals.taxAmountMinor)}</dd>
              </div>
            )}
            <div className="flex justify-between border-t border-slate-300 pt-2 text-sm font-bold text-slate-900">
              <dt>{totals.hasPendingPrices ? 'Total parcial (pendiente)' : `Total (${totals.currency})`}</dt>
              <dd className="font-['IBM_Plex_Mono'] tabular-nums">{fmt(totals.totalMinor)}</dd>
            </div>
            {totals.advanceAmountMinor !== null && totals.advancePercent !== null && (
              <>
                <div className="flex justify-between text-slate-700">
                  <dt>Anticipo ({totals.advancePercent}%)</dt>
                  <dd className="font-['IBM_Plex_Mono'] tabular-nums">
                    {fmt(totals.advanceAmountMinor)}
                  </dd>
                </div>
                <div className="flex justify-between text-slate-700">
                  <dt>Saldo</dt>
                  <dd className="font-['IBM_Plex_Mono'] tabular-nums">
                    {fmt(totals.balanceAmountMinor)}
                  </dd>
                </div>
              </>
            )}
          </dl>
        </section>

        {(conditions.paymentTerms ||
          conditions.warranty ||
          conditions.scope ||
          conditions.exclusions ||
          conditions.commercialTerms) && (
          <section className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-200 pt-5 text-[11px] text-slate-700 sm:grid-cols-2">
            {conditions.paymentTerms && (
              <div>
                <p className="font-semibold text-slate-900">Condiciones de pago</p>
                <p className="mt-0.5 whitespace-pre-wrap">{conditions.paymentTerms}</p>
              </div>
            )}
            {conditions.warranty && (
              <div>
                <p className="font-semibold text-slate-900">Garantía</p>
                <p className="mt-0.5 whitespace-pre-wrap">{conditions.warranty}</p>
              </div>
            )}
            {conditions.scope && (
              <div>
                <p className="font-semibold text-slate-900">Alcance</p>
                <p className="mt-0.5 whitespace-pre-wrap">{conditions.scope}</p>
              </div>
            )}
            {conditions.exclusions && (
              <div>
                <p className="font-semibold text-slate-900">Exclusiones</p>
                <p className="mt-0.5 whitespace-pre-wrap">{conditions.exclusions}</p>
              </div>
            )}
            {conditions.commercialTerms && (
              <div className="sm:col-span-2">
                <p className="font-semibold text-slate-900">Condiciones comerciales</p>
                <p className="mt-0.5 whitespace-pre-wrap">{conditions.commercialTerms}</p>
              </div>
            )}
          </section>
        )}

        <footer className="mt-8 border-t border-slate-300 pt-4 text-[10px] leading-relaxed text-slate-500">
          Esta es una cotización comercial de referencia; <strong>NO constituye una factura fiscal ni CFDI</strong>. Los precios, plazos y condiciones están sujetos a la vigencia y revisiones aquí indicadas.
        </footer>
      </article>
    </div>
  );
}
