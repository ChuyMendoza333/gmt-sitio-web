import { AlertTriangle, Info, Wrench } from 'lucide-react';
import type { QuoteLineItem } from '@gmt/core';

interface QuoteTechnicalSummaryProps {
  lines: QuoteLineItem[];
  generalRequirements?: string;
  warnings: string[];
  missingInfo: string[];
  requiresEngineeringReview: boolean;
}

export function QuoteTechnicalSummary({
  lines,
  generalRequirements,
  warnings,
  missingInfo,
  requiresEngineeringReview,
}: QuoteTechnicalSummaryProps) {
  return (
    <div className="space-y-4">
      {requiresEngineeringReview && (
        <div className="flex items-start gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">
          <Wrench className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            <strong>Revisión de ingeniería requerida:</strong> una o más partidas requieren validación técnica por GMT antes de poder emitir una cotización formal. Esto no te impide exportar tu solicitud.
          </span>
        </div>
      )}

      {missingInfo.length > 0 && (
        <div className="rounded-md border border-[#1E3249] bg-[#07111C] p-3 text-xs text-[#CBD5E1]">
          <p className="inline-flex items-center gap-1.5 font-semibold text-[#38BDF8]">
            <Info className="h-3.5 w-3.5" aria-hidden="true" />
            Información opcional o pendiente detectada
          </p>
          <ul className="mt-1.5 list-disc space-y-1 pl-5 text-[11px] text-[#94A3B8]">
            {missingInfo.map((m, idx) => (
              <li key={idx}>{m}</li>
            ))}
          </ul>
        </div>
      )}

      {warnings.length > 0 && (
        <div className="rounded-md border border-orange-500/40 bg-orange-500/10 p-3 text-xs text-orange-200">
          <p className="inline-flex items-center gap-1.5 font-semibold">
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            Advertencias técnicas y de borrador
          </p>
          <ul className="mt-1.5 list-disc space-y-1 pl-5 text-[11px]">
            {warnings.map((w, idx) => (
              <li key={idx}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="space-y-2">
        <p className="text-xs font-medium text-[#94A3B8]">
          Detalle técnico consolidado ({lines.length} partida{lines.length === 1 ? '' : 's'})
        </p>
        {lines.length === 0 ? (
          <p className="rounded-md border border-[#1E3249] bg-[#07111C] p-3 text-xs text-[#94A3B8]">
            Sin partidas seleccionadas.
          </p>
        ) : (
          <ul className="space-y-2">
            {lines.map((line) => (
              <li
                key={line.id}
                className="rounded-md border border-[#1E3249] bg-[#07111C] p-3 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[#F1F5F9]">
                    {line.sku ? `${line.sku} · ` : ''}
                    {line.title}
                  </span>
                  <span className="font-['IBM_Plex_Mono'] text-[11px] text-[#94A3B8] tabular-nums">
                    x{line.quantity}
                  </span>
                </div>
                {line.configurationSummary && line.configurationSummary.length > 0 && (
                  <ul className="mt-2 space-y-0.5 border-l border-[#1E3249] pl-2.5 text-[11px] text-[#CBD5E1]">
                    {line.configurationSummary.map((p, i) => (
                      <li key={i}>
                        <span className="text-[#94A3B8]">{p.label}:</span> {p.value}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {generalRequirements?.trim() && (
        <div className="rounded-md border border-[#1E3249] bg-[#07111C] p-3 text-xs">
          <p className="font-medium text-[#94A3B8]">Requisitos adicionales</p>
          <p className="mt-1 whitespace-pre-wrap text-[#CBD5E1]">{generalRequirements.trim()}</p>
        </div>
      )}
    </div>
  );
}
