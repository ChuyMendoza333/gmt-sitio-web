import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Download,
  Edit3,
  FileText,
  Plus,
  Search,
  Settings,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  LOCAL_NUMBERING_WARNING,
  LOCAL_STORAGE_SCOPE_WARNING,
  QUOTE_LIFECYCLE_LABELS,
  QUOTE_LIFECYCLE_ORDER,
  allocateNextFolio,
  createFormalQuoteFromRequest,
  createQuoteRevision,
  findDuplicateFolios,
  formatLocalFolio,
  formatMinorCurrency,
  formatRevisionLabel,
  issueFormalQuote,
  migrateLegacyQuoteRequestToLines,
  validateFormalQuoteReadiness,
  validateImportedQuoteJson,
  type FormalQuoteDocument,
  type QuoteLifecycleStatus,
  type QuoteNumberingConfig,
  type QuoteRequest,
  type SiteContent,
} from '@gmt/core';
import { downloadTextFile } from '@gmt/core/browser';
import {
  loadAdminQuotes,
  loadNumberingConfig,
  registerImportedTechnicalRequest,
  saveAdminQuotes,
  saveNumberingConfig,
} from '@gmt/core/studio-browser';
import { QuoteDocumentPreview } from './QuoteDocumentPreview';
import { QuoteEditor } from './QuoteEditor';

interface QuoteAdminManagerProps {
  content: SiteContent;
  legacyQuotes?: QuoteRequest[];
  onNotify: (message: string) => void;
}

const STATUS_BADGE_CLASSES: Record<QuoteLifecycleStatus, string> = {
  draft: 'bg-slate-800 text-slate-200 border-slate-600/50',
  pending_review: 'bg-sky-950/70 text-sky-200 border-sky-500/40',
  technical_review: 'bg-amber-950/70 text-amber-200 border-amber-500/40',
  pending_price: 'bg-orange-950/70 text-orange-200 border-orange-500/40',
  ready_to_issue: 'bg-cyan-950/70 text-cyan-200 border-cyan-500/40',
  issued: 'bg-emerald-950/70 text-emerald-200 border-emerald-500/40',
  accepted: 'bg-emerald-900/70 text-emerald-100 border-emerald-400/50',
  rejected: 'bg-rose-950/70 text-rose-200 border-rose-500/40',
  expired: 'bg-zinc-900 text-zinc-300 border-zinc-600/50',
  cancelled: 'bg-red-950/70 text-red-200 border-red-500/40',
};

function sanitizeFilename(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '') || 'cotizacion';
}

