import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SITE_CONTENT,
  GMT_CONTENT_DEFAULTS,
  migratePublicSiteContent,
} from '@gmt/content';
import type { SiteContent } from '@gmt/core';

function cloneContent(): SiteContent {
  return JSON.parse(JSON.stringify(DEFAULT_SITE_CONTENT)) as SiteContent;
}

describe('Migraciones versionadas de contenido público (v1 → v5)', () => {
  it('migra contenido heredado v1 a v5 conservando datos reales y registrando cada paso', () => {
    const base = cloneContent();
    const legacyV1: Record<string, unknown> = {
      schemaVersion: 1,
      company: base.company,
      services: base.services.map((s) => ({
        id: s.id,
        index: s.index,
        title: s.title,
        summary: s.summary,
        deliverables: s.deliverables,
        typicalDuration: s.typicalDuration,
        indicativeRateMXN: s.indicativeRateMXN,
      })),
      projects: base.projects.map((p) => ({
        ...p,
        publicationStatus: undefined,
      })),
      catalog: base.catalog.map((c) => ({
        ...c,
        modality: undefined,
        publicationStatus: undefined,
      })),
      gallery: base.gallery,
      updatedAt: base.updatedAt,
    };

    const result = migratePublicSiteContent(legacyV1, GMT_CONTENT_DEFAULTS);
    expect(result.fromVersion).toBe(1);
    expect(result.toVersion).toBe(5);
    expect(result.migrationsApplied).toHaveLength(4);
    expect(result.migrationsApplied[0]).toMatch(/^v1→v2:/);
    expect(result.migrationsApplied[1]).toMatch(/^v2→v3:/);
    expect(result.migrationsApplied[2]).toMatch(/^v3→v4:/);
    expect(result.migrationsApplied[3]).toMatch(/^v4→v5:/);
    expect(result.content?.schemaVersion).toBe(5);
    expect(result.warnings.some((w) => w.includes('slug inicial'))).toBe(true);
    expect(result.ok).toBe(true);
  });

  it('conserva slugs explícitos y no inventa precios cuando basePriceMXN es null o ausente', () => {
    const base = cloneContent();
    const customSlug = 'sistema-personalizado-slp-2025';
    const v3Payload: Record<string, unknown> = {
      ...base,
      schemaVersion: 3,
      services: [
        {
          ...base.services[0],
          slug: customSlug,
          title: 'Título editado sin alterar URL',
        },
      ],
      projects: [],
      catalog: [
        {
          ...base.catalog[0],
          basePriceMXN: null,
          relatedServiceIds: [],
          relatedProjectIds: [],
        },
      ],
    };

    const result = migratePublicSiteContent(v3Payload, GMT_CONTENT_DEFAULTS);
    expect(result.migrationsApplied).toHaveLength(2);
    expect(result.migrationsApplied[0]).toMatch(/^v3→v4:/);
    expect(result.migrationsApplied[1]).toMatch(/^v4→v5:/);
    expect(result.content?.services[0].slug).toBe(customSlug);
    expect(result.content?.catalog[0].basePriceMXN).toBeNull();
  });

  it('no corrige ni oculta silenciosamente referencias rotas o datos inválidos durante migración', () => {
    const base = cloneContent();
    const brokenV4: Record<string, unknown> = {
      ...base,
      schemaVersion: 4,
      services: [
        {
          ...base.services[0],
          relatedProjectIds: ['id-roto-no-existe'],
        },
      ],
    };

    const result = migratePublicSiteContent(brokenV4, GMT_CONTENT_DEFAULTS);
    expect(result.ok).toBe(false);
    expect(result.errors.some((e) => e.includes('id-roto-no-existe'))).toBe(true);
  });

  it('rechaza versiones no soportadas o estructuras inválidas', () => {
    const futureRes = migratePublicSiteContent(
      { ...cloneContent(), schemaVersion: 99 },
      GMT_CONTENT_DEFAULTS
    );
    expect(futureRes.ok).toBe(false);
    expect(futureRes.errors[0]).toContain('Versión de esquema');

    const badRoot = migratePublicSiteContent(['no-es-objeto'], GMT_CONTENT_DEFAULTS);
    expect(badRoot.ok).toBe(false);
  });
});
