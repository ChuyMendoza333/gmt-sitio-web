# Arquitectura GMT

GMT Web es la aplicación pública en `apps/web`; GMT Studio es la aplicación administrativa en `apps/studio`. Comparten dominio en `packages/core`, contenido público en `packages/content` y componentes en `packages/ui`.

Las funciones administrativas se exponen desde `@gmt/core/studio` y `@gmt/core/studio-browser`. Web no debe importarlas. El CI inspecciona la compilación pública para detectar referencias administrativas conocidas; esta lista no identifica todos los posibles datos privados.

La descripción detallada y los contratos actuales están en [MONOREPO_ARCHITECTURE.md](MONOREPO_ARCHITECTURE.md). La separación de aplicaciones no sustituye autenticación ni control de acceso: Studio está diseñado para uso local.
