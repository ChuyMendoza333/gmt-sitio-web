# Flujo de contenido

El contenido público está en `packages/content/src/site-content.json`. GMT Studio permite editar y validar contenido, comparar cambios y exportar el JSON público. Incorpora el archivo exportado en esa ruta y ejecuta `npm run validate:content`, `npm run test` y `npm run build:web` antes de revisar su publicación.

Los respaldos administrativos y los datos de clientes deben permanecer fuera del contenido público y del repositorio público. Antes de una migración de navegador u origen, consulta [STORAGE_AND_BACKUP.md](STORAGE_AND_BACKUP.md).
