# Estado de verificación independiente — 26 de diciembre de 2026

La ejecución de GitHub Actions [51923149336](https://github.com/ChuyMendoza333/gmt-sitio-web/actions/runs/51923149336), sobre el commit `23d39163160ca51c4097f43039ec330bea8bf658`, completó correctamente `npm ci`, pruebas, cobertura, lint, validación de contenido y ambas compilaciones con Node.js 24. Se ejecutaron 81 pruebas en 10 archivos. La cobertura configurada fue 62.02% sentencias, 53.16% ramas, 55.94% funciones y 63.33% líneas.

La revisión automatizada de archivos de texto en `dist/` no encontró las referencias administrativas conocidas configuradas en `scripts/check-web-isolation.mjs`. Esta búsqueda no demuestra la ausencia de todos los datos privados posibles ni inspecciona imágenes u otros archivos binarios.

El archivo JavaScript principal de Web midió 579.65 kB (161.72 kB gzip); el de Studio, 871.23 kB (219.81 kB gzip). Vite emitió avisos de tamaño. No se realizaron pruebas manuales de interfaz para esta ejecución. Quedan pendientes pruebas de adaptadores en entorno de navegador simulado, documentación y demás criterios de aceptación de la fase 0.6; los paquetes conservan la versión 0.5.0.

---

## Reporte histórico incluido con V0.5.0

# Reporte de Aseguramiento de Calidad (QA) — GMT V0.5.0 (Monorepo)

**Proyecto:** General de Maquinaria Tecnoindustrial, S.A. de C.V. (GMT)  
**Versión:** `0.5.0` (confirmada en `package.json` y los 5 workspaces `@gmt/*`)  
**Fecha de verificación:** 2026-12-25  
**Entorno de verificación:** Node.js / npm workspaces, Vitest `v5.1.2` (`@vitest/coverage-v8`), TypeScript `v7.1.2` (`tsc --noEmit`), Vite `v8.4.6`

---

## 1. Resumen Ejecutivo de Ejecución

| Verificación | Comando ejecutado | Resultado | Detalles reales |
| :--- | :--- | :--- | :--- |
| Pruebas unitarias e integración | `npm run test` | **Aprobado** | **7 archivos de prueba, 62/62 pruebas aprobadas** (3.45s) |
| Cobertura de código | `npm run test:coverage` | **Aprobado** | **62/62 pruebas aprobadas** (4.00s); cobertura global sobre `@gmt/core` + plantilla: 58.59% stmts / 50.82% branch / 50.14% funcs / 60.42% lines |
| Verificación de tipos | `npm run lint` (`tsc --noEmit`) | **Aprobado** | **0 errores** en `@gmt/core`, `@gmt/content`, `@gmt/ui`, `@gmt/web`, `@gmt/studio` y `tests/` |
| Generación de sitemap | `npm run sitemap` | **Aprobado** | `public/sitemap.xml` generado desde `packages/content/src/site-content.json` |
| Compilación pública (con `NODE_ENV=development`) | `NODE_ENV=development npm run build` | **Aprobado** | 1,750 módulos transformados en 863ms; **0 módulos administrativos** en `dist/` (`CLEAN_DEV_PUBLIC_DIST`) |
| Compilación pública producción estricta | `NODE_ENV=production npm run build` | **Aprobado** | 1,750 módulos transformados en 787ms (`index` 476.75 kB); **0 módulos administrativos** en `dist/` (`CLEAN_PROD_PUBLIC_DIST`) |
| Compilación independiente de Studio | `npm run build:studio` | **Aprobado** | 1,749 módulos transformados en 951ms en `apps/studio/dist/` |
| Auditoría de fronteras y diálogos | `grep` en `packages/` y `apps/` | **Aprobado** | 0 dependencias de React/DOM en núcleo puro; 0 usos de `window.alert`/`window.open`/`confirm(` |

---

## 2. Resultados Detallados por Suite de Pruebas (`npm run test`)

| Archivo de pruebas | Pruebas | Estado |
| :--- | :---: | :--- |
| `tests/quoteDraft.test.ts` | 7 | Aprobado (53ms / 60ms) |
| `tests/money.test.ts` | 6 | Aprobado (33ms / 45ms) |
| `tests/productConfigurationEngine.test.ts` | 13 | Aprobado (32ms / 45ms) |
| `tests/technicalForm.test.ts` | 6 | Aprobado (24ms / 27ms) |
| `tests/quoteEngine.test.ts` | 14 | Aprobado (22ms / 37ms) |
| `tests/motorControlPanelTemplate.integration.test.ts` | 6 | Aprobado (18ms / 21ms) |
| `tests/commercialEngine.test.ts` | 10 | Aprobado (23ms / 18ms) |
| **Total** | **62** | **62 aprobadas / 0 fallidas** |

### Cobertura V8 por Paquete/Módulo (`npm run test:coverage`)

| Módulo | % Stmts | % Branch | % Funcs | % Lines |
| :--- | :---: | :---: | :---: | :---: |
| `packages/content/src/motorControlPanelTemplate.ts` | 100.00 | 100.00 | 100.00 | 100.00 |
| **Subgrupo `packages/core/src/*`** | **62.11** | **51.56** | **54.13** | **64.09** |
| — `ProductConfigurationEngine.ts` | 84.82 | 72.04 | 90.90 | 87.40 |
| — `money.ts` | 89.28 | 78.66 | 100.00 | 94.59 |
| — `quoteDraftPure.ts` | 80.54 | 67.06 | 80.00 | 84.54 |
| — `validationCore.ts` | 82.81 | 73.42 | 92.30 | 82.88 |
| — `technicalForm.ts` | 62.89 | 56.19 | 84.61 | 62.00 |
| — `contentLifecycle.ts` | 43.22 | 33.17 | 53.12 | 44.44 |
| — `catalogHelpers.ts` | 2.18 | 7.65 | 2.43 | 2.53 |
| — `projectHelpers.ts` | 0.00 | 0.00 | 0.00 | 0.00 |
| **Subgrupo `packages/core/src/quotes/*`** | **63.14** | **53.41** | **74.00** | **65.97** |
| — `quoteNumbering.ts` | 97.56 | 59.37 | 100.00 | 100.00 |
| — `quoteCalculations.ts` | 84.26 | 81.72 | 100.00 | 85.05 |
| — `quoteMigration.ts` | 67.34 | 35.71 | 60.00 | 78.04 |
| — `quoteValidation.ts` | 60.50 | 54.43 | 81.81 | 62.96 |
| — `quoteDocument.ts` | 46.93 | 48.78 | 82.35 | 47.05 |
| — `quoteEngine.ts` | 10.00 | 0.00 | 0.00 | 11.11 |
| **Subgrupo `packages/core/src/utils/slug.ts`** | **42.10** | **17.39** | **20.00** | **48.48** |
| **Subgrupo `packages/core/src/browser/*`** | **6.12** | **6.38** | **9.30** | **6.33** |
| — `localStorageAdapter.ts` | 47.36 | 75.00 | 44.44 | 47.36 |
| **Total global configurado** | **58.59** | **50.82** | **50.14** | **60.42** |

---

## 3. Verificación de Separación Física y Aislamiento (`@gmt/web` vs `@gmt/studio`)

- **Separación estructural sin banderas de entorno:** `@gmt/web` no declara dependencia sobre `@gmt/studio`, no importa `@gmt/core/studio-browser`, no contiene ruta `/admin` ni usa `import.meta.env.DEV` o `NODE_ENV` para ocultar módulos administrativos.
- **Comprobación sobre artefacto compilado (`dist/`):** tanto con `NODE_ENV=development` como con `NODE_ENV=production`, la búsqueda en `dist/` para `gmt_admin_quotes_dev_v1`, `gmt_quote_numbering_dev_v1`, `gmt_site_content_dev_v`, `QuoteAdminManager`, `QuoteEditor`, `QuotePricingEditor`, `ServicesAdminManager`, `ProjectsAdminManager`, `CatalogAdminManager`, `StudioLayout`, `StudioContext`, `@gmt/studio` y `"/admin"` arrojó **0 coincidencias**.
- **Pureza de `@gmt/core`:** fuera de `packages/core/src/browser/`, ningún módulo importa `react`/`react-dom` ni invoca `window`, `document` o `localStorage`.
- **Pureza de `@gmt/content`:** sin cotizaciones privadas (`DEFAULT_QUOTES` / `gmt_admin_quotes`) ni datos personales.
- **Aislamiento de `@gmt/studio`:** aplicación independiente basada en rutas (`/`, `/servicios`, `/proyectos`, `/catalogo`, `/galeria`, `/cotizaciones`, `/empresa`), vinculada localmente a `127.0.0.1:3001` (`strictPort: true`) y compilada por separado en `apps/studio/dist/`.

---

## 4. Defectos Detectados y Corregidos Durante la Migración a Monorepo

1. **Alineación de `EMPTY_COMPANY` en `packages/core/src/contentLifecycle.ts`:** actualizado al contrato estricto `CompanyInfo` (`heroTitle`, `heroSubtitle`, `githubRepoHint`, `cloudflareHint`, `seoTitle`, `seoDescription`, `adminPin`).
2. **Rutas relativas de tipos en `packages/core/src/`:** corregido `'../types/site'` a `'./types/site'` en `money.ts`, `validationCore.ts`, `ProductConfigurationEngine.ts`, `technicalForm.ts`, `catalogHelpers.ts` y `projectHelpers.ts`.
3. **Implementación completa de contratos en adaptadores browser:** completados `readImageFileAsDataUrl` y `downloadQuotesCsv` en `fileAdapters.ts`, `purgeLegacyPersonalData` en `localStorageAdapter.ts`, y `hasLocalDraft`/`loadWithMeta` en `studioStorageAdapter.ts`.
4. **Compatibilidad TypeScript 7 y JSX en `@gmt/studio`:** eliminada la opción obsoleta `baseUrl` en `tsconfig.json`, agregada declaración `scripts/generate-sitemap.d.mts`, y ajustados `AlertBanner` / `ToastBanner` en `apps/studio/src/layouts/StudioLayout.tsx`.

---

## 5. Advertencias y Limitaciones Pendientes

1. **Advertencia no bloqueante en `@gmt/studio` build:** el bundle principal de `apps/studio/dist/` (`index-*.js`, `1,043.37 kB`) supera el umbral informativo de 500 kB de Vite al consolidar todos los editores administrativos en un chunk único local. En el sitio público `@gmt/web` (`NODE_ENV=production`), el chunk principal es `476.75 kB` sin advertencia.
2. **Alcance estrictamente local (sin backend):** los borradores administrativos y folios locales viven únicamente en `localStorage` del navegador dentro de GMT Studio. Las vistas previas imprimibles no constituyen comprobantes fiscales (CFDI).
3. **Pruebas manuales de interfaz:** las verificaciones ejecutadas en esta fase corresponden a suites automatizadas en Vitest, verificación estricta de tipos TypeScript en los 5 workspaces y compilación completa de `@gmt/web` y `@gmt/studio`; no se realizaron pruebas E2E en navegador headless.
