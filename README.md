# General de Maquinaria Tecnoindustrial — Sitio Web

Sitio corporativo en React + Vite + TypeScript + Tailwind CSS acondicionado para **edición local**, control de versiones en **GitHub** y despliegue estático en **Cloudflare Pages** (`https://gmt-sitio-web.pages.dev/`).

## Requisitos

- **Node.js** 20 o superior
- **npm** (incluido con Node.js)

## Ejecutar en local

```bash
npm install
npm run dev
```

Abre la dirección que muestra la terminal (por ejemplo `http://localhost:5173`).

## Cómo editar el contenido en local

Todo el contenido público del sitio (empresa, SEO, servicios, proyectos, catálogo y galería) vive en un único archivo:

```text
src/data/site-content.json
```

Tienes dos formas de editarlo:

### Opción A — Usando el Panel Admin (visual)
1. Abre el sitio en local y entra a **Admin** en la barra superior.
2. Edita proyectos, catálogo, servicios, galería, datos de contacto o SEO.
3. Haz clic en **Guardar site-content.json** (en Chrome/Edge puedes sobrescribir directamente `src/data/site-content.json`; en otros navegadores se descarga el archivo para reemplazarlo manualmente).
4. Los cambios quedan reflejados en el código fuente y listos para subir a GitHub.

### Opción B — Directamente en tu editor (VS Code)
1. Edita `src/data/site-content.json` con cualquier editor.
2. Si tenías cambios temporales guardados en el navegador, en **Admin** haz clic en **Descartar cambios locales** para leer el archivo recién editado.

## Cómo agregar tus propias fotografías

1. Copia tus imágenes (`.jpg`, `.png`, `.webp`) dentro de `public/images/`.
2. En el Panel Admin (o en `src/data/site-content.json`), usa la ruta relativa:
   ```text
   /images/nombre-de-tu-foto.jpg
   ```
   *(También puedes usar el botón "Subir foto" dentro del panel Admin para previsualizar una imagen desde tu computadora en el navegador.)*

## Archivos clave para SEO y marca

- `index.html` — Metadatos SEO, OpenGraph, Twitter Cards y JSON-LD (`EngineeringService`).
- `public/robots.txt` — Reglas para buscadores.
- `public/sitemap.xml` — Mapa del sitio apuntando a `https://gmt-sitio-web.pages.dev/`.
- `public/assets/aistudio/...png` — Logotipo oficial GMT.

## Publicar en GitHub y Cloudflare Pages

```bash
npm run build
git add .
git commit -m "Actualizar contenido del sitio GMT"
git push
```

Configuración en **Cloudflare Pages**:
- **Build command:** `npm run build`
- **Build output directory:** `dist`

Al hacer `git push`, Cloudflare Pages recompila y publica automáticamente los cambios de `src/data/site-content.json` y `public/images/`.
