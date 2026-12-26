import { useState } from 'react';
import { GitBranch, Lock, Send } from 'lucide-react';
import {
  QUOTE_LIFECYCLE_LABELS,
  formatMinorCurrency,
  formatRevisionLabel,
  type FormalQuoteDocument,
} from '@gmt/core';

interface QuoteRevisionManagerProps {
  document: FormalQuoteDocument;
  canIssue: boolean;
  issueErrors: string[];
  onIssue: (reason: string) => void;
  onCreateRevision: (reason: string) => void;
}

export function QuoteRevisionManager({
  document,
  canIssue,
  issueErrors,
  onIssue,
  onCreateRevision,
}: QuoteRevisionManagerProps) {
  const [reason, setReason] = useState('');

  return (
    <div className="space-y-5">
      <div className="rounded-md border border-[#1E3249] bg-[#07111C] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-['IBM_Plex_Mono'] text-xs font-semibold text-[#38BDF8]">
              {document.folio} · {formatRevisionLabel(document.revisionNumber)}
            </p>
            <p className="mt-0.5 text-xs text-[#CBD5E1]">
              Estado actual: <strong>{QUOTE_LIFECYCLE_LABELS[document.status]}</strong>
              {document.isFrozenSnapshot && (
                <span className="ml-2 inline-flex items-center gap-1 text-emerald-300">
                  <Lock className="h-3 w-3" aria-hidden="true" />
                  Instantánea congelada
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-3">
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Motivo de emisión o nueva revisión (opcional)"
            className="h-9 w-full rounded-md border border-[#26405D] bg-[#0D1B2A] px-3 text-xs text-[#F1F5F9] placeholder:text-[#64748B]"
          />

          <div className="flex flex-wrap gap-2">
            {!document.isFrozenSnapshot && (
              <button
                type="button"
                disabled={!canIssue}
                onClick={() => {
                  onIssue(reason.trim() || 'Emisión de cotización formal');
                  setReason('');
                }}
                className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-md bg-[#0284C7] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0369A1] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                Emitir y congelar instantánea
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                onCreateRevision(reason.trim() || 'Ajuste comercial / técnico');
                setReason('');
              }}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-md border border-[#2A425E] bg-[#0D1B2A] px-4 py-1.5 text-xs font-medium text-[#F1F5F9] hover:border-[#38BDF8]"
            >
              <GitBranch className="h-3.5 w-3.5" aria-hidden="true" />
              Crear nueva revisión ({formatRevisionLabel(document.revisionNumber + 1)})
            </button>
          </div>

          {!document.isFrozenSnapshot && issueErrors.length > 0 && (
            <ul className="list-disc space-y-1 pl-5 text-[11px] text-rose-300">
              {issueErrors.map((err, i) => (
                <li key={i}>{err}</li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div>
        <p className="mb-2 text-xs font-semibold text-[#F8FAFC]">
          Historial de revisiones e instantáneas ({document.revisions.length})
        </p>
        {document.revisions.length === 0 ? (
          <p className="rounded-md border border-[#1E3249] bg-[#07111C] p-3 text-xs text-[#94A3B8]">
            Aún no hay revisiones emitidas. Al emitir la cotización, se guardará una instantánea inmutable de partidas, precios y condiciones.
          </p>
        ) : (
          <ul className="space-y-2">
            {[...document.revisions].reverse().map((rev) => (
              <li
                key={`${rev.folio}-r${rev.revisionNumber}-${rev.createdAt}`}
                className="rounded-md border border-[#1E3249] bg-[#07111C] p-3 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-['IBM_Plex_Mono'] font-semibold text-[#38BDF8]">
                    {rev.folio} · {formatRevisionLabel(rev.revisionNumber)}
                  </span>
                  <span className="font-['IBM_Plex_Mono'] text-[#F1F5F9] tabular-nums">
                    {formatMinorCurrency(rev.totals.totalMinor, rev.totals.currency)}{' '}
                    {rev.totals.currency}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[#94A3B8]">
                  {rev.reason || 'Sin motivo registrado'} ·{' '}
                  {new Date(rev.issuedAt ?? rev.createdAt).toLocaleString('es-MX')} ·{' '}
                  {rev.lines.length} partida(s)
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
