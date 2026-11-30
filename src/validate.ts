import type { Theme } from './types';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const HEX_COLOR_RE = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]'];
const MAX_PARTNER_NAME = 100;

export const DEFAULT_BASE_URL = 'https://app.lounn.mx';

function fail(message: string): never {
  throw new TypeError('[LounnPartner] ' + message);
}

function parseUrl(value: string): URL | null {
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

export function validateClientId(value: unknown): string {
  if (typeof value !== 'string' || !UUID_RE.test(value)) {
    fail('`clientId` must be a UUID.');
  }
  return value.toLowerCase();
}

/**
 * Returns the origin the iframe is loaded from. Only `https:` is accepted,
 * except `http://localhost` for local development.
 */
export function validateBaseUrl(value: unknown): string {
  if (value === undefined || value === null || value === '') return DEFAULT_BASE_URL;
  const url = typeof value === 'string' ? parseUrl(value) : null;
  if (!url) fail('`baseUrl` must be an absolute URL.');
  const isLocal = url.protocol === 'http:' && LOCAL_HOSTS.indexOf(url.hostname) !== -1;
  if (url.protocol !== 'https:' && !isLocal) fail('`baseUrl` must use https.');
  if (url.username || url.password || (url.pathname !== '/' && url.pathname !== '') || url.search || url.hash) {
    fail('`baseUrl` must be an origin only, e.g. "https://app.lounn.mx".');
  }
  return url.origin;
}

export function validateTheme(theme: unknown): Theme {
  if (theme === undefined || theme === null) return {};
  if (typeof theme !== 'object') fail('`theme` must be an object.');
  const { primaryColor, logoUrl, partnerName } = theme as Record<string, unknown>;
  const out: Theme = {};

  if (primaryColor !== undefined && primaryColor !== '') {
    if (typeof primaryColor !== 'string' || !HEX_COLOR_RE.test(primaryColor)) {
      fail('`theme.primaryColor` must be a hex color such as "#1A2B3C".');
    }
    out.primaryColor = primaryColor;
  }

  if (logoUrl !== undefined && logoUrl !== '') {
    const url = typeof logoUrl === 'string' ? parseUrl(logoUrl) : null;
    if (!url || url.protocol !== 'https:') fail('`theme.logoUrl` must be an absolute https URL.');
    out.logoUrl = url.href;
  }

  if (partnerName !== undefined && partnerName !== '') {
    if (typeof partnerName !== 'string') fail('`theme.partnerName` must be a string.');
    const name = partnerName.trim();
    if (name.length > MAX_PARTNER_NAME) fail('`theme.partnerName` must be at most ' + MAX_PARTNER_NAME + ' characters.');
    if (name) out.partnerName = name;
  }

  return out;
}

export function resolveContainer(value: unknown): HTMLElement {
  let el: unknown = value;
  if (typeof value === 'string') {
    try {
      el = document.querySelector(value);
    } catch {
      fail('`container` is not a valid CSS selector: ' + value);
    }
  }
  if (!el || typeof el !== 'object' || (el as Node).nodeType !== 1) {
    fail('`container` must be an element or a selector that matches one.');
  }
  return el as HTMLElement;
}

export function validateCallback<T>(value: T, name: string): T | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== 'function') fail('`' + name + '` must be a function.');
  return value;
}

export function getParentOrigin(): string {
  const origin = window.location.origin;
  if (!origin || origin === 'null') {
    fail('the page must be served over http(s); file:// and sandboxed pages are not supported.');
  }
  return origin;
}
