import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

function loadSiteConfig(rootDir) {
  const configPath = path.join(rootDir, 'packages', 'content', 'src', 'site.config.json');
  return JSON.parse(fs.readFileSync(configPath, 'utf8'));
}

function normalizeBaseUrl(raw, fallback) {
  return (raw || fallback).trim().replace(/\/+$/, '');
}

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function validateUniqueSlugs(items, label) {
  const seen = new Set();
  for (const item of items) {
    const slug = typeof item.slug === 'string' ? item.slug.trim() : '';
    if (!slug) {
      throw new Error(`Falta el slug explícito en ${label} (id: ${item.id || 'sin-id'}).`);
    }
    if (seen.has(slug)) {
      throw new Error(`Slug duplicado detectado en ${label}: "${slug}".`);
    }
    seen.add(slug);
  }
}

export function buildSitemapXml(rootDir = ROOT_DIR) {
  const siteConfig = loadSiteConfig(rootDir);
  const contentPath = path.join(rootDir, 'packages', 'content', 'src', 'site-content.json');
  const raw = JSON.parse(fs.readFileSync(contentPath, 'utf8'));

  const services = Array.isArray(raw.services) ? raw.services : [];
  const projects = Array.isArray(raw.projects) ? raw.projects : [];
  const catalog = Array.isArray(raw.catalog) ? raw.catalog : [];

  validateUniqueSlugs(services, 'servicios');
  validateUniqueSlugs(projects, 'proyectos');
  validateUniqueSlugs(catalog, 'catálogo');

  const baseUrl = normalizeBaseUrl(
    process.env.VITE_SITE_URL || process.env.SITE_URL,
    siteConfig.defaultBaseUrl
  );
  const STATIC_ROUTES = Array.isArray(siteConfig.publicStaticRoutes)
    ? siteConfig.publicStaticRoutes
    : [];
  const lastmod =
    typeof raw.updatedAt === 'string' && raw.updatedAt.length >= 10
      ? raw.updatedAt.slice(0, 10)
      : new Date().toISOString().slice(0, 10);

  const publishedServices = services.filter(
    (s) => !s.status || s.status === 'published'
  );
  const publishedProjects = projects.filter(
    (p) => !p.publicationStatus || p.publicationStatus === 'published'
  );
  const publishedCatalog = catalog.filter(
    (c) => !c.publicationStatus || c.publicationStatus === 'published'
  );

  const entries = [
    ...STATIC_ROUTES,
    ...publishedServices.map((s) => ({
      path: `/servicios/${s.slug}`,
      changefreq: 'monthly',
      priority: '0.8',
    })),
    ...publishedProjects.map((p) => ({
      path: `/proyectos/${p.slug}`,
      changefreq: 'monthly',
      priority: '0.8',
    })),
    ...publishedCatalog.map((c) => ({
      path: `/catalogo/${c.slug}`,
      changefreq: 'weekly',
      priority: '0.7',
    })),
  ].filter((entry) => !entry.path.startsWith('/admin'));

  const seenUrls = new Set();
  const xmlRows = [];
  for (const entry of entries) {
    const loc = `${baseUrl}${entry.path === '/' ? '/' : entry.path}`;
    if (seenUrls.has(loc)) {
      throw new Error(`URL duplicada en sitemap: ${loc}`);
    }
    seenUrls.add(loc);
    xmlRows.push(
      [
        '  <url>',
        `    <loc>${escapeXml(loc)}</loc>`,
        `    <lastmod>${escapeXml(lastmod)}</lastmod>`,
        `    <changefreq>${escapeXml(entry.changefreq)}</changefreq>`,
        `    <priority>${escapeXml(entry.priority)}</priority>`,
        '  </url>',
      ].join('\n')
    );
  }

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${xmlRows.join('\n')}\n</urlset>\n`;
}

export function writeSitemapFiles({ rootDir = ROOT_DIR, includeDist = true } = {}) {
  const xml = buildSitemapXml(rootDir);
  const publicPath = path.join(rootDir, 'public', 'sitemap.xml');
  fs.writeFileSync(publicPath, xml, 'utf8');

  if (includeDist) {
    const distDir = path.join(rootDir, 'dist');
    if (fs.existsSync(distDir)) {
      fs.writeFileSync(path.join(distDir, 'sitemap.xml'), xml, 'utf8');
    }
  }
  return xml;
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  writeSitemapFiles({ includeDist: true });
  console.log('Sitemap generado correctamente en public/sitemap.xml');
}
