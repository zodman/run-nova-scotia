/// <reference path="../pb_data/types.d.ts" />

/**
 * Live RFC-5545 iCalendar feed served directly from PocketBase SQLite.
 *
 * Route: GET /api/events.ics
 * Optional query params:
 *   ?category=PERFORMANCE|NORMAL|EXTRA
 *   ?year=2026|2027
 */
routerAdd("GET", "/api/events.ics", (e) => {
  const escapeIcs = (str) => {
    if (!str) return "";
    return String(str)
      .replace(/\\/g, "\\\\")
      .replace(/;/g, "\\;")
      .replace(/,/g, "\\,")
      .replace(/\r?\n/g, "\\n");
  };

  const info = e.requestInfo();
  const query = info.query || {};
  const category = String(query.category || "").toUpperCase();
  const year = parseInt(String(query.year || ""), 10);

  let filter = 'status = "published"';
  const params = {};

  if (category === "PERFORMANCE" || category === "NORMAL" || category === "EXTRA") {
    filter += " && category = {:category}";
    params.category = category;
  }
  if (!isNaN(year) && year >= 2020 && year <= 2100) {
    filter += " && year = {:year}";
    params.year = year;
  }

  const records = $app.findRecordsByFilter(
    "events",
    filter,
    "event_date,name",
    500,
    0,
    params
  );

  let latestUpdated = "";
  for (let i = 0; i < records.length; i++) {
    const upd = String(records[i].get("updated") || "");
    if (upd > latestUpdated) latestUpdated = upd;
  }

  const dtStamp = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Run Nova Scotia//Live PocketBase Race Calendar//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:Run Nova Scotia Race Calendar",
    "X-WR-CALDESC:Official Nova Scotia Road Race & Partner Calendar. Live subscription feed.",
    "X-WR-TIMEZONE:America/Halifax",
    "REFRESH-INTERVAL;VALUE=DURATION:P1D",
    "X-PUBLISHED-TTL:P1D",
  ];

  for (let i = 0; i < records.length; i++) {
    const rec = records[i];
    const rawEventDate = String(rec.get("event_date") || "").trim();
    const isoDate = /^\d{4}-\d{2}-\d{2}/.test(rawEventDate) ? rawEventDate.slice(0, 10) : "";
    if (!isoDate) continue;

    const cleanDate = isoDate.replace(/-/g, "");
    const slug = String(rec.get("slug") || rec.id);
    const name = String(rec.get("name") || "Nova Scotia Race");
    const location = String(rec.get("location") || "Nova Scotia, Canada");
    const regUrl = String(rec.get("registration_url") || rec.get("website_url") || "https://runnovascotia.ca");
    const desc = String(rec.get("description") || "");
    const cat = String(rec.get("category") || "");
    const source = String(rec.get("event_source") || "");
    const organizer = String(rec.get("organizer") || "");
    const distances = rec.get("distances");

    const descParts = [];
    if (desc) descParts.push(desc);
    if (Array.isArray(distances) && distances.length > 0) {
      descParts.push("📍 Distances: " + distances.join(", "));
    }
    if (cat) descParts.push("🏆 Category: " + cat);
    if (source) descParts.push("🏁 Source: " + source);
    if (organizer) descParts.push("👤 Host: " + organizer);
    descParts.push("🔗 Registration & Details: " + regUrl);

    lines.push("BEGIN:VEVENT");
    lines.push("UID:" + slug + "-" + cleanDate + "@runnovascotia.ca");
    lines.push("DTSTAMP:" + dtStamp);
    lines.push("DTSTART:" + cleanDate + "T120000Z");
    lines.push("DTEND:" + cleanDate + "T150000Z");
    lines.push("SUMMARY:" + escapeIcs("🏃 " + name));
    lines.push("DESCRIPTION:" + escapeIcs(descParts.join("\n\n")));
    lines.push("LOCATION:" + escapeIcs(location));
    lines.push("URL:" + regUrl);
    lines.push("STATUS:CONFIRMED");
    lines.push("TRANSP:TRANSPARENT");
    lines.push("END:VEVENT");
  }

  lines.push("END:VCALENDAR");
  const body = lines.join("\r\n");

  e.response.header().set("Content-Type", "text/calendar; charset=utf-8");
  e.response.header().set("Content-Disposition", 'inline; filename="run-nova-scotia-events.ics"');
  e.response.header().set("Cache-Control", "public, max-age=900");
  if (latestUpdated) {
    e.response.header().set("ETag", '"rns-ics-' + records.length + "-" + latestUpdated + '"');
  }
  return e.string(200, body);
});
