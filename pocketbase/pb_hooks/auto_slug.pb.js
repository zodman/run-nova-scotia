/// <reference path="../pb_data/types.d.ts" />

/**
 * Automatically populates convenience fields on `events` records when saved:
 *   1. Derives `year` from the `event_date` calendar picker when omitted.
 *   2. Auto-generates a unique kebab-case `slug` from `name` + `-<year>` when
 *      `slug` is left blank (normalizes manually entered slugs and appends `-2`,
 *      `-3`, etc. on collisions).
 */
onRecordValidate((e) => {
  const slugify = (input) =>
    String(input || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/&amp;/gi, " and ")
      .replace(/&/g, " and ")
      .replace(/['’`]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

  // 1. Auto-fill `year` from `event_date` if empty
  const eventDateStr = String(e.record.get("event_date") || "").trim();
  const dateYear = /^\d{4}/.test(eventDateStr) ? parseInt(eventDateStr.slice(0, 4), 10) : 0;
  const existingYear = Number(e.record.get("year") || 0);
  const derivedEventYear = existingYear > 0 ? existingYear : dateYear;
  if (!existingYear && dateYear > 0) {
    e.record.set("year", dateYear);
  }

  // 2. Auto-generate / normalize `slug`
  const rawSlug = String(e.record.get("slug") || "").trim();
  let base = slugify(rawSlug);

  if (!base) {
    const sourceText = String(e.record.get("name") || "").trim() || "event";
    base = slugify(sourceText) || "event";
    if (derivedEventYear > 0 && !base.endsWith("-" + derivedEventYear)) {
      base = base + "-" + derivedEventYear;
    }
  }

  const recordId = String(e.record.id || "");
  const slugTaken = (candidate) => {
    try {
      const found = e.app.findFirstRecordByData("events", "slug", candidate);
      return Boolean(found && found.id !== recordId);
    } catch (_) {
      return false;
    }
  };

  let candidate = base;
  let suffix = 2;
  while (slugTaken(candidate)) {
    candidate = base + "-" + suffix;
    suffix++;
  }

  e.record.set("slug", candidate);
  return e.next();
}, "events");
