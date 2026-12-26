import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  DEFAULT_SITE_CONTENT,
  GMT_CONTENT_DEFAULTS,
  PUBLIC_SITE_CONFIG,
  buildPublishableContentPackage,
  migratePublicSiteContent,
  validatePublicContent,
  type PublicContentValidationReport,
} from '@gmt/content';
import {
  normalizeSiteContent,
  validateSiteContentForExport,
  type SiteContent,
} from '@gmt/core';
import {
  compareSiteContent,
  type EditorialDiffReport,
  type StudioLocalConfig,
} from '@gmt/core/studio';
import { saveJsonToLocalFile } from '@gmt/core/browser';
import {
  loadSiteContentWithMeta,
  loadStudioLocalConfig,
  resetSiteContent,
  saveSiteContent,
  saveStudioLocalConfig,
} from '@gmt/core/studio-browser';

export interface ValidationReport {
  source: string;
  errors: string[];
  warnings: string[];
}

export interface StudioContextValue {
  content: SiteContent;
  publishedBaseline: SiteContent;
  editorialDiff: EditorialDiffReport;
  liveValidation: PublicContentValidationReport;
  studioConfig: StudioLocalConfig;
  storeRevision: number;
  hasLocalDraft: boolean;
  contentWarnings: string[];
  storageError: string | null;
  clearStorageError: () => void;
  validationReport: ValidationReport | null;
  setValidationReport: (report: ValidationReport | null) => void;
  toast: string | null;
  showNotice: (message: string) => void;
  updateContent: (next: SiteContent) => boolean;
  resetContent: () => void;
  reloadFromStorage: () => void;
  importPublishedBaseline: (rawJson: string) => boolean;
  createDraftFromPublished: () => boolean;
  importContentJson: (rawJson: string) => boolean;
  exportContentJson: () => Promise<boolean>;
  exportValidatedPackage: () => Promise<boolean>;
  markBackupExported: () => void;
}

const StudioContext = createContext<StudioContextValue | null>(null);

function buildDefaultBaseline(): SiteContent {
  return normalizeSiteContent(DEFAULT_SITE_CONTENT, GMT_CONTENT_DEFAULTS).content;
}

