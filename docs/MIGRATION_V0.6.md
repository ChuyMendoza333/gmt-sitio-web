# Migración hacia 0.6

La rama de desarrollo contiene la plantilla V0.6-B, mientras los manifiestos conservan la versión 0.5.0. La migración de versión y los criterios de aceptación restantes aún están pendientes.

Para conservar datos de una instalación anterior, exporta un respaldo desde el origen y perfil de navegador donde se guardaron. Studio utiliza un origen independiente; no puede leer automáticamente el `localStorage` anterior. Sigue [V05_ORIGIN_MIGRATION.md](V05_ORIGIN_MIGRATION.md), revisa la vista previa y verifica la información importada antes de retirar el origen anterior.

Antes de publicar, valida el contenido, las compilaciones, el aislamiento y las rutas de la aplicación. Conserva una copia de recuperación y revisa la configuración real de Cloudflare.
