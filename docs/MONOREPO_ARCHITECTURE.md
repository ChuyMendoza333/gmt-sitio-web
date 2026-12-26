# Arquitectura Monorepo — General de Maquinaria Tecnoindustrial (GMT) V0.5.0

Este repositorio separa físicamente el sitio público comercial (`@gmt/web`) del entorno administrativo local (`@gmt/studio`), compartiendo las reglas de negocio, el catálogo base y la biblioteca visual mediante **npm workspaces** (`React 19`, `TypeScript`, `Vite 8`, `Tailwind CSS v4`).

---

## 1. Estructura de Workspaces

```text
GMT/
  apps/
    web/        # @gmt/web     — Sitio público comercial e informativo (solo rutas públicas)
    studio/     # @gmt/studio  — Herramienta administrativa local (127.0.0.1:3001)
  packages/
    core/       # @gmt/core    — Dominio puro, tipos, motores de configuración y cotización + adaptadores browser
    ui/         # @gmt/ui      — Tokens de diseño, estilos base/impresión y componentes visuales compartidos
    content/    # @gmt/content — Contenido público por defecto, taxonomías, plantillas y activos estáticos
  tests/        # Suite unitaria e integración en Vitest (sin dependencia de DOM ni React)
  docs/         # Documentación de arquitectura y decisiones técnicas
  scripts/      # Utilidades de build (generación de sitemap.xml)
  public/       # Activos estáticos servidos en raíz (robots.txt, _redirects, sitemap.xml)
```

---

## 2. Grafo de Dependencias y Reglas de Aislamiento

```text
       @gmt/web                          @gmt/studio
      /    |    \                       /     |     \
     v     v     v                     v      v      v
 @gmt/ui  @gmt/content             @gmt/ui  @gmt/content
     \     |     /                     \      |      /
      v    v    v                       v     v     v
       @gmt/core                         @gmt/core
  (@gmt/core/browser)              (@gmt/core/browser +
                                    @gmt/core/studio-browser)
```

### Fronteras estrictas entre paquetes

1. **`@gmt/core`**:
   - **`@gmt/core`** (`packages/core/src/index.ts`): lógica 100% pura de dominio (`ProductConfigurationEngine`, `quoteCalculations`, `quoteDocument`, `quoteNumbering`, `quoteValidation`, `quoteMigration`, `money`, `validationCore`, `technicalForm`, `projectHelpers`, `catalogHelpers`, `contentLifecycle`, `quoteDraftPure`). Sin dependencias de `react`, `react-dom`, `window`, `document` ni `localStorage`.
   - **`@gmt/core/studio`** (`packages/core/src/studio/index.ts`): lógica pura exclusiva de `@gmt/studio` (`editorialDiff`, `adminSchemas`, `adminBackup`, migración V0.5). Nunca se importa en `@gmt/web`.
   - **`@gmt/core/browser`** (`packages/core/src/browser/index.ts`): adaptadores públicos para el navegador (lectura/escritura de borrador del cotizador público `gmt_quote_draft_v3`, descarga/lectura JSON y construcción de URLs seguras).
   - **`@gmt/core/studio-browser`** (`packages/core/src/browser/studioStorageAdapter.ts`): adaptadores exclusivos de `@gmt/studio` con almacenes separados (`gmt_studio_editorial_draft_v1`, `gmt_studio_local_config_v1`, `gmt_studio_requests_v1`, `gmt_admin_quotes_dev_v1`, `gmt_quote_numbering_dev_v1`, `gmt_studio_quote_revisions_v1`) y respaldo/migración V0.5. Nunca se importa en `@gmt/web`.

2. **`@gmt/content`**:
   - Contiene exclusivamente contenido público (`site-content.json`, `site.config.json`, metadatos SEO, manifiesto multimedia, taxonomías, plantillas, esquemas Zod públicos, validador integral y migraciones versionadas `v1 → v5`).
   - No incluye cotizaciones formales privadas, datos personales de clientes ni borradores administrativos.

3. **`@gmt/ui`**:
   - Componentes visuales compartidos orientados por props (`AlertBanner`, `ConfirmDialog`, `ToastBanner`, `DynamicTechnicalForm`, `ServiceSheetView`, `ProjectCaseStudyView`, `ProductDetailView`, `QuoteCommercialSummary`, etc.), tokens de diseño y estilos `@media print` (`theme.css`).
   - No contiene lógica de enrutamiento ni almacenamiento propio.

4. **`@gmt/web` (Sitio Público)**:
   - Rutas exclusivamente públicas: `/`, `/servicios`, `/servicios/:slug`, `/proyectos`, `/proyectos/:slug`, `/catalogo`, `/catalogo/:slug`, `/galeria`, `/cotizador`, `/nosotros`, `/contacto` y `*`.
   - **Aislamiento estructural real:** no depende de `@gmt/studio`, no importa `@gmt/core/studio-browser`, no declara `/admin` ni utiliza banderas `import.meta.env.DEV` o `NODE_ENV` para ocultar módulos administrativos. El código administrativo no existe en su árbol de dependencias ni en su salida `dist/`, independientemente de `NODE_ENV`.

5. **`@gmt/studio` (Herramienta Administrativa Local)**:
   - Aplicación independiente basada en rutas reales (`/`, `/servicios`, `/proyectos`, `/catalogo`, `/galeria`, `/cotizaciones`, `/empresa`, `/publicacion`, `/respaldos`) sin un `AdminPanel` monolítico.
   - En desarrollo se enlaza explícitamente a `127.0.0.1:3001` (`strictPort: true`).
   - Compila de manera independiente en `apps/studio/dist/`.
   - No simula autenticación, commits ni despliegues automáticos. Para migración desde V0.5 consulta `docs/V05_ORIGIN_MIGRATION.md`.

---

## 3. Comandos Principales

| Propósito | Comando | Alcance |
| :--- | :--- | :--- |
| Desarrollo sitio público | `npm run dev` | `@gmt/web` en puerto `3000` |
| Desarrollo GMT Studio | `npm run dev:studio` | `@gmt/studio` en `127.0.0.1:3001` |
| Validación de contenido público | `npm run validate:content` | Valida `site-content.json` y `site.config.json` con Zod + referencias |
| Compilación pública | `npm run build` | Genera `dist/` desde `@gmt/web` y `sitemap.xml` |
| Compilación Studio | `npm run build:studio` | Genera `apps/studio/dist/` desde `@gmt/studio` |
| Generación de sitemap | `npm run sitemap` | Lee `@gmt/content` y escribe `public/sitemap.xml` (y `dist/sitemap.xml` si existe) |
| Verificación de tipos | `npm run lint` | Ejecuta `tsc --noEmit` en los 5 workspaces y raíz (`tests/`) |
| Pruebas automatizadas | `npm run test` | Ejecuta todas las suites de `tests/` con Vitest |
| Cobertura V8 | `npm run test:coverage` | Reporta cobertura sobre `@gmt/core` y módulos de `@gmt/content` |
