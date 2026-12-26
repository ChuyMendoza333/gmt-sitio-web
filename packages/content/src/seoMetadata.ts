import type { SiteContent } from '@gmt/core';
import siteConfig from './site.config.json';

export interface PublicSeoMetadata {
  title: string;
  description: string;
  canonicalBaseUrl: string;
  defaultSocialImagePath: string;
  shortName: string;
  legalName: string;
}

export function extractPublicSeoMetadata(content: Pick<SiteContent, 'company'>): PublicSeoMetadata {
  return {
    title: content.company.seoTitle.trim(),
    description: content.company.seoDescription.trim(),
    canonicalBaseUrl: siteConfig.defaultBaseUrl.replace(/\/+$/, ''),
    defaultSocialImagePath: siteConfig.defaultSocialImagePath,
    shortName: content.company.shortName.trim(),
    legalName: content.company.legalName.trim(),
  };
}

export function validatePublicSeoMetadata(content: Pick<SiteContent, 'company'>): {
  errors: string[];
  warnings: string[];
} {
  const errors: string[] = [];
  const warnings: string[] = [];
  const seo = extractPublicSeoMetadata(content);

  if (!seo.title) {
    errors.push('Falta el título SEO principal (company.seoTitle).');
  } else if (seo.title.length < 20 || seo.title.length > 70) {
    warnings.push(
      `El título SEO tiene ${seo.title.length} caracteres (rango recomendado: 30–60).`
    );
  }

  if (!seo.description) {
    errors.push('Falta la descripción SEO principal (company.seoDescription).');
  } else if (seo.description.length < 60 || seo.description.length > 180) {
    warnings.push(
      `La descripción SEO tiene ${seo.description.length} caracteres (rango recomendado: 120–160).`
    );
  }

  return { errors, warnings };
}
