# Despliegue

GMT Web se compila con `npm run build:web` y genera `dist/`. Esa es la salida prevista para Cloudflare Pages. `public/_redirects` configura la ruta de respaldo de la SPA y la compilación genera el sitemap. Confirma la URL y la configuración efectiva en Cloudflare antes de publicar.

GMT Studio se compila por separado con `npm run build:studio` y genera `apps/studio/dist/`. No publiques Studio como parte de la salida pública. El CI busca referencias administrativas conocidas en los archivos de texto de `dist/`; esta comprobación tiene alcance limitado.

La rama `develop/v0.6` está en revisión. Antes de incorporarla a producción, ejecuta las verificaciones y revisa contenido, imágenes, rutas, privacidad y configuración de Cloudflare. Conserva una versión anterior recuperable.
