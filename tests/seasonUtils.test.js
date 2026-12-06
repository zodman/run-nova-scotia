import { describe, it, expect } from 'vitest';
import {
  getCurrentYear,
  getActiveSeasonYear,
  getSeasonRangeLabel,
  getYearsOfHistory,
  formatTodayDate,
} from '../src/utils/seasonUtils';

describe('seasonUtils dynamic date helpers', () => {
  it('returns actual calendar year and season range', () => {
    const june2026 = new Date(2026, 5, 15);
    expect(getCurrentYear(june2026)).toBe(2026);
    expect(getActiveSeasonYear(june2026)).toBe(2026);
    expect(getSeasonRangeLabel(june2026)).toBe('2026/2027');
    expect(getYearsOfHistory(june2026)).toBe(43);
  });

  it('rolls activeSeasonYear forward to next year in November and December after AGM', () => {
    const dec2026 = new Date(2026, 11, 6);
    expect(getCurrentYear(dec2026)).toBe(2026);
    expect(getActiveSeasonYear(dec2026)).toBe(2027);
    expect(getSeasonRangeLabel(dec2026)).toBe('2026/2027');
  });

  it('formats today as a human-readable date string', () => {
    const dec2026 = new Date(2026, 11, 6);
    const formatted = formatTodayDate(dec2026);
    expect(formatted).toContain('2026');
    expect(formatted).toContain('December');
    expect(formatted).toContain('6');
  });
});
