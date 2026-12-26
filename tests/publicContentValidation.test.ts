import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SITE_CONTENT,
  PUBLIC_SITE_CONFIG,
  buildPublishableContentPackage,
  buildPublicMediaManifest,
  createMotorControlPanelTemplate,
  extractPublicSeoMetadata,
  validatePublicContent,
  validatePublicSiteConfig,
} from '@gmt/content';
import type { SiteContent } from '@gmt/core';

function cloneContent(): SiteContent {
  return JSON.parse(JSON.stringify(DEFAULT_SITE_CONTENT)) as SiteContent;
}

describe('Validación pública con Zod (@gmt/content)', () => {
  it('valida exitosamente site-content.json y site.config.json reales sin errores críticos', () => {
    const configResult = validatePublicSiteConfig(PUBLIC_SITE_CONFIG);
    expect(configResult.valid).toBe(true);
    expect(configResult.errors).toEqual([]);

    const report = validatePublicContent(DEFAULT_SITE_CONTENT, PUBLIC_SITE_CONFIG);
    expect(report.valid).toBe(true);
    expect(report.errors).toEqual([]);
    expect(report.schemaVersion).toBe(5);

    const seo = extractPublicSeoMetadata(DEFAULT_SITE_CONTENT);
    expect(seo.title.length).toBeGreaterThan(10);
    expect(seo.description.length).toBeGreaterThan(20);

    const manifest = buildPublicMediaManifest(DEFAULT_SITE_CONTENT);
    expect(manifest.entries.length).toBeGreaterThan(0);
  });

  it('detecta identificadores, slugs y SKUs duplicados', () => {
    const content = cloneContent();
    content.services[1] = {
      ...content.services[1],
      id: content.services[0].id,
      slug: content.services[0].slug,
    };
    content.catalog[1] = {
      ...content.catalog[1],
      sku: content.catalog[0].sku,
    };

    const report = validatePublicContent(content, PUBLIC_SITE_CONFIG);
    expect(report.valid).toBe(false);
    expect(report.byScope.services.errors.some((e) => e.includes('ID duplicado'))).toBe(true);
    expect(report.byScope.services.errors.some((e) => e.includes('Slug duplicado'))).toBe(true);
    expect(report.byScope.catalog.errors.some((e) => e.includes('SKU duplicado'))).toBe(true);
  });

  it('detecta referencias rotas entre servicios, proyectos, catálogo y taxonomías', () => {
    const content = cloneContent();
    content.services[0].categoryId = 'cat-inexistente';
    content.services[0].relatedProjectIds = ['prj-inexistente'];
    content.projects[0].relatedCatalogIds = ['prd-inexistente'];
    content.catalog[0].relatedServiceIds = ['srv-inexistente'];

    const report = validatePublicContent(content, PUBLIC_SITE_CONFIG);
    expect(report.valid).toBe(false);
    expect(report.byScope.services.errors.some((e) => e.includes('cat-inexistente'))).toBe(true);
    expect(report.byScope.services.errors.some((e) => e.includes('prj-inexistente'))).toBe(true);
    expect(report.byScope.projects.errors.some((e) => e.includes('prd-inexistente'))).toBe(true);
    expect(report.byScope.catalog.errors.some((e) => e.includes('srv-inexistente'))).toBe(true);
  });

  it('detecta subcategorías que no pertenecen a la categoría seleccionada', () => {
    const content = cloneContent();
    const firstCat = content.serviceCategories?.[0];
    const secondCat = content.serviceCategories?.[1];
    if (!firstCat || !secondCat || secondCat.subcategories.length === 0) {
      throw new Error('Se requieren categorías con subcategorías en el fixture.');
    }
    content.services[0].categoryId = firstCat.id;
    content.services[0].subcategoryId = secondCat.subcategories[0].id;

    const report = validatePublicContent(content, PUBLIC_SITE_CONFIG);
    expect(report.valid).toBe(false);
    expect(
      report.byScope.services.errors.some((e) => e.includes('subcategoría inválida o ajena'))
    ).toBe(true);
  });

  it('valida reglas declarativas rotas o dependencias circulares en productos configurables', () => {
    const content = cloneContent();
    const configurable = content.catalog[0];
    configurable.modality = 'configurable';
    configurable.configuration = createMotorControlPanelTemplate();
    configurable.configuration.rules.push({
      id: 'rule-broken-ref',
      name: 'Regla rota',
      type: 'require_parameter',
      targetParameterId: 'parametro-inexistente',
      condition: {
        kind: 'leaf',
        parameterId: 'otro-inexistente',
        operator: 'exists',
      },
      enabled: true,
      order: 99,
    });

    const report = validatePublicContent(content, PUBLIC_SITE_CONFIG);
    expect(report.valid).toBe(false);
    expect(report.byScope.catalog.errors.some((e) => e.includes('Configurador'))).toBe(true);
  });

  it('rechaza imágenes Base64 data: URLs dentro del contenido público', () => {
    const content = cloneContent();
    content.catalog[0].imageUrl = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAE=';

    const report = validatePublicContent(content, PUBLIC_SITE_CONFIG);
    expect(report.valid).toBe(false);
    expect(report.errors.some((e) => e.toLowerCase().includes('base64') || e.includes('data:'))).toBe(
      true
    );
  });

  it('rechaza datos administrativos privados y claves peligrosas en contenido público', () => {
    const leaked = {
      ...cloneContent(),
      adminQuotes: [{ internalId: 'q-priv' }],
    };

    const report = validatePublicContent(leaked, PUBLIC_SITE_CONFIG);
    expect(report.valid).toBe(false);
    expect(report.byScope.security.errors.length).toBeGreaterThan(0);

    const polluted = JSON.parse(
      `{"schemaVersion":5,"__proto__":{"isAdmin":true}}`
    ) as unknown;
    const protoReport = validatePublicContent(polluted, PUBLIC_SITE_CONFIG);
    expect(protoReport.valid).toBe(false);
    expect(protoReport.byScope.security.errors.length).toBeGreaterThan(0);
  });

  it('advierte enlaces publicados que apuntan a entidades en borrador o archivadas', () => {
    const content = cloneContent();
    const firstProject = content.projects[0];
    const targetCatalog = content.catalog[0];
    firstProject.publicationStatus = 'published';
    firstProject.relatedCatalogIds = [targetCatalog.id];
    targetCatalog.publicationStatus = 'draft';

    const report = validatePublicContent(content, PUBLIC_SITE_CONFIG);
    expect(report.valid).toBe(true);
    expect(
      report.byScope.projects.warnings.some((w) => w.includes('draft'))
    ).toBe(true);
  });

  it('bloquea buildPublishableContentPackage si existen errores críticos y genera paquete completo si es válido', () => {
    const okResult = buildPublishableContentPackage(DEFAULT_SITE_CONTENT, PUBLIC_SITE_CONFIG);
    expect(okResult.ok).toBe(true);
    if (okResult.ok) {
      expect(okResult.package.schemaVersion).toBe(5);
      expect(okResult.package.mediaManifest.entries.length).toBeGreaterThan(0);
      expect(okResult.package.exportedAt).toBeTruthy();
      expect(okResult.package.validationReport.valid).toBe(true);
    }

    const broken = cloneContent();
    broken.services[0].slug = 'Slug Inválido Con Mayúsculas!';
    const blocked = buildPublishableContentPackage(broken, PUBLIC_SITE_CONFIG);
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) {
      expect(blocked.report.errors.length).toBeGreaterThan(0);
    }
  });
});
