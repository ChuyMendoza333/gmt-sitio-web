import {
  normalizeSiteContent,
  type NormalizedContentResult,
  type SiteContent,
  type SiteContentDefaults,
} from '@gmt/core';
import { DEFAULT_CATALOG_CATEGORIES, DEFAULT_CATALOG_FAMILIES } from './catalogTaxonomy';
import { DEFAULT_SITE_CONTENT } from './defaultContent';
import { DEFAULT_PROJECT_CATEGORIES } from './projectTaxonomy';
import { DEFAULT_SERVICE_CATEGORIES } from './serviceTaxonomy';

export const GMT_CONTENT_DEFAULTS: SiteContentDefaults = {
  company: DEFAULT_SITE_CONTENT.company,
  serviceCategories: DEFAULT_SERVICE_CATEGORIES,
  services: DEFAULT_SITE_CONTENT.services,
  projectCategories: DEFAULT_PROJECT_CATEGORIES,
  projects: DEFAULT_SITE_CONTENT.projects,
  catalogCategories: DEFAULT_CATALOG_CATEGORIES,
  catalogFamilies: DEFAULT_CATALOG_FAMILIES,
  catalog: DEFAULT_SITE_CONTENT.catalog,
  gallery: DEFAULT_SITE_CONTENT.gallery,
  updatedAt: DEFAULT_SITE_CONTENT.updatedAt,
};

export function normalizePublishedSiteContent(
  raw: Partial<SiteContent>
): NormalizedContentResult {
  return normalizeSiteContent(raw, GMT_CONTENT_DEFAULTS);
}

export function loadPublishedSiteContent(): SiteContent {
  return normalizeSiteContent(DEFAULT_SITE_CONTENT, GMT_CONTENT_DEFAULTS).content;
}
