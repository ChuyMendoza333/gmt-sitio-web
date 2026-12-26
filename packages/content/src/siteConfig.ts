import siteConfig from './site.config.json';

function normalizeBaseUrl(raw?: string): string {
  const value = (raw || siteConfig.defaultBaseUrl).trim();
  return value.replace(/\/+$/, '');
}

const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;

export const SITE_BASE_URL = normalizeBaseUrl(metaEnv?.VITE_SITE_URL);

export const PUBLIC_SITE_CONFIG = siteConfig;
export const DEFAULT_SOCIAL_IMAGE_PATH = siteConfig.defaultSocialImagePath;
export const PUBLIC_STATIC_ROUTES = siteConfig.publicStaticRoutes;

export function buildCanonicalUrl(pathname: string): string {
  const normalizedPath = pathname.startsWith('/') ? pathname : `/${pathname}`;
  const cleanPath = normalizedPath === '/' ? '/' : normalizedPath.replace(/\/+$/, '');
  return `${SITE_BASE_URL}${cleanPath}`;
}

export function buildAbsoluteAssetUrl(assetPath: string): string {
  if (/^https?:\/\//i.test(assetPath)) return assetPath;
  const normalized = assetPath.startsWith('/') ? assetPath : `/${assetPath}`;
  return `${SITE_BASE_URL}${normalized}`;
}
