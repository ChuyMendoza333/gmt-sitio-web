# Guía de Migración y Recuperación desde V0.5 hacia GMT Studio

## 1. Aislamiento por origen del navegador (`Same-Origin Policy`)

En versiones anteriores (V0.5), la interfaz administrativa vivía dentro del mismo origen del sitio (`http://localhost:3000` o dominio de trabajo de V0.5). A partir de la separación física de aplicaciones:

- Sitio público (`@gmt/web`): puerto `3000` (`http://localhost:3000`)
- Entorno administrativo local (`@gmt/studio`): origen separado `http://127.0.0.1:3001`

Por seguridad estándar de los navegadores web, **`localStorage` está aislado por esquema + host + puerto (origen)**. Por esa razón, `@gmt/studio` **no lee ni accede automáticamente** al `localStorage` del origen anterior donde se ejecutaba V0.5.

Asimismo, recuerda que:
- **`localStorage` guarda texto plano sin cifrado** en este equipo y navegador.
- No sustituye un respaldo JSON descargado ni un sistema de control de versiones.

---

## 2. Almacenes separados en GMT Studio (V0.6-B)

GMT Studio separa los datos locales administrativos en 6 almacenes independientes:

| Almacén | Clave `localStorage` | Contenido |
| :--- | :--- | :--- |
| Borradores editoriales | `gmt_studio_editorial_draft_v1` (migra automáticamente lecturas de `gmt_site_content_dev_v5..v2` y `gmt_site_content_v3` si viven en el mismo origen) | Cambios pendientes de empresa, taxonomías, servicios, proyectos, catálogo y galería |
| Configuración local | `gmt_studio_local_config_v1` | Preferencias de exportación y marcas de tiempo locales |
| Solicitudes técnicas | `gmt_studio_requests_v1` (compatible con `gmt_quote_requests_v1`) | Solicitudes técnicas JSON importadas o convertidas |
| Cotizaciones formales | `gmt_admin_quotes_dev_v1` | Borradores, cotizaciones en revisión y emitidas |
| Folios y numeración | `gmt_quote_numbering_dev_v1` | Prefijo, formato y contador consecutivo local |
| Historial y revisiones | `gmt_studio_quote_revisions_v1` | Instantáneas congeladas e historial por revisión |

---

## 3. Procedimiento recomendado de recuperación desde V0.5

### Opción A · Exportación directa desde archivos V0.5
1. Si ya descargaste archivos desde V0.5 (`site-content.json`, respaldos de cotizaciones `gmt_cotizaciones_respaldo_*.json` o cotizaciones individuales), abre **GMT Studio (`http://127.0.0.1:3001`)**.
2. Para contenido público, ve a **Validación y publicación** (`/publicacion`) o pulsa **Importar JSON** en la barra superior. Studio ejecutará migraciones versionadas (`v1 → v5`) y validación integral con Zod sin fabricar precios ni ocultar referencias rotas.
3. Para cotizaciones y solicitudes, ve a **Respaldos y migración** (`/respaldos`) e importa el respaldo JSON.

### Opción B · Recuperación desde `localStorage` en el origen previo de V0.5
Si tienes cambios o cotizaciones que solo existen dentro del `localStorage` del origen anterior de V0.5:

1. Abre el origen antiguo de V0.5 en el mismo navegador donde trabajaste (por ejemplo `http://localhost:3000`).
2. Abre la consola DevTools del navegador (`F12` → **Console**).
3. Copia el **Script de extracción V0.5** disponible en **GMT Studio → Respaldos y migración** (`/respaldos`), pégalo en la consola del origen antiguo y presiona **Enter**. Se descargará el archivo `gmt-v05-migracion-YYYY-MM-DD.json`.
4. Regresa a **GMT Studio (`/respaldos`)**, selecciona **Importar respaldo o paquete V0.5** y carga ese archivo.
5. Revisa la vista previa (conteos, detección de duplicados y colisiones) y confirma **Fusionar conservando emitidas** o **Reemplazar almacenes** según corresponda.

---

## 4. Reglas de integridad durante la importación

- Si el archivo JSON está corrupto, contiene claves peligrosas (`__proto__`, `constructor`, `prototype`), falla el esquema Zod o presenta identificadores duplicados críticos, **la importación se bloquea** y los almacenes vigentes en Studio permanecen intactos.
- Las cotizaciones formales ya emitidas (`issued` / `isFrozenSnapshot: true`) y sus revisiones históricas se preservan y no son sobrescritas silenciosamente.
