import type { LinkType } from './types';

const SAFE_SCHEMES = new Set(['http', 'https', 'mailto', 'tel']);

/** Browsers ignore whitespace and control characters inside a scheme, so strip them before inspecting. */
const compact = (url: string) => url.replace(/[\u0000- \u007f-\u009f]/g, '');

export function schemeOf(url: string): string | null {
  const match = /^([a-z][a-z0-9+.-]*):/i.exec(compact(url));
  return match ? match[1].toLowerCase() : null;
}

/** True for empty strings, relative URLs, anchors and the allowed schemes. */
export function hasSafeScheme(url: string): boolean {
  const scheme = schemeOf(url);
  return scheme === null || SAFE_SCHEMES.has(scheme);
}

export const isPlaceholder = (url: string) => url.trim() === '' || url.trim() === '#';

export interface UrlCheck {
  /** `error` = must never be stored; `warning` = safe but probably not what was meant. */
  level: 'ok' | 'placeholder' | 'warning' | 'error';
  message: string;
}

export function checkUrl(url: string, linkType: LinkType): UrlCheck {
  if (linkType === 'none') return { level: 'ok', message: 'This item has no destination.' };
  if (!hasSafeScheme(url)) {
    return {
      level: 'error',
      message: `“${schemeOf(url)}:” links are not allowed. Use http, https, mailto, tel, a path or an #anchor.`,
    };
  }
  if (isPlaceholder(url)) return { level: 'placeholder', message: 'Placeholder link. Add a destination when ready.' };
  const value = url.trim();
  if (/\s/.test(value)) return { level: 'warning', message: 'URLs should not contain spaces.' };
  if (linkType === 'internal' && (schemeOf(value) || value.startsWith('//') || value.startsWith('#'))) {
    return { level: 'warning', message: 'Internal links are usually paths such as /pricing.' };
  }
  if (linkType === 'external' && !schemeOf(value)) {
    return { level: 'warning', message: 'External links should start with https://' };
  }
  if (linkType === 'anchor' && !value.startsWith('#')) {
    return { level: 'warning', message: 'Anchor links should start with #' };
  }
  return { level: 'ok', message: 'Link looks good.' };
}

/** The href renderers may put in the DOM. Unsafe or absent destinations become "#". */
export function safeHref(url: string, linkType: LinkType = 'custom'): string {
  if (linkType === 'none' || isPlaceholder(url) || !hasSafeScheme(url)) return '#';
  return url.trim();
}

/** Largest uploaded image kept in a project, as the length of its data URL. */
export const MAX_DATA_IMAGE_CHARS = 400_000;

/** Uploaded images are stored as raster data URLs. SVG is excluded because it can carry script. */
const DATA_IMAGE = /^data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/]+={0,2}$/i;

export const isDataImage = (url: string) => url.length <= MAX_DATA_IMAGE_CHARS && DATA_IMAGE.test(url.trim());

/** Images are limited to http(s), relative paths, or an uploaded raster data URL. */
export function isSafeImageUrl(url: string): boolean {
  if (/^\s*data:/i.test(url)) return isDataImage(url);
  const scheme = schemeOf(url);
  return scheme === null || scheme === 'http' || scheme === 'https';
}
