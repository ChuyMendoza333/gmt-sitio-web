# QA Report — GMT V0.6-B (Monorepo `0.5.0`)

Fecha de verificación: `2026-12-26`  
Alcance: **Exclusivamente GMT V0.6-B** (sin avanzar a V0.6-C).  
Versión en todos los `package.json`: **`0.5.0`** (`react-example`, `@gmt/web`, `@gmt/studio`, `@gmt/core`, `@gmt/ui`, `@gmt/content`).

---

## 1. Resumen de Implementación V0.6-B

1. **`@gmt/content` (paquete exclusivo de contenido público)**
   - Esquemas Zod v4 estrictos (`packages/content/src/schemas/publicContentSchemas.ts`) que rechazan claves privadas y URLs `data:` Base64.
   - Validador integral en tiempo de ejecución (`packages/content/src/validation/validatePublicContent.ts`) que reutiliza `validateConfigurationSchema` y `validateTechnicalFormSchema` de `@gmt/core` (sin duplicación de motores) y valida:
     - IDs, slugs y SKUs únicos.
     - Referencias cruzadas entre taxonomías, servicios, proyectos y catálogo.
     - Pertenencia de subcategorías.
     - Variantes, reglas declarativas, recursos multimedia y estados de publicación.
     - Bloqueo de `buildPublishableContentPackage` ante cualquier error crítico.
   - Manifiesto multimedia (`packages/content/src/mediaManifest.ts`) y metadatos SEO (`packages/content/src/seoMetadata.ts`).
   - Migraciones versionadas explícitas `v1 → v5` (`packages/content/src/migrations/contentMigrations.ts`) sin fabricar precios ni ocultar datos inválidos.
   - CLI `npm run validate:content` (`scripts/validate-content.ts`).

2. **`@gmt/core/studio` y almacenes administrativos separados**
   - Nuevo subpath puro **`@gmt/core/studio`** (`packages/core/src/studio/index.ts`) para garantizar aislamiento total del bundle público `@gmt/web`.
   - Motor de comparación editorial (`packages/core/src/editorialDiff.ts`): publicado vs borrador por sección e ID persistente.
   - Esquemas Zod administrativos (`packages/core/src/studio/adminSchemas.ts`) y motor de respaldos versionados (`packages/core/src/studio/adminBackup.ts`) con:
     - Detección de claves peligrosas (`__proto__`, `constructor`, `prototype`).
     - Detección de duplicados y colisiones (`internalId`, `folio`, `request.id`).
     - Vista previa no destructiva y preservación de cotizaciones emitidas/congeladas e historiales de revisión.
     - Soporte explícito de importación de paquetes de recuperación desde origen V0.5 (`gmt-v05-origin-recovery`).
   - Seis almacenes separados en `packages/core/src/browser/studioStorageAdapter.ts`:
     - `gmt_studio_editorial_draft_v1` (lectura compatible con `gmt_site_content_dev_v5..v2` y `gmt_site_content_v3`).
     - `gmt_studio_local_config_v1`.
     - `gmt_studio_requests_v1` (lectura compatible con `gmt_quote_requests_v1`).
     - `gmt_admin_quotes_dev_v1`.
     - `gmt_quote_numbering_dev_v1`.
     - `gmt_studio_quote_revisions_v1`.

3. **`@gmt/studio` (Flujo editorial, respaldos y migración)**
   - `StudioContext.tsx` ampliado con referencia publicada (`publishedBaseline`), `editorialDiff`, `liveValidation`, importación/restauración confirmada y exportación bloqueada ante errores críticos (`site-content.json` y `gmt-publish-package-v5.json`).
   - Nueva ruta `/publicacion` (`apps/studio/src/pages/EditorialPublishPage.tsx`): ciclo de 7 etapas, validación por ámbito, comparador de cambios y vista previa estricta de contenido publicado.
   - Nueva ruta `/respaldos` (`apps/studio/src/pages/BackupsMigrationPage.tsx`): inventario de los 6 almacenes, aviso honesto de `localStorage` (texto plano sin cifrado), exportación/importación con vista previa y `ConfirmDialog` (`@gmt/ui`), además de script manual para extracción desde origen V0.5.
   - `QuoteAdminManager.tsx` ahora registra solicitudes técnicas importadas y heredadas en `gmt_studio_requests_v1` y mantiene sincronizado `gmt_studio_quote_revisions_v1`.
   - Documentación de recuperación entre orígenes: `docs/V05_ORIGIN_MIGRATION.md` y actualización de `docs/MONOREPO_ARCHITECTURE.md`.

