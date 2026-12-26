import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  buildAbsoluteAssetUrl,
  buildCanonicalUrl,
  DEFAULT_SOCIAL_IMAGE_PATH,
} from '@gmt/content';

interface PageMetaOptions {
  robots?: string;
  image?: string;
  canonicalPath?: string;
}

function setMetaTag(selector: string, attribute: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attribute, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonicalLink(href: string) {
  let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

export function usePageMeta(title: string, description?: string, options?: PageMetaOptions) {
  const { pathname } = useLocation();
  const robots = options?.robots ?? 'index, follow';
  const canonicalUrl = buildCanonicalUrl(options?.canonicalPath ?? pathname);
  const imageUrl = buildAbsoluteAssetUrl(options?.image ?? DEFAULT_SOCIAL_IMAGE_PATH);

  useEffect(() => {
    if (title) {
      document.title = title;
      setMetaTag('meta[property="og:title"]', 'property', 'og:title', title);
      setMetaTag('meta[name="twitter:title"]', 'name', 'twitter:title', title);
    }

    if (description) {
      setMetaTag('meta[name="description"]', 'name', 'description', description);
      setMetaTag('meta[property="og:description"]', 'property', 'og:description', description);
      setMetaTag('meta[name="twitter:description"]', 'name', 'twitter:description', description);
    }

    setCanonicalLink(canonicalUrl);
    setMetaTag('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
    setMetaTag('meta[property="og:image"]', 'property', 'og:image', imageUrl);
    setMetaTag('meta[name="twitter:image"]', 'name', 'twitter:image', imageUrl);
    setMetaTag('meta[name="robots"]', 'name', 'robots', robots);
  }, [title, description, canonicalUrl, imageUrl, robots]);
}
