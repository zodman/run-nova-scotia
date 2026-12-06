/**
 * slug-utils.mjs
 *
 * Pure slugification and collision-safe record slug helpers shared between
 * CLI scripts and unit tests (mirrored in pocketbase/pb_hooks/auto_slug.pb.js).
 */

export function slugifyText(input) {
  return String(input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/&amp;/gi, ' and ')
    .replace(/&/g, ' and ')
    .replace(/['’`]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function generateRecordSlug({
  collection,
  slug,
  name,
  title,
  year,
  event_date,
  iso_date,
  slugExists = () => false,
}) {
  const manual = slugifyText(slug);
  let base = manual;

  if (!base) {
    const sourceText = name || title || 'record';
    base = slugifyText(sourceText) || 'record';

    if (collection === 'events') {
      const dateStr = String(event_date || iso_date || '');
      const derivedYear =
        year || (/^\d{4}/.test(dateStr) ? Number(dateStr.slice(0, 4)) : null);
      if (derivedYear && !base.endsWith(`-${derivedYear}`)) {
        base = `${base}-${derivedYear}`;
      }
    }
  }

  let candidate = base;
  let suffix = 2;
  while (slugExists(candidate)) {
    candidate = `${base}-${suffix}`;
    suffix++;
  }
  return candidate;
}