export function StudioProvider({ children }: { children: ReactNode }) {
  const initialRef = useRef<ReturnType<typeof loadSiteContentWithMeta> | null>(null);
  if (initialRef.current === null) {
    initialRef.current = loadSiteContentWithMeta(GMT_CONTENT_DEFAULTS);
  }
  const initialConfigRef = useRef<ReturnType<typeof loadStudioLocalConfig> | null>(null);
  if (initialConfigRef.current === null) {
    initialConfigRef.current = loadStudioLocalConfig();
  }

  const [publishedBaseline, setPublishedBaseline] = useState<SiteContent>(() =>
    buildDefaultBaseline()
  );
  const [content, setContent] = useState<SiteContent>(initialRef.current.content);
  const [hasLocalDraft, setHasLocalDraft] = useState<boolean>(initialRef.current.hasDraft);
  const [contentWarnings, setContentWarnings] = useState<string[]>(initialRef.current.warnings);
  const [storageError, setStorageError] = useState<string | null>(
    initialRef.current.storageError || initialConfigRef.current.error
  );
  const [studioConfig, setStudioConfig] = useState<StudioLocalConfig>(
    initialConfigRef.current.config
  );
  const [storeRevision, setStoreRevision] = useState<number>(0);
  const [validationReport, setValidationReport] = useState<ValidationReport | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showNotice = useCallback((message: string) => {
    setToast(message);
  }, []);

  const clearStorageError = useCallback(() => {
    setStorageError(null);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const editorialDiff = useMemo(
    () => compareSiteContent(publishedBaseline, content),
    [publishedBaseline, content]
  );

  const liveValidation = useMemo(
    () => validatePublicContent(content, PUBLIC_SITE_CONFIG),
    [content]
  );

  const persistStudioConfigPatch = useCallback(
    (patch: Partial<StudioLocalConfig>) => {
      const next: StudioLocalConfig = {
        ...studioConfig,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      const res = saveStudioLocalConfig(next);
      if (!res.ok) {
        setStorageError(res.error ?? 'No se pudo guardar la configuración local de Studio.');
        return;
      }
      setStudioConfig(next);
    },
    [studioConfig]
  );

  const reloadFromStorage = useCallback(() => {
    const loaded = loadSiteContentWithMeta(GMT_CONTENT_DEFAULTS);
    const cfgLoaded = loadStudioLocalConfig();
    setContent(loaded.content);
    setHasLocalDraft(loaded.hasDraft);
    setContentWarnings(loaded.warnings);
    setStudioConfig(cfgLoaded.config);
    setStorageError(loaded.storageError || cfgLoaded.error);
    setStoreRevision((v) => v + 1);
  }, []);

  const updateContent = useCallback(
    (next: SiteContent): boolean => {
      const normalized = normalizeSiteContent(next, GMT_CONTENT_DEFAULTS);
      const stamped: SiteContent = {
        ...normalized.content,
        updatedAt: new Date().toISOString(),
      };
      const res = saveSiteContent(stamped);
      if (!res.ok) {
        setStorageError(res.error ?? 'No se pudo guardar el borrador editorial.');
        if (res.error) showNotice(res.error);
        return false;
      }
      setContent(stamped);
      setContentWarnings(normalized.warnings);
      setHasLocalDraft(true);
      setStorageError(null);
      setStoreRevision((v) => v + 1);
      return true;
    },
    [showNotice]
  );

  const resetContent = useCallback(() => {
    const { result } = resetSiteContent(GMT_CONTENT_DEFAULTS);
    setContent(publishedBaseline);
    setContentWarnings([]);
    setHasLocalDraft(false);
    setValidationReport(null);
    setStoreRevision((v) => v + 1);
    if (!result.ok) {
      setStorageError(result.error ?? 'No se pudo restaurar el contenido publicado.');
      if (result.error) showNotice(result.error);
    } else {
      setStorageError(null);
    }
  }, [publishedBaseline, showNotice]);

  const createDraftFromPublished = useCallback((): boolean => {
    const clone = JSON.parse(JSON.stringify(publishedBaseline)) as SiteContent;
    const saved = updateContent(clone);
    if (saved) {
      showNotice('Borrador editorial inicializado a partir del contenido publicado.');
    }
    return saved;
  }, [publishedBaseline, showNotice, updateContent]);

  const importPublishedBaseline = useCallback(
    (rawJson: string): boolean => {
      try {
        const rawParsed = JSON.parse(rawJson) as unknown;
        const payload =
          rawParsed &&
          typeof rawParsed === 'object' &&
          'content' in (rawParsed as Record<string, unknown>) &&
          (rawParsed as Record<string, unknown>).packageVersion === 1
            ? (rawParsed as { content: unknown }).content
            : rawParsed;

        const migration = migratePublicSiteContent(payload, GMT_CONTENT_DEFAULTS);
        if (!migration.ok || !migration.content) {
          setValidationReport({
            source: 'Importación de contenido publicado bloqueada',
            errors: migration.errors,
            warnings: migration.warnings,
          });
          showNotice(
            `El contenido publicado contiene ${migration.errors.length} error(es) crítico(s) y no se cargó.`
          );
          return false;
        }

        setPublishedBaseline(migration.content);
        persistStudioConfigPatch({
          lastPublishedImportAt: new Date().toISOString(),
          lastPublishedSchemaVersion: migration.content.schemaVersion ?? 5,
        });

        setValidationReport(
          migration.warnings.length > 0
            ? {
                source: `Base publicada cargada (migración v${migration.fromVersion} → v${migration.toVersion})`,
                errors: [],
                warnings: migration.warnings,
              }
            : null
        );
        showNotice(
          migration.migrationsApplied.length > 0
            ? `Base publicada cargada (${migration.migrationsApplied.join(', ')}).`
            : 'Contenido publicado importado como referencia base para comparación.'
        );
        return true;
      } catch {
        showNotice('El archivo seleccionado no es JSON válido.');
        return false;
      }
    },
    [persistStudioConfigPatch, showNotice]
  );

  const importContentJson = useCallback(
    (rawJson: string): boolean => {
      try {
        const rawParsed = JSON.parse(rawJson) as unknown;
        const payload =
          rawParsed &&
          typeof rawParsed === 'object' &&
          'content' in (rawParsed as Record<string, unknown>) &&
          (rawParsed as Record<string, unknown>).packageVersion === 1
            ? (rawParsed as { content: unknown }).content
            : rawParsed;

        const migration = migratePublicSiteContent(payload, GMT_CONTENT_DEFAULTS);
        const migratedContent = migration.content;
        if (!migration.ok || !migratedContent) {
          setValidationReport({
            source: 'Importación al borrador bloqueada',
            errors: migration.errors,
            warnings: migration.warnings,
          });
          showNotice(
            `Importación bloqueada: ${migration.errors.length} error(es) de esquema o referencias.`
          );
          return false;
        }

        const legacyCheck = validateSiteContentForExport(migratedContent);
        const allErrors = Array.from(
          new Set([...(migration.validation?.errors ?? []), ...legacyCheck.errors])
        );
        const allWarnings = Array.from(
          new Set([...migration.warnings, ...legacyCheck.warnings])
        );

        if (allErrors.length > 0) {
          setValidationReport({
            source: 'Importación JSON bloqueada',
            errors: allErrors,
            warnings: allWarnings,
          });
          showNotice(
            `El JSON tiene ${allErrors.length} error(es) de integridad y no alteró el borrador.`
          );
          return false;
        }

        const saved = updateContent(migratedContent);
        if (!saved) return false;

        if (allWarnings.length > 0) {
          setValidationReport({
            source: 'Borrador importado con advertencias',
            errors: [],
            warnings: allWarnings,
          });
          showNotice(
            `Borrador importado (v${migration.fromVersion} → v${migration.toVersion}) con ${allWarnings.length} advertencia(s).`
          );
        } else {
          setValidationReport(null);
          showNotice('Borrador JSON importado y validado correctamente.');
        }
        return true;
      } catch {
        showNotice('No se pudo leer el archivo JSON. Verifica su sintaxis.');
        return false;
      }
    },
    [showNotice, updateContent]
  );

  const exportContentJson = useCallback(async (): Promise<boolean> => {
    const report = validatePublicContent(content, PUBLIC_SITE_CONFIG);
    const legacyCheck = validateSiteContentForExport(content);
    const combinedErrors = Array.from(new Set([...report.errors, ...legacyCheck.errors]));
    const combinedWarnings = Array.from(
      new Set([...report.warnings, ...legacyCheck.warnings])
    );

    if (combinedErrors.length > 0) {
      setValidationReport({
        source: 'Exportación bloqueada por errores críticos',
        errors: combinedErrors,
        warnings: combinedWarnings,
      });
      showNotice(
        `Exportación bloqueada: corrige ${combinedErrors.length} error(es) crítico(s) primero.`
      );
      return false;
    }

    if (combinedWarnings.length > 0) {
      setValidationReport({
        source: 'Advertencias previas a la publicación',
        errors: [],
        warnings: combinedWarnings,
      });
    } else {
      setValidationReport(null);
    }

    const result = await saveJsonToLocalFile('site-content.json', content);
    if (result === 'saved' || result === 'downloaded') {
      persistStudioConfigPatch({ preferredExportMode: 'site-content-json' });
      showNotice(
        result === 'saved'
          ? 'Archivo site-content.json guardado tras validar esquema y referencias.'
          : 'Descargado site-content.json validado. Reemplaza packages/content/src/site-content.json.'
      );
      return true;
    }
    return false;
  }, [content, persistStudioConfigPatch, showNotice]);

  const exportValidatedPackage = useCallback(async (): Promise<boolean> => {
    const pkgResult = buildPublishableContentPackage(content, PUBLIC_SITE_CONFIG);
    if (!pkgResult.ok) {
      setValidationReport({
        source: 'Paquete publicable bloqueado por errores críticos',
        errors: pkgResult.report.errors,
        warnings: pkgResult.report.warnings,
      });
      showNotice(
        `Exportación de paquete bloqueada: ${pkgResult.report.errors.length} error(es) crítico(s).`
      );
      return false;
    }

    if (pkgResult.report.warnings.length > 0) {
      setValidationReport({
        source: 'Paquete publicable generado con advertencias',
        errors: [],
        warnings: pkgResult.report.warnings,
      });
    } else {
      setValidationReport(null);
    }

    const result = await saveJsonToLocalFile('gmt-publish-package-v5.json', pkgResult.package);
    if (result === 'saved' || result === 'downloaded') {
      persistStudioConfigPatch({ preferredExportMode: 'bundle' });
      showNotice(
        'Paquete publicable validado (contenido, manifiesto multimedia, esquema y reporte) exportado.'
      );
      return true;
    }
    return false;
  }, [content, persistStudioConfigPatch, showNotice]);

  const markBackupExported = useCallback(() => {
    persistStudioConfigPatch({ lastBackupExportAt: new Date().toISOString() });
  }, [persistStudioConfigPatch]);

  const value = useMemo<StudioContextValue>(
    () => ({
      content,
      publishedBaseline,
      editorialDiff,
      liveValidation,
      studioConfig,
      storeRevision,
      hasLocalDraft,
      contentWarnings,
      storageError,
      clearStorageError,
      validationReport,
      setValidationReport,
      toast,
      showNotice,
      updateContent,
      resetContent,
      reloadFromStorage,
      importPublishedBaseline,
      createDraftFromPublished,
      importContentJson,
      exportContentJson,
      exportValidatedPackage,
      markBackupExported,
    }),
    [
      content,
      publishedBaseline,
      editorialDiff,
      liveValidation,
      studioConfig,
      storeRevision,
      hasLocalDraft,
      contentWarnings,
      storageError,
      clearStorageError,
      validationReport,
      toast,
      showNotice,
      updateContent,
      resetContent,
      reloadFromStorage,
      importPublishedBaseline,
      createDraftFromPublished,
      importContentJson,
      exportContentJson,
      exportValidatedPackage,
      markBackupExported,
    ]
  );

  return <StudioContext.Provider value={value}>{children}</StudioContext.Provider>;
}

export function useStudio(): StudioContextValue {
  const ctx = useContext(StudioContext);
  if (!ctx) {
    throw new Error('useStudio debe utilizarse dentro de StudioProvider.');
  }
  return ctx;
}
