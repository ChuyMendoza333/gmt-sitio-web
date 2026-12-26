import {
  getProductMediaBasePath,
  getProjectMediaBasePath,
  type SiteContent,
} from '@gmt/core';

export interface PublicMediaManifestEntry {
  entityType: 'company' | 'service' | 'project' | 'catalog' | 'gallery';
  entityId: string;
  entitySlug?: string;
  resourceId: string;
  mediaType: string;
  path: string;
  title: string;
  coverImageUrl?: string;
  expectedBaseDirectory?: string;
}

export interface PublicMediaManifestDocument {
  schemaVersion: 1;
  generatedAt: string;
  totalResources: number;
  entries: PublicMediaManifestEntry[];
}

export function buildPublicMediaManifest(
  content: SiteContent,
  generatedAt = new Date().toISOString()
): PublicMediaManifestDocument {
  const entries: PublicMediaManifestEntry[] = [];

  for (const service of content.services) {
    for (const item of service.media ?? []) {
      entries.push({
        entityType: 'service',
        entityId: service.id,
        entitySlug: service.slug,
        resourceId: item.id,
        mediaType: 'image',
        path: item.url,
        title: item.caption || item.alt || service.title,
      });
    }
    for (const doc of service.documentation ?? []) {
      entries.push({
        entityType: 'service',
        entityId: service.id,
        entitySlug: service.slug,
        resourceId: doc.id,
        mediaType: doc.format || 'document',
        path: doc.url,
        title: doc.label,
      });
    }
  }

  for (const project of content.projects) {
    const baseDir = getProjectMediaBasePath(project.slug);
    if (project.imageUrl) {
      entries.push({
        entityType: 'project',
        entityId: project.id,
        entitySlug: project.slug,
        resourceId: `${project.id}-cover`,
        mediaType: 'cover_image',
        path: project.imageUrl,
        title: `${project.title} (portada)`,
        expectedBaseDirectory: baseDir,
      });
    }
    for (const item of project.media ?? []) {
      entries.push({
        entityType: 'project',
        entityId: project.id,
        entitySlug: project.slug,
        resourceId: item.id,
        mediaType: item.type,
        path: item.path,
        title: item.title,
        coverImageUrl: item.coverImageUrl,
        expectedBaseDirectory: baseDir,
      });
    }
  }

  for (const product of content.catalog) {
    const baseDir = getProductMediaBasePath(product.slug);
    if (product.imageUrl) {
      entries.push({
        entityType: 'catalog',
        entityId: product.id,
        entitySlug: product.slug,
        resourceId: `${product.id}-cover`,
        mediaType: 'cover_image',
        path: product.imageUrl,
        title: `${product.name} (portada)`,
        expectedBaseDirectory: baseDir,
      });
    }
    for (const item of product.media ?? []) {
      entries.push({
        entityType: 'catalog',
        entityId: product.id,
        entitySlug: product.slug,
        resourceId: item.id,
        mediaType: item.type,
        path: item.path,
        title: item.title,
        coverImageUrl: item.coverImageUrl,
        expectedBaseDirectory: baseDir,
      });
    }
    for (const doc of product.documentation ?? []) {
      entries.push({
        entityType: 'catalog',
        entityId: product.id,
        entitySlug: product.slug,
        resourceId: doc.id,
        mediaType: doc.format || 'document',
        path: doc.url,
        title: doc.label,
        expectedBaseDirectory: baseDir,
      });
    }
  }

  for (const item of content.gallery) {
    entries.push({
      entityType: 'gallery',
      entityId: item.id,
      resourceId: item.id,
      mediaType: 'photo',
      path: item.imageUrl,
      title: item.title,
    });
  }

  return {
    schemaVersion: 1,
    generatedAt,
    totalResources: entries.length,
    entries,
  };
}
