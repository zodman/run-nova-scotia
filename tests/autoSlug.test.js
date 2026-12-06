import { describe, it, expect } from 'vitest';
import { slugifyText, generateRecordSlug } from '../scripts/slug-utils.mjs';

describe('auto-slug generation for events (TDD)', () => {
  it('converts event names with punctuation, accents, and ampersands into kebab-case slugs', () => {
    expect(slugifyText('Halifax Road Hammers')).toBe('halifax-road-hammers');
    expect(slugifyText("O’Regan’s Green Light & Auto")).toBe('oregans-green-light-and-auto');
    expect(slugifyText('Café Run — École 5K!')).toBe('cafe-run-ecole-5k');
  });

  it('appends event year when generating slugs for events unless already present', () => {
    expect(
      generateRecordSlug({
        collection: 'events',
        name: 'Maritime Coastal 10K',
        year: 2027,
      })
    ).toBe('maritime-coastal-10k-2027');

    expect(
      generateRecordSlug({
        collection: 'events',
        name: 'Ugly Christmas Sweater Run 2026',
        year: 2026,
      })
    ).toBe('ugly-christmas-sweater-run-2026');
  });

  it('derives year from event_date picker value when year is omitted on events', () => {
    expect(
      generateRecordSlug({
        collection: 'events',
        name: 'Valley Harvest 5K',
        event_date: '2027-10-10 12:00:00.000Z',
      })
    ).toBe('valley-harvest-5k-2027');
  });

  it('preserves and normalizes manually entered event slugs', () => {
    expect(
      generateRecordSlug({
        collection: 'events',
        slug: 'My Custom Slug!!',
        name: 'Ignored Name',
        year: 2027,
      })
    ).toBe('my-custom-slug');
  });

  it('appends -2, -3 suffixes when event slug already exists', () => {
    const existing = new Set(['halifax-10k-2027', 'halifax-10k-2027-2']);
    expect(
      generateRecordSlug({
        collection: 'events',
        name: 'Halifax 10K',
        year: 2027,
        slugExists: (candidate) => existing.has(candidate),
      })
    ).toBe('halifax-10k-2027-3');
  });
});