---

## 2. Hallazgos Detectados y Corregidos durante Verificación

1. **`revisionNumber` inicial `0` en `adminSchemas.ts`:**
   - El motor existente (`quoteDocument.ts`) inicia revisiones en `0`, mientras que `QuoteRevisionSnapshotSchema` y `FormalQuoteDocumentSchema` exigían `min(1)`.
   - Corregido a `min(0)` para mantener compatibilidad exacta con el contrato existente.
2. **Fuga de `gmt-studio-admin-backup` al bundle público `dist/`:**
   - El primer escaneo sobre `dist/assets/*.js` detectó la cadena `gmt-studio-admin-backup` porque `editorialDiff`, `adminSchemas` y `adminBackup` estaban reexportados desde `@gmt/core` raíz.
   - Corregido extrayéndolos a `@gmt/core/studio` (`packages/core/src/studio/index.ts`), actualizando aliases en `tsconfig.json`, `vitest.config.ts`, `apps/studio/vite.config.ts` y `apps/studio/tsconfig.json`.
   - Resultado posterior: **`dist/ isolation hits: 0`**.
3. **Tipos de Node en `tsc --noEmit` raíz:**
   - Añadido `"node"` a `compilerOptions.types` en `tsconfig.json` para las pruebas de aislamiento en `tests/adminBackupAndIsolation.test.ts`.
4. **Aserciones/fixtures en las nuevas pruebas V0.6-B:**
   - Alineados textos de pasos de migración (`v1→v2: ...`), mensaje de subcategoría inválida y creación de producto configurable mediante `createMotorControlPanelTemplate()` en los fixtures clonados.

---

## 3. Evidencia Real de Ejecución

| Comando | Resultado | Detalle |
| :--- | :--- | :--- |
| `npm run validate:content` | **PASS (exit 0)** | `OK · Contenido público válido (schema v5, 15 recursos multimedia, 0 advertencia(s)).` |
| `npm run test` | **PASS (exit 0)** | **10 archivos / 81 pruebas aprobadas** (62 previas + 19 nuevas V0.6-B). |
| `npm run test:coverage` | **PASS (exit 0)** | All files: `62.02%` Stmts / `53.16%` Branch / `55.94%` Funcs / `63.33%` Lines (`publicContentSchemas.ts`: `100%`, `motorControlPanelTemplate.ts`: `100%`, `contentMigrations.ts`: `92.75%`, `adminSchemas.ts`: `97.05%`, `editorialDiff.ts`: `85.89%`, `adminBackup.ts`: `70.58%`, `validatePublicContent.ts`: `68.77%`). |
| `npm run lint` | **PASS (exit 0)** | `tsc --noEmit` limpio en `@gmt/core`, `@gmt/content`, `@gmt/ui`, `@gmt/web`, `@gmt/studio` y raíz. |
| `NODE_ENV=production npm run build` | **PASS (exit 0)** | `1851` módulos en `865ms` (`dist/assets/index-D2Cb9jNy.js` `579.65 kB`). |
| `npm run build:studio` | **PASS (exit 0)** | `1856` módulos en `1.03s` (`apps/studio/dist/`). |
| `npm run sitemap` | **PASS (exit 0)** | `Sitemap generado correctamente en public/sitemap.xml`. |
| Escaneo de aislamiento en `dist/assets/*.js` | **PASS (0 hits)** | Sin referencias a `@gmt/studio`, `gmt-studio-admin-backup`, claves de almacenes Studio, `BackupsMigrationPage`, `EditorialPublishPage`, `QuoteAdminManager`, `/respaldos` ni `/publicacion`. |

---

## 4. Limitaciones Documentadas (Sin Simulación)

- Los datos administrativos en `@gmt/studio` residen en `localStorage` del navegador/origen en texto plano (sin cifrado ni sincronización automática entre equipos).
- No existe backend, servidor de publicación ni escritura directa al repositorio Git; la publicación del sitio público requiere exportar el JSON validado, reemplazar `packages/content/src/site-content.json` y ejecutar la compilación.
- La migración desde un origen V0.5 distinto (`localhost:3000` u otro dominio) requiere exportación/importación manual documentada en `docs/V05_ORIGIN_MIGRATION.md`.
