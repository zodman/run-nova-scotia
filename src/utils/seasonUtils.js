/**
 * Dynamic date & season helpers so the website always reflects the actual
 * current date and active Run Nova Scotia racing season without manual year edits.
 */

export const FOUNDING_YEAR = 1983;

export function getCurrentYear(now = new Date()) {
  return now.getFullYear();
}

/**
 * After the November AGM & Year-End Celebration (Nov/Dec), Run Nova Scotia
 * transitions its active registration & membership focus to the upcoming year.
 */
export function getActiveSeasonYear(now = new Date()) {
  const year = now.getFullYear();
  const month = now.getMonth(); // 0 = Jan, 10 = Nov, 11 = Dec
  return month >= 10 ? year + 1 : year;
}

export function getSeasonRangeLabel(now = new Date()) {
  const year = now.getFullYear();
  return `${year}/${year + 1}`;
}

export function getYearsOfHistory(now = new Date()) {
  return Math.max(40, now.getFullYear() - FOUNDING_YEAR);
}

export function formatTodayDate(now = new Date()) {
  return now.toLocaleDateString('en-CA', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}
