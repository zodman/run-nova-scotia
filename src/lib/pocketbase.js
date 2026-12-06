import PocketBase from 'pocketbase';

/**
 * Resolve the PocketBase base URL:
 * - In local development, set VITE_POCKETBASE_URL=http://127.0.0.1:8090
 * - In cPanel production, leave VITE_POCKETBASE_URL empty so requests go same-origin
 *   through Apache .htaccess (/api/* -> http://127.0.0.1:8090/api/*)
 */
export function getPocketBaseUrl() {
  const configured = (import.meta.env.VITE_POCKETBASE_URL || '').trim().replace(/\/$/, '');
  if (configured) return configured;
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return '';
}

export function isPocketBaseEnabled() {
  return String(import.meta.env.VITE_USE_POCKETBASE ?? 'true').toLowerCase() !== 'false';
}

export const pb = new PocketBase(getPocketBaseUrl() || 'http://127.0.0.1:8090');
// Allow parallel section fetches (Events, Community, Sponsors, Membership) without auto-cancelling
pb.autoCancellation(false);

/**
 * Build a PocketBase file URL (stored locally in public/uploads/ via pb_data/storage).
 * Supports optional PocketBase thumbnail sizing (e.g. '400x260', '200x200').
 */
export function getPbFileUrl(record, filename, thumb = '') {
  if (!record || !filename) return '';
  try {
    return pb.files.getURL(record, filename, thumb ? { thumb } : undefined);
  } catch {
    return '';
  }
}

/**
 * Resolve either an absolute URL (PocketBase/remote) or a Vite base-relative local path.
 */
export function resolveAssetUrl(url) {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  const base = import.meta.env.BASE_URL || './';
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  const cleanPath = url.replace(/^\.?\//, '');
  return `${cleanBase}${cleanPath}`;
}
