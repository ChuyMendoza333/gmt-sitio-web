# Almacenamiento y respaldos

GMT Studio guarda borradores, solicitudes, cotizaciones, folios y revisiones en `localStorage` del navegador. Es local al origen y al perfil del navegador; borrar los datos del navegador puede eliminarlos. El almacenamiento es texto plano.

En Studio, abre **Respaldos y migración** para exportar un respaldo administrativo versionado. Guárdalo en un lugar privado y fuera del repositorio público. Para restaurarlo, importa el archivo, revisa la vista previa y elige la operación según el resultado mostrado. Antes de reemplazar datos, conserva un respaldo del estado actual.

Si cambia el origen, el navegador no comparte automáticamente los datos. Sigue [V05_ORIGIN_MIGRATION.md](V05_ORIGIN_MIGRATION.md) para exportar desde el origen anterior e importar en Studio. Verifica los datos restaurados antes de eliminar el origen anterior.
