import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Database,
  Download,
  RefreshCw,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import { GMT_CONTENT_DEFAULTS } from '@gmt/content';
import {
  LOCAL_STORAGE_SECURITY_NOTICE,
  buildV05OriginExportSnippet,
  createAdminBackupArchive,
  inspectAndValidateAdminBackup,
  type AdminBackupPreview,
  type BackupRestoreMode,
} from '@gmt/core/studio';
import { saveJsonToLocalFile } from '@gmt/core/browser';
import {
  loadAllStudioStoresSnapshot,
  restoreStudioBackupToLocalStorage,
} from '@gmt/core/studio-browser';
import { ConfirmDialog } from '@gmt/ui';
import { useStudio } from '../context/StudioContext';

export function BackupsMigrationPage() {
  const {
    publishedBaseline,
    storeRevision,
    reloadFromStorage,
    markBackupExported,
    showNotice,
  } = useStudio();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [notes, setNotes] = useState('');
  const [preview, setPreview] = useState<AdminBackupPreview | null>(null);
  const [pendingMode, setPendingMode] = useState<BackupRestoreMode | null>(null);
  const [restoreFeedback, setRestoreFeedback] = useState<string | null>(null);

  const storesState = useMemo(
    () => loadAllStudioStoresSnapshot(GMT_CONTENT_DEFAULTS, publishedBaseline),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [publishedBaseline, storeRevision]
  );

  const v05Snippet = useMemo(() => buildV05OriginExportSnippet(), []);

  const handleExportFullBackup = async () => {
    const archive = createAdminBackupArchive(storesState.snapshot, {
      appVersion: '0.5.0',
      origin: typeof window !== 'undefined' ? window.location.origin : undefined,
      notes: notes.trim() || undefined,
    });
    const filename = `gmt-studio-respaldo-v1-${new Date().toISOString().slice(0, 10)}.json`;
    const result = await saveJsonToLocalFile(filename, archive);
    if (result === 'saved' || result === 'downloaded') {
      markBackupExported();
      showNotice(
        `Respaldo administrativo completo (${archive.stores.quotes.length} cotizaciones, ${archive.stores.requests.length} solicitudes) exportado.`
      );
    }
  };

  const handleFileSelected = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const rawText = await file.text();
      const inspected = inspectAndValidateAdminBackup(
        rawText,
        storesState.snapshot,
        GMT_CONTENT_DEFAULTS
      );
      setPreview(inspected);
      setRestoreFeedback(null);
      if (!inspected.isValid) {
        showNotice('Respaldo rechazado por validación. Tus almacenes locales no fueron modificados.');
      } else {
        showNotice('Respaldo inspeccionado correctamente. Revisa la vista previa antes de aplicar.');
      }
    } catch {
      showNotice('No se pudo leer el archivo seleccionado.');
    }
  };

  const handleConfirmRestore = () => {
    if (!preview || !pendingMode) return;
    const result = restoreStudioBackupToLocalStorage(
      GMT_CONTENT_DEFAULTS,
      preview,
      pendingMode,
      publishedBaseline
    );
    setPendingMode(null);

    if (!result.ok) {
      setRestoreFeedback(`Error al restaurar en localStorage: ${result.error}`);
      showNotice(result.error);
      return;
    }

    reloadFromStorage();
    setPreview(null);
    const summaryMsg = `Restauración (${pendingMode === 'replace' ? 'reemplazo' : 'fusión'}) completada: ${result.appliedSummary.quotesTotal} cotizaciones, ${result.appliedSummary.requestsTotal} solicitudes y ${result.appliedSummary.revisionRecordsTotal} historiales de revisión.`;
    setRestoreFeedback(summaryMsg);
    showNotice(summaryMsg);
  };

  const handleCopySnippet = async () => {
    try {
      await navigator.clipboard.writeText(v05Snippet);
      showNotice('Script de recuperación V0.5 copiado al portapapeles.');
    } catch {
      showNotice('Copia manualmente el bloque de código mostrado.');
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-['Manrope'] text-2xl font-bold tracking-tight text-[#F1F5F9]">
            Almacenes locales, respaldos y migración V0.5 → Studio
          </h1>
          <p className="mt-1 max-w-3xl text-xs leading-relaxed text-[#94A3B8]">
            Resguarda por separado borradores editoriales, configuración de Studio, solicitudes recibidas, cotizaciones formales, folios e historial de revisiones emitidas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileSelected}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-md border border-[#26405D] bg-[#0D1B2A] px-3.5 py-1.5 text-xs font-semibold text-[#F1F5F9] hover:border-[#38BDF8]"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            Importar respaldo o paquete V0.5
          </button>
          <button
            type="button"
            onClick={() => void handleExportFullBackup()}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-md bg-[#0284C7] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0369A1]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Exportar respaldo completo (v1)
          </button>
        </div>
      </div>

      {/* Aviso explícito de seguridad de localStorage */}
      <div
        role="note"
        className="flex items-start gap-3 rounded-lg border border-amber-500/40 bg-amber-950/25 p-4 text-xs leading-relaxed text-amber-100"
      >
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
        <div>
          <p className="font-semibold text-amber-50">
            Limitaciones reales del almacenamiento en navegador
          </p>
          <p className="mt-1 text-amber-200/90">{LOCAL_STORAGE_SECURITY_NOTICE}</p>
        </div>
      </div>

      {storesState.errors.length > 0 && (
        <div className="rounded-lg border border-rose-500/50 bg-rose-950/30 p-4 text-xs text-rose-200">
          <p className="font-semibold">Errores detectados en almacenes locales:</p>
          <ul className="mt-1.5 list-disc pl-5">
            {storesState.errors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {restoreFeedback && (
        <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/25 p-4 text-xs text-emerald-200">
          {restoreFeedback}
        </div>
      )}

      {/* Inventario de los 6 almacenes separados */}
      <section className="space-y-4 rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Database className="h-5 w-5 text-[#38BDF8]" aria-hidden="true" />
            <h2 className="font-['Manrope'] text-base font-semibold text-[#F8FAFC]">
              Almacenes administrativos separados en Studio
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Nota opcional para el respaldo..."
              className="h-8 rounded border border-[#26405D] bg-[#07111C] px-2.5 text-xs text-[#F1F5F9] placeholder:text-[#64748B]"
            />
            <button
              type="button"
              onClick={reloadFromStorage}
              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded border border-[#26405D] bg-[#07111C] px-2.5 text-xs text-[#CBD5E1] hover:border-[#38BDF8]"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Actualizar
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {storesState.inventory.map((store) => (
            <div
              key={store.key}
              className={`rounded-md border p-4 text-xs ${
                store.error
                  ? 'border-rose-500/50 bg-rose-950/20'
                  : 'border-[#1E3249] bg-[#07111C]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold text-[#F1F5F9]">{store.label}</p>
                <span className="font-['IBM_Plex_Mono'] text-xs text-[#38BDF8] tabular-nums">
                  {store.itemCount}
                </span>
              </div>
              <p className="mt-1 font-['IBM_Plex_Mono'] text-[10px] text-[#64748B]">
                {store.key}
              </p>
              <p className="mt-1.5 text-[11px] leading-relaxed text-[#94A3B8]">
                {store.purpose}
              </p>
              {store.error && <p className="mt-1.5 text-[11px] text-rose-300">{store.error}</p>}
            </div>
          ))}
        </div>
      </section>

      {/* Vista previa previa a restaurar */}
      {preview && (
        <section
          className={`space-y-4 rounded-lg border p-6 ${
            preview.isValid
              ? 'border-[#38BDF8]/50 bg-[#0D1B2A]'
              : 'border-rose-500/50 bg-rose-950/25'
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              {preview.isValid ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-400" aria-hidden="true" />
              ) : (
                <AlertTriangle className="mt-0.5 h-5 w-5 text-rose-400" aria-hidden="true" />
              )}
              <div>
                <h2 className="font-['Manrope'] text-base font-semibold text-[#F8FAFC]">
                  Vista previa previa a restauración
                </h2>
                <p className="text-xs text-[#CBD5E1]">
                  Formato detectado:{' '}
                  <code className="font-['IBM_Plex_Mono'] text-[#38BDF8]">
                    {preview.sourceFormat}
                  </code>
                  {preview.sourceOrigin ? ` · Origen: ${preview.sourceOrigin}` : ''}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPreview(null)}
              className="cursor-pointer rounded border border-[#26405D] px-2.5 py-1 text-xs text-[#CBD5E1] hover:border-[#38BDF8]"
            >
              Descartar vista previa
            </button>
          </div>

          {preview.errors.length > 0 && (
            <div className="rounded-md border border-rose-500/50 bg-[#07111C] p-4 text-xs text-rose-200">
              <p className="font-semibold">
                Restauración bloqueada — tus almacenes actuales permanecen intactos:
              </p>
              <ul className="mt-1.5 list-disc space-y-1 pl-5">
                {preview.errors.map((err, idx) => (
                  <li key={idx}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {preview.isValid && (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded border border-[#1E3249] bg-[#07111C] p-3 text-xs">
                  <p className="text-[#94A3B8]">Borrador editorial</p>
                  <p className="mt-1 font-semibold text-[#F1F5F9]">
                    {preview.counts.hasEditorialDraft
                      ? `${preview.counts.servicesInDraft} srv / ${preview.counts.projectsInDraft} pry / ${preview.counts.catalogInDraft} cat`
                      : 'No incluido'}
                  </p>
                </div>
                <div className="rounded border border-[#1E3249] bg-[#07111C] p-3 text-xs">
                  <p className="text-[#94A3B8]">Cotizaciones formales</p>
                  <p className="mt-1 font-['IBM_Plex_Mono'] text-lg font-semibold text-[#F1F5F9]">
                    {preview.counts.quotes}
                  </p>
                  <p className="text-[11px] text-[#64748B]">
                    {preview.counts.issuedOrFrozenQuotes} emitidas/congeladas
                  </p>
                </div>
                <div className="rounded border border-[#1E3249] bg-[#07111C] p-3 text-xs">
                  <p className="text-[#94A3B8]">Solicitudes técnicas</p>
                  <p className="mt-1 font-['IBM_Plex_Mono'] text-lg font-semibold text-[#F1F5F9]">
                    {preview.counts.requests}
                  </p>
                </div>
                <div className="rounded border border-[#1E3249] bg-[#07111C] p-3 text-xs">
                  <p className="text-[#94A3B8]">Historiales de revisión</p>
                  <p className="mt-1 font-['IBM_Plex_Mono'] text-lg font-semibold text-[#F1F5F9]">
                    {preview.counts.revisionRecords}
                  </p>
                </div>
              </div>

              {preview.warnings.length > 0 && (
                <div className="rounded-md border border-amber-500/40 bg-amber-950/25 p-3 text-xs text-amber-200">
                  <p className="font-semibold">Advertencias y colisiones detectadas:</p>
                  <ul className="mt-1 list-disc space-y-1 pl-5">
                    {preview.warnings.map((w, idx) => (
                      <li key={idx}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPendingMode('merge')}
                  className="inline-flex min-h-[38px] cursor-pointer items-center rounded-md border border-[#38BDF8] bg-[#07111C] px-4 py-1.5 text-xs font-semibold text-[#38BDF8] hover:bg-[#112236]"
                >
                  Fusionar conservando emitidas
                </button>
                <button
                  type="button"
                  onClick={() => setPendingMode('replace')}
                  className="inline-flex min-h-[38px] cursor-pointer items-center rounded-md bg-amber-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
                >
                  Reemplazar almacenes (preservando emitidas locales)
                </button>
              </div>
            </>
          )}
        </section>
      )}

      {/* Recuperación entre orígenes V0.5 -> GMT Studio */}
      <section className="space-y-4 rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-['Manrope'] text-base font-semibold text-[#F8FAFC]">
              Migración explícita desde V0.5 (entre orígenes distintos)
            </h2>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Los navegadores aíslan <code className="font-['IBM_Plex_Mono']">localStorage</code> por origen (<code className="font-['IBM_Plex_Mono']">localhost:3000</code> o dominio anterior vs <code className="font-['IBM_Plex_Mono']">127.0.0.1:3001</code>). Studio nunca accede automáticamente a otro origen.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleCopySnippet()}
            className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded border border-[#26405D] bg-[#07111C] px-3 py-1 text-xs font-medium text-[#CBD5E1] hover:border-[#38BDF8]"
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            Copiar script de extracción V0.5
          </button>
        </div>

        <ol className="list-decimal space-y-1.5 pl-5 text-xs leading-relaxed text-[#CBD5E1]">
          <li>
            En el sitio o copia previa de V0.5 donde editaste datos (o exportaste desde el panel antiguo), abre la consola del navegador o exporta tu JSON de cotizaciones y <code className="font-['IBM_Plex_Mono']">site-content.json</code>.
          </li>
          <li>
            Si aún tienes datos únicamente en el <code className="font-['IBM_Plex_Mono']">localStorage</code> del origen V0.5, pega el script inferior en la consola DevTools de ese origen para descargar <code className="font-['IBM_Plex_Mono']">gmt-v05-migracion-YYYY-MM-DD.json</code>.
          </li>
          <li>
            Regresa a esta pestaña de GMT Studio y pulsa <strong>Importar respaldo o paquete V0.5</strong> para validar duplicados, revisar cantidades y migrar sin sobrescribir revisiones emitidas.
          </li>
        </ol>

        <pre className="overflow-x-auto rounded-md border border-[#1E3249] bg-[#07111C] p-3 font-['IBM_Plex_Mono'] text-[11px] leading-relaxed text-[#94A3B8]">
          {v05Snippet}
        </pre>
      </section>

      <ConfirmDialog
        open={pendingMode !== null}
        title={
          pendingMode === 'replace'
            ? '¿Confirmar reemplazo de almacenes locales?'
            : '¿Confirmar fusión del respaldo validado?'
        }
        description={
          pendingMode === 'replace'
            ? 'Se reemplazarán los borradores, solicitudes y cotizaciones no emitidas con los del respaldo. Las cotizaciones ya emitidas/congeladas e historiales previos se conservan automáticamente.'
            : 'Se integrarán los registros nuevos del respaldo conservando todas las cotizaciones emitidas e historiales de revisión existentes.'
        }
        details={
          preview
            ? [
                `Cotizaciones a procesar: ${preview.counts.quotes} (${preview.counts.issuedOrFrozenQuotes} emitidas/congeladas).`,
                `Solicitudes técnicas a procesar: ${preview.counts.requests}.`,
                preview.counts.hasEditorialDraft
                  ? 'El borrador editorial del respaldo se restaurará en gmt_studio_editorial_draft_v1.'
                  : 'El respaldo no modifica el borrador editorial actual.',
              ]
            : []
        }
        confirmLabel={pendingMode === 'replace' ? 'Sí, reemplazar almacenes' : 'Sí, fusionar respaldo'}
        cancelLabel="Cancelar"
        tone={pendingMode === 'replace' ? 'danger' : 'warning'}
        onConfirm={handleConfirmRestore}
        onCancel={() => setPendingMode(null)}
      />
    </div>
  );
}
