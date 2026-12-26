# General de Maquinaria Tecnoindustrial

Monorepositorio de GMT Web, sitio público, y GMT Studio, aplicación administrativa local. Usa React, TypeScript, Vite y npm workspaces.

## Estado de la rama

La plantilla V0.6-B está en revisión. La instalación reproducible está pendiente: `npm ci` detectó que `package-lock.json` no coincide con los manifiestos y hay un conflicto entre `esbuild` y Vite. No usar esta rama para desplegar hasta corregir y verificar las dependencias.

## Desarrollo

Con Node.js compatible con las versiones instaladas y npm:

```bash
npm ci
npm run dev:web
npm run dev:studio
```

Web utiliza el puerto 3000 y Studio `http://127.0.0.1:3001`. Son orígenes diferentes: los datos de `localStorage` no se transfieren automáticamente. Consulta [la guía de migración](docs/V05_ORIGIN_MIGRATION.md) antes de cambiar de origen.

## Contenido y publicación

El contenido público vive en `packages/content/src/site-content.json`. En Studio se puede editar, validar y exportar; el JSON exportado debe incorporarse al repositorio antes de compilar. Los respaldos administrativos contienen información privada y deben mantenerse fuera del repositorio público.

```bash
npm run validate:content
npm run lint
npm run test
npm run test:coverage
npm run build:web
npm run build:studio
```

GMT Web compila en `dist/`, directorio de salida previsto para Cloudflare Pages; GMT Studio compila en `apps/studio/dist/`. La configuración actual de rutas SPA está en `public/_redirects` y el sitemap se genera durante la compilación de Web. Revisa la configuración real de Cloudflare antes de desplegar.

La arquitectura y los límites de almacenamiento se describen en [docs/MONOREPO_ARCHITECTURE.md](docs/MONOREPO_ARCHITECTURE.md) y [docs/V05_ORIGIN_MIGRATION.md](docs/V05_ORIGIN_MIGRATION.md).
