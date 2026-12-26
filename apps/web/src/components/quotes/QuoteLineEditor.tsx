import { Copy, Minus, Plus, Trash2, Wrench } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  formatMXN,
  type QuoteCartItem,
  type QuoteSelectedService,
} from '@gmt/core';

interface QuoteLineEditorProps {
  selectedServices: QuoteSelectedService[];
  cartItems: QuoteCartItem[];
  catalogSlugsById: Record<string, string>;
  onRemoveService: (serviceId: string) => void;
  onUpdateCartQuantity: (lineKey: string, delta: number) => void;
  onRemoveCartItem: (lineKey: string) => void;
  onDuplicateCartItem?: (lineKey: string) => void;
  compact?: boolean;
}

export function QuoteLineEditor({
  selectedServices,
  cartItems,
  catalogSlugsById,
  onRemoveService,
  onUpdateCartQuantity,
  onRemoveCartItem,
  onDuplicateCartItem,
  compact = false,
}: QuoteLineEditorProps) {
  if (selectedServices.length === 0 && cartItems.length === 0) {
    return (
      <p className="rounded-md border border-[#1E3249] bg-[#07111C] p-4 text-xs text-[#94A3B8]">
        Aún no has agregado servicios ni equipos. Puedes avanzar y describir tus requerimientos en la etapa de requisitos adicionales.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {selectedServices.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-medium text-[#94A3B8]">
            Servicios de ingeniería ({selectedServices.length})
          </p>
          <ul className="divide-y divide-[#1E3249] rounded-md border border-[#1E3249] bg-[#07111C]">
            {selectedServices.map((srv) => {
              const flagged = srv.isRemoved || srv.isUnpublished;
              return (
                <li key={srv.serviceId} className="flex items-start justify-between gap-3 p-3 text-xs">
                  <div className="min-w-0">
                    <p className={`font-medium ${flagged ? 'text-[#FDE68A]' : 'text-[#F1F5F9]'}`}>
                      {srv.index}. {srv.title}
                      {flagged && (
                        <span className="ml-1.5 text-[11px] font-normal">
                          ({srv.isUnpublished ? 'no publicado' : 'retirado'})
                        </span>
                      )}
                    </p>
                    <p className="mt-0.5 font-['IBM_Plex_Mono'] text-[11px] text-[#94A3B8] tabular-nums">
                      {srv.indicativeRateMXN > 0
                        ? `Ref. ${formatMXN(srv.indicativeRateMXN)} MXN`
                        : 'Pendiente de determinar (a medida)'}
                    </p>
                    {srv.priceChanged && (
                      <p className="mt-0.5 text-[11px] text-[#FCD34D]">
                        Tarifa indicativa actualizada respecto a tu borrador previo.
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveService(srv.serviceId)}
                    aria-label={`Quitar ${srv.title}`}
                    className="shrink-0 cursor-pointer rounded p-1 text-[#94A3B8] hover:bg-[#112236] hover:text-[#F87171]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {cartItems.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-medium text-[#94A3B8]">
            Equipos, variantes y configuraciones ({cartItems.length})
          </p>
          <ul className="divide-y divide-[#1E3249] rounded-md border border-[#1E3249] bg-[#07111C]">
            {cartItems.map((item) => {
              const flagged = item.isRemoved || !item.available;
              const key = item.lineKey ?? item.catalogId;
              const productSlug = catalogSlugsById[item.catalogId];
              return (
                <li key={key} className="flex items-start justify-between gap-3 p-3">
                  <div className="min-w-0 flex-1">
                    <p
                      className={`truncate text-sm font-medium ${
                        flagged ? 'text-[#FDE68A]' : 'text-[#F1F5F9]'
                      }`}
                    >
                      {item.name}
                      {item.variantLabel ? ` — ${item.variantLabel}` : ''}
                    </p>
                    <p className="mt-0.5 font-['IBM_Plex_Mono'] text-xs text-[#94A3B8] tabular-nums">
                      {item.sku} ·{' '}
                      {item.isRemoved
                        ? 'Retirado del catálogo'
                        : !item.available
                          ? 'No disponible'
                          : item.unitPriceMXN === null
                            ? 'Precio pendiente de determinar'
                            : item.unitPriceMXN === 0
                              ? `${formatMXN(0)} (precio cero explícito)`
                              : formatMXN(item.unitPriceMXN)}
                    </p>
                    {item.requiresEngineeringReview && (
                      <p className="mt-1 inline-flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-200">
                        <Wrench className="h-3 w-3" aria-hidden="true" />
                        {item.isPreliminaryEstimate
                          ? 'Estimado preliminar · Revisión de ingeniería requerida'
                          : 'Revisión de ingeniería requerida'}
                      </p>
                    )}
                    {!compact && item.configurationSummary && item.configurationSummary.length > 0 && (
                      <ul className="mt-2 space-y-0.5 border-l border-[#1E3249] pl-2.5 text-[11px] text-[#CBD5E1]">
                        {item.configurationSummary.slice(0, 6).map((cfg, idx) => (
                          <li key={`${key}-cfg-${idx}`}>
                            <span className="text-[#94A3B8]">{cfg.label}:</span> {cfg.value}
                          </li>
                        ))}
                        {item.configurationSummary.length > 6 && (
                          <li className="text-[#94A3B8]">
                            +{item.configurationSummary.length - 6} parámetro(s) adicionales
                          </li>
                        )}
                      </ul>
                    )}
                    {!item.isRemoved && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onUpdateCartQuantity(key, -1)}
                          aria-label={`Reducir cantidad de ${item.name}`}
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-[#2A425E] text-[#F1F5F9] hover:border-[#38BDF8]"
                        >
                          <Minus className="h-3 w-3" aria-hidden="true" />
                        </button>
                        <span className="w-6 text-center font-['IBM_Plex_Mono'] text-xs font-medium text-[#F1F5F9] tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateCartQuantity(key, 1)}
                          aria-label={`Aumentar cantidad de ${item.name}`}
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-[#2A425E] text-[#F1F5F9] hover:border-[#38BDF8]"
                        >
                          <Plus className="h-3 w-3" aria-hidden="true" />
                        </button>
                        {onDuplicateCartItem && (
                          <button
                            type="button"
                            onClick={() => onDuplicateCartItem(key)}
                            className="ml-1 inline-flex h-7 cursor-pointer items-center gap-1 rounded border border-[#2A425E] px-2 text-[11px] text-[#CBD5E1] hover:border-[#38BDF8] hover:text-[#F8FAFC]"
                            title="Duplicar línea"
                          >
                            <Copy className="h-3 w-3" aria-hidden="true" />
                            Duplicar
                          </button>
                        )}
                        {productSlug && (
                          <Link
                            to={`/catalogo/${productSlug}`}
                            className="text-[11px] text-[#38BDF8] hover:underline"
                          >
                            Ver ficha
                          </Link>
                        )}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveCartItem(key)}
                    aria-label={`Eliminar ${item.name}`}
                    className="shrink-0 cursor-pointer rounded p-1 text-[#94A3B8] hover:bg-[#112236] hover:text-[#F87171]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