export function QuoteAdminManager({
  content,
  legacyQuotes = [],
  onNotify,
}: QuoteAdminManagerProps) {
  const [documents, setDocuments] = useState<FormalQuoteDocument[]>(() => {
    const loaded = loadAdminQuotes();
    return loaded.documents;
  });
  const [storageError, setStorageError] = useState<string | null>(() => {
    const loaded = loadAdminQuotes();
    return loaded.error;
  });
  const [numbering, setNumbering] = useState<QuoteNumberingConfig>(() =>
    loadNumberingConfig()
  );
  const [showNumbering, setShowNumbering] = useState(false);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<QuoteLifecycleStatus | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [importReport, setImportReport] = useState<{
    errors: string[];
    warnings: string[];
    summary?: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const res = saveAdminQuotes(documents);
    if (!res.ok) {
      setStorageError(res.error ?? 'Error al guardar cotizaciones localmente.');
    }
  }, [documents]);

  useEffect(() => {
    saveNumberingConfig(numbering);
  }, [numbering]);

  const duplicateFolios = useMemo(() => findDuplicateFolios(documents), [documents]);

  const filteredDocuments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return documents.filter((doc) => {
      if (statusFilter !== 'all' && doc.status !== statusFilter) return false;
      if (!q) return true;
      return (
        doc.folio.toLowerCase().includes(q) ||
        doc.client.company.toLowerCase().includes(q) ||
        doc.client.clientName.toLowerCase().includes(q) ||
        (doc.projectReference ?? '').toLowerCase().includes(q)
      );
    });
  }, [documents, statusFilter, searchQuery]);

  const selectedDoc = useMemo(
    () => documents.find((d) => d.internalId === selectedId) ?? null,
    [documents, selectedId]
  );

  const previewDoc = useMemo(
    () => documents.find((d) => d.internalId === previewId) ?? null,
    [documents, previewId]
  );

  const updateDocument = (next: FormalQuoteDocument) => {
    setDocuments((prev) =>
      prev.map((d) => (d.internalId === next.internalId ? next : d))
    );
  };

  const handleCreateBlank = () => {
    const { folio, nextConfig } = allocateNextFolio(numbering, documents);
    const doc = createFormalQuoteFromRequest({
      folio,
      company: content.company,
      currency: 'MXN',
    });
    setNumbering(nextConfig);
    setDocuments((prev) => [doc, ...prev]);
    setSelectedId(doc.internalId);
    onNotify(`Borrador de cotización ${folio} creado localmente.`);
  };

  const handleConvertLegacy = (legacy: QuoteRequest) => {
    const { folio, nextConfig } = allocateNextFolio(numbering, documents);
    const lines = migrateLegacyQuoteRequestToLines(legacy);
    const doc = createFormalQuoteFromRequest({
      folio,
      company: content.company,
      lines,
      client: {
        clientName: legacy.clientName,
        company: legacy.company,
        email: legacy.email,
        phone: legacy.phone,
        sector: legacy.sector,
        urgency: legacy.urgency,
        projectReference: legacy.sourceProject?.projectTitle,
        notes: legacy.notes,
      },
      currency: 'MXN',
    });
    setNumbering(nextConfig);
    setDocuments((prev) => [doc, ...prev]);
    registerImportedTechnicalRequest(legacy, doc.internalId);
    setSelectedId(doc.internalId);
    onNotify(`Solicitud heredada ${legacy.folio} convertida a cotización ${folio}.`);
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    let raw = '';
    try {
      raw = await file.text();
    } catch {
      setImportReport({
        errors: ['No se pudo leer el archivo seleccionado.'],
        warnings: [],
      });
      return;
    }

    const validation = validateImportedQuoteJson(raw, { allowFormalQuote: true });
    if (!validation.ok || !validation.document) {
      setImportReport({
        errors: validation.errors,
        warnings: validation.warnings,
      });
      return;
    }

    const imported = validation.document;
    if (imported.kind === 'technical_request') {
      const { folio, nextConfig } = allocateNextFolio(numbering, documents);
      const doc = createFormalQuoteFromRequest({
        folio,
        company: content.company,
        request: imported,
      });
      setNumbering(nextConfig);
      setDocuments((prev) => [doc, ...prev]);
      registerImportedTechnicalRequest(imported, doc.internalId);
      setSelectedId(doc.internalId);
      setImportReport({
        errors: [],
        warnings: validation.warnings,
        summary: `Solicitud técnica ${imported.requestReference} importada como cotización ${folio}.`,
      });
      onNotify(`Solicitud técnica importada como ${folio}.`);
      return;
    }

    const alreadyExists = documents.some((d) => d.internalId === imported.internalId);
    if (alreadyExists) {
      setImportReport({
        errors: [],
        warnings: [
          ...validation.warnings,
          `Ya existía un documento con internalId "${imported.internalId}"; se generó un nuevo registro local para evitar sobrescribir el historial.`,
        ],
        summary: `Cotización formal ${imported.folio} importada.`,
      });
    } else {
      setImportReport({
        errors: [],
        warnings: validation.warnings,
        summary: `Cotización formal ${imported.folio} importada correctamente.`,
      });
    }
    const nextDoc: FormalQuoteDocument = alreadyExists
      ? {
          ...imported,
          internalId: `${imported.internalId}-imp-${Date.now().toString(36)}`,
        }
      : imported;

    setDocuments((prev) => [nextDoc, ...prev]);
    setSelectedId(nextDoc.internalId);
    onNotify(`Cotización formal ${nextDoc.folio} importada.`);
  };

  const handleIssue = (doc: FormalQuoteDocument, reason: string) => {
    const readiness = validateFormalQuoteReadiness(doc);
    if (!readiness.canIssue) {
      onNotify(readiness.errors[0] || 'La cotización aún no cumple los requisitos de emisión.');
      return;
    }
    const issued = issueFormalQuote(doc, reason);
    updateDocument(issued);
    onNotify(`Cotización ${issued.folio} ${formatRevisionLabel(issued.revisionNumber)} emitida y congelada.`);
  };

  const handleCreateRevision = (doc: FormalQuoteDocument, reason: string) => {
    const rev = createQuoteRevision(doc, reason);
    updateDocument(rev);
    onNotify(`Nueva revisión ${formatRevisionLabel(rev.revisionNumber)} creada sin sobrescribir la original.`);
  };

  const handleDelete = (doc: FormalQuoteDocument) => {
    setDocuments((prev) => prev.filter((d) => d.internalId !== doc.internalId));
    if (selectedId === doc.internalId) setSelectedId(null);
    if (previewId === doc.internalId) setPreviewId(null);
    onNotify(`Documento ${doc.folio} eliminado del almacenamiento local.`);
  };

  const handleExportOne = (doc: FormalQuoteDocument) => {
    downloadTextFile(
      `${sanitizeFilename(doc.folio)}_${formatRevisionLabel(doc.revisionNumber)}.json`,
      JSON.stringify(doc, null, 2),
      'application/json;charset=utf-8'
    );
    onNotify(`Respaldo JSON de ${doc.folio} descargado.`);
  };

  const handleExportAll = () => {
    downloadTextFile(
      `gmt_cotizaciones_respaldo_${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(
        {
          schemaVersion: 1,
          exportedAt: new Date().toISOString(),
          documents,
        },
        null,
        2
      ),
      'application/json;charset=utf-8'
    );
    onNotify(`Respaldo de ${documents.length} cotización(es) descargado.`);
  };

  if (previewDoc) {
    return (
      <QuoteDocumentPreview
        document={previewDoc}
        onClose={() => setPreviewId(null)}
      />
    );
  }

  if (selectedDoc) {
    return (
      <QuoteEditor
        document={selectedDoc}
        catalog={content.catalog}
        services={content.services}
        onChange={updateDocument}
        onIssue={(reason) => handleIssue(selectedDoc, reason)}
        onCreateRevision={(reason) => handleCreateRevision(selectedDoc, reason)}
        onOpenPreview={() => setPreviewId(selectedDoc.internalId)}
        onBack={() => setSelectedId(null)}
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-['Manrope'] text-lg font-semibold text-[#F1F5F9]">
            Cotizaciones comerciales (Entorno local)
          </h2>
          <p className="mt-0.5 text-xs text-[#94A3B8]">
            Importa solicitudes técnicas JSON, autoriza precios y emite instantáneas congeladas con revisiones independientes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-md border border-[#2A425E] bg-[#0D1B2A] px-3 py-1.5 text-xs font-semibold text-[#F1F5F9] hover:border-[#38BDF8]"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            Importar JSON
          </button>
          <button
            type="button"
            onClick={() => setShowNumbering((v) => !v)}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-md border border-[#2A425E] bg-[#0D1B2A] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] hover:border-[#38BDF8]"
          >
            <Settings className="h-3.5 w-3.5" aria-hidden="true" />
            Folios
          </button>
          {documents.length > 0 && (
            <button
              type="button"
              onClick={handleExportAll}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-md border border-[#2A425E] bg-[#0D1B2A] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] hover:border-[#38BDF8]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Respaldar todo
            </button>
          )}
          <button
            type="button"
            onClick={handleCreateBlank}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-md bg-[#0284C7] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0369A1]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Nueva cotización
          </button>
        </div>
      </div>

      <div className="space-y-2 rounded-md border border-[#1E3249] bg-[#07111C] p-3 text-[11px] leading-relaxed text-[#94A3B8]">
        <p>{LOCAL_STORAGE_SCOPE_WARNING}</p>
        <p className="text-amber-200/90">{LOCAL_NUMBERING_WARNING}</p>
        {storageError && <p className="text-rose-300">{storageError}</p>}
      </div>

      {duplicateFolios.length > 0 && (
        <div className="rounded-md border border-rose-500/50 bg-rose-950/30 p-3 text-xs text-rose-200">
          <p className="flex items-center gap-1.5 font-semibold">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            Folios duplicados detectados localmente
          </p>
          <ul className="mt-1 list-disc pl-5 text-[11px]">
            {duplicateFolios.map((dup) => (
              <li key={dup.folio}>
                <code className="font-['IBM_Plex_Mono']">{dup.folio}</code> aparece en{' '}
                {dup.internalIds.length} documentos distintos.
              </li>
            ))}
          </ul>
        </div>
      )}

      {importReport && (
        <div
          className={`rounded-md border p-3 text-xs ${
            importReport.errors.length > 0
              ? 'border-rose-500/40 bg-rose-950/20 text-rose-200'
              : 'border-emerald-500/40 bg-emerald-950/20 text-emerald-200'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-1">
              {importReport.summary && <p className="font-semibold">{importReport.summary}</p>}
              {importReport.errors.length > 0 && (
                <ul className="list-disc space-y-0.5 pl-5 text-[11px]">
                  {importReport.errors.map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              )}
              {importReport.warnings.length > 0 && (
                <ul className="list-disc space-y-0.5 pl-5 text-[11px] text-amber-200">
                  {importReport.warnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              )}
            </div>
            <button
              type="button"
              onClick={() => setImportReport(null)}
              className="cursor-pointer text-[11px] underline opacity-80 hover:opacity-100"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}

      {showNumbering && (
        <div className="rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-4">
          <p className="text-xs font-semibold text-[#F8FAFC]">
            Configuración de numeración local de folios
          </p>
          <p className="mt-1 text-[11px] text-[#94A3B8]">
            Siguiente folio proyectado:{' '}
            <code className="font-['IBM_Plex_Mono'] text-[#38BDF8]">
              {formatLocalFolio(numbering, numbering.nextSequence)}
            </code>
          </p>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-6">
            <div>
              <label className="block text-[11px] text-[#CBD5E1]">Prefijo</label>
              <input
                type="text"
                value={numbering.prefix}
                onChange={(e) => setNumbering({ ...numbering, prefix: e.target.value })}
                className="mt-1 h-8 w-full rounded border border-[#26405D] bg-[#07111C] px-2 font-['IBM_Plex_Mono'] text-xs text-[#F1F5F9]"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#CBD5E1]">Separador</label>
              <input
                type="text"
                maxLength={3}
                value={numbering.separator}
                onChange={(e) =>
                  setNumbering({ ...numbering, separator: e.target.value })
                }
                className="mt-1 h-8 w-full rounded border border-[#26405D] bg-[#07111C] px-2 font-['IBM_Plex_Mono'] text-xs text-[#F1F5F9]"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#CBD5E1]">Dígitos</label>
              <input
                type="number"
                min={1}
                max={10}
                value={numbering.padding}
                onChange={(e) =>
                  setNumbering({
                    ...numbering,
                    padding: Math.max(1, Math.min(10, Number(e.target.value) || 4)),
                  })
                }
                className="mt-1 h-8 w-full rounded border border-[#26405D] bg-[#07111C] px-2 font-['IBM_Plex_Mono'] text-xs text-[#F1F5F9]"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#CBD5E1]">Siguiente #</label>
              <input
                type="number"
                min={1}
                value={numbering.nextSequence}
                onChange={(e) =>
                  setNumbering({
                    ...numbering,
                    nextSequence: Math.max(1, Math.floor(Number(e.target.value) || 1)),
                  })
                }
                className="mt-1 h-8 w-full rounded border border-[#26405D] bg-[#07111C] px-2 font-['IBM_Plex_Mono'] text-xs text-[#F1F5F9]"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#CBD5E1]">Prefijo rev.</label>
              <input
                type="text"
                maxLength={4}
                value={numbering.revisionPrefix}
                onChange={(e) =>
                  setNumbering({ ...numbering, revisionPrefix: e.target.value })
                }
                className="mt-1 h-8 w-full rounded border border-[#26405D] bg-[#07111C] px-2 font-['IBM_Plex_Mono'] text-xs text-[#F1F5F9]"
              />
            </div>
            <label className="flex items-end gap-2 pb-1.5 text-xs text-[#CBD5E1]">
              <input
                type="checkbox"
                checked={numbering.includeYear}
                onChange={(e) =>
                  setNumbering({ ...numbering, includeYear: e.target.checked })
                }
                className="h-4 w-4 accent-[#0284C7]"
              />
              Incluir año
            </label>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por folio, empresa, contacto o proyecto..."
            className="h-9 w-full rounded-md border border-[#26405D] bg-[#07111C] pl-9 pr-3 text-xs text-[#F1F5F9] placeholder:text-[#64748B]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as QuoteLifecycleStatus | 'all')
          }
          className="h-9 rounded-md border border-[#26405D] bg-[#07111C] px-3 text-xs text-[#F1F5F9]"
        >
          <option value="all">Todos los estados ({documents.length})</option>
          {QUOTE_LIFECYCLE_ORDER.map((st) => (
            <option key={st} value={st}>
              {QUOTE_LIFECYCLE_LABELS[st]} (
              {documents.filter((d) => d.status === st).length})
            </option>
          ))}
        </select>
      </div>

      {filteredDocuments.length === 0 ? (
        <div className="rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-10 text-center">
          <p className="text-sm text-[#CBD5E1]">
            {documents.length === 0
              ? 'No hay cotizaciones formales registradas en este navegador.'
              : 'No se encontraron cotizaciones con el filtro actual.'}
          </p>
          {documents.length === 0 && (
            <p className="mt-1 text-xs text-[#94A3B8]">
              Crea una nueva cotización o importa un archivo JSON de solicitud técnica.
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredDocuments.map((doc) => (
            <div
              key={doc.internalId}
              className="flex flex-col gap-3 rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-['IBM_Plex_Mono'] text-xs font-semibold text-[#38BDF8]">
                    {doc.folio} · {formatRevisionLabel(doc.revisionNumber)}
                  </span>
                  <span
                    className={`rounded border px-2 py-0.5 text-[10px] font-medium ${STATUS_BADGE_CLASSES[doc.status]}`}
                  >
                    {QUOTE_LIFECYCLE_LABELS[doc.status]}
                  </span>
                  {doc.isFrozenSnapshot && (
                    <span className="text-[10px] text-emerald-300">Congelada</span>
                  )}
                </div>
                <p className="mt-1 truncate font-['Manrope'] text-sm font-semibold text-[#F1F5F9]">
                  {doc.client.company || 'Sin empresa'}
                  {doc.client.clientName ? ` — ${doc.client.clientName}` : ''}
                </p>
                <p className="mt-0.5 text-[11px] text-[#94A3B8]">
                  {doc.lines.length} partida(s) ·{' '}
                  <span className="font-['IBM_Plex_Mono'] text-[#CBD5E1] tabular-nums">
                    {doc.totals.hasPendingPrices
                      ? `${formatMinorCurrency(doc.totals.knownSubtotalMinor, doc.totals.currency)} (pendientes)`
                      : formatMinorCurrency(doc.totals.totalMinor, doc.totals.currency)}{' '}
                    {doc.totals.currency}
                  </span>{' '}
                  · Actualizada {new Date(doc.updatedAt).toLocaleString('es-MX')}
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedId(doc.internalId)}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded border border-[#2A425E] bg-[#07111C] px-2.5 text-xs font-medium text-[#F1F5F9] hover:border-[#38BDF8]"
                >
                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                  Abrir
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewId(doc.internalId)}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded border border-[#2A425E] bg-[#07111C] px-2.5 text-xs font-medium text-[#CBD5E1] hover:border-[#38BDF8]"
                >
                  <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                  Vista
                </button>
                <button
                  type="button"
                  onClick={() => handleExportOne(doc)}
                  aria-label={`Exportar ${doc.folio}`}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded border border-[#1E3249] text-[#94A3B8] hover:border-[#38BDF8] hover:text-[#38BDF8]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(doc)}
                  aria-label={`Eliminar ${doc.folio}`}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded border border-[#1E3249] text-[#94A3B8] hover:border-[#7F1D1D] hover:text-[#F87171]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {legacyQuotes.length > 0 && (
        <div className="space-y-3 border-t border-[#1E3249] pt-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
            Solicitudes heredadas en memoria de esta sesión ({legacyQuotes.length})
          </p>
          <div className="space-y-2">
            {legacyQuotes.map((q) => (
              <div
                key={q.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#1E3249] bg-[#07111C] p-3 text-xs"
              >
                <div>
                  <span className="font-['IBM_Plex_Mono'] text-[#38BDF8]">{q.folio}</span>{' '}
                  · <strong className="text-[#F1F5F9]">{q.company}</strong> ({q.clientName})
                </div>
                <button
                  type="button"
                  onClick={() => handleConvertLegacy(q)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#2A425E] px-2.5 py-1 text-[11px] font-medium text-[#CBD5E1] hover:border-[#38BDF8]"
                >
                  Convertir a cotización
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
