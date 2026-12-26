export function normalizeBaseUrl(raw: string | undefined, fallback: string): string {
  const value = (raw || fallback).trim();
  return value.replace(/\/+$/, '');
}

export function buildCanonicalUrl(baseUrl: string, pathname: string): string {
  const normalizedBase = normalizeBaseUrl(baseUrl, '');
  const normalizedPath = pathname.startsWith('/') ? pathname : `/${pathname}`;
  const cleanPath = normalizedPath === '/' ? '/' : normalizedPath.replace(/\/+$/, '');
  return `${normalizedBase}${cleanPath}`;
}

export function buildAbsoluteAssetUrl(baseUrl: string, assetPath: string): string {
  if (/^https?:\/\//i.test(assetPath)) return assetPath;
  const normalizedBase = normalizeBaseUrl(baseUrl, '');
  const normalized = assetPath.startsWith('/') ? assetPath : `/${assetPath}`;
  return `${normalizedBase}${normalized}`;
}
