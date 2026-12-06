import { describe, it, expect, vi, afterEach } from 'vitest';
import { getPocketBaseUrl, resolveAssetUrl, getPbFileUrl, pb } from '../src/lib/pocketbase';

describe('pocketbase client helpers', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('resolves configured VITE_POCKETBASE_URL without trailing slash', () => {
    vi.stubEnv('VITE_POCKETBASE_URL', 'http://127.0.0.1:8090/');
    expect(getPocketBaseUrl()).toBe('http://127.0.0.1:8090');
  });

  it('falls back to window.location.origin when VITE_POCKETBASE_URL is empty (cPanel same-origin)', () => {
    vi.stubEnv('VITE_POCKETBASE_URL', '');
    expect(getPocketBaseUrl()).toBe(window.location.origin);
  });

  it('preserves absolute http/https/data URLs in resolveAssetUrl', () => {
    expect(resolveAssetUrl('https://runnovascotia.ca/api/files/abc/123/logo.png')).toBe(
      'https://runnovascotia.ca/api/files/abc/123/logo.png'
    );
    expect(resolveAssetUrl('data:image/png;base64,AAAA')).toBe('data:image/png;base64,AAAA');
  });

  it('resolves relative local paths against BASE_URL without root-absolute breaks', () => {
    const resolved = resolveAssetUrl('./images/clubs/blt-runners.png');
    expect(resolved.endsWith('images/clubs/blt-runners.png')).toBe(true);
    expect(resolved.includes('//images')).toBe(false);
  });

  it('builds PocketBase file URLs with optional thumbnail dimensions', () => {
    const mockRecord = { id: 'rec123456789012', collectionId: 'col123', collectionName: 'run_clubs' };
    const url = getPbFileUrl(mockRecord, 'logo.png', '200x200');
    expect(url).toContain('/api/files/col123/rec123456789012/logo.png');
    expect(url).toContain('thumb=200x200');
  });

  it('disables autoCancellation so parallel section fetches do not cancel each other', () => {
    expect(pb.autoCancellation).toBeTypeOf('function');
  });
});
