/// <reference path="../pb_data/types.d.ts" />

/**
 * Scheduled external partner event sync (daily at 06:00 AST / 10:00 UTC).
 *
 * Legacy runnovascotia.ca WordPress feeds are retired and excluded; official
 * Run NS events are managed manually in PocketBase Admin (/_/).
 *
 * Partner sources synced:
 *   1. Atlantic Chip API: https://timer.raceroster.com/widgets/api/g7QHLyu5Ejpahe7MWgnqXcz?offset=0
 *   2. Route 541 HTML:    https://www.route541.com/Events/UpcomingEvents
 *   3. Race Roster API:   https://search.raceroster.com/search?q=nova%20scotia&t=upcoming
 */
cronAdd("rns_external_partner_sync", "0 10 * * *", () => {
  const cleanText = (s) =>
    String(s || "")
      .toLowerCase()
      .replace(/&#8217;|&#039;|['’]/g, "")
      .replace(/&amp;|&/g, "and")
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();

  const slugify = (name, year) => {
    const base = String(name || "event")
      .toLowerCase()
      .replace(/&amp;|&/g, "and")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    return year && !base.endsWith("-" + year) ? base + "-" + year : base;
  };

  const inferRegion = (location) => {
    const loc = String(location || "").toLowerCase();
    if (/halifax|dartmouth|burnside|bedford|sackville|cole harbour|timberlea|eastern passage|fall river|st\.?\s*margarets/.test(loc)) return "Halifax Metro";
    if (/sydney|cape breton|glace bay|baddeck|ingonish|port hawkesbury|isle madame|inverness/.test(loc)) return "Cape Breton";
    if (/wolfville|kentville|port williams|windsor|annapolis|berwick|middleton|digby|hantsport|valley/.test(loc)) return "Annapolis Valley";
    if (/lunenburg|mahone bay|bridgewater|chester|liverpool|shelburne|yarmouth|barrington|south shore/.test(loc)) return "South Shore";
    if (/truro|new glasgow|pictou|antigonish|amherst|stellarton|tatamagouche/.test(loc)) return "Northern NS";
    return "Province-wide";
  };

  const outOfProvinceRe = /\b(new brunswick|nb|prince edward island|pei|pe|newfoundland|nl|maine|usa|fredericton|moncton|saint john|dieppe|shediac|memramcook|miramichi|bathurst|edmundston|campbellton|welshpool|lubec|charlottetown|summerside|cavendish|montague)\b/i;
  const nonRaceRe = /\b(memberships?|annual membership|club dues|season pass only)\b/i;
  const shouldSkip = (name, location) => {
    const n = String(name || "").trim();
    const l = String(location || "").trim();
    if (!n || nonRaceRe.test(n)) return true;
    if (outOfProvinceRe.test(l) || outOfProvinceRe.test(n)) return true;
    return false;
  };

  const parseIso = (raw) => {
    const str = String(raw || "").trim();
    const m = str.match(/(\d{4}-\d{2}-\d{2})/);
    if (m) return m[1];
    const d = new Date(str);
    if (!isNaN(d.getTime())) {
      const y = d.getUTCFullYear();
      const mo = String(d.getUTCMonth() + 1).padStart(2, "0");
      const da = String(d.getUTCDate()).padStart(2, "0");
      return y + "-" + mo + "-" + da;
    }
    return "";
  };

  const eventsCol = $app.findCollectionByNameOrId("events");
  const logsCol = $app.findCollectionByNameOrId("sys_sync_logs");
  const existing = $app.findRecordsByFilter("events", "id != ''", "event_date", 1000, 0);

  const isAlreadyTracked = (name, url, rawDate) => {
    const cn = cleanText(name);
    const baseUrl = String(url || "").split("?")[0].replace(/\/$/, "").toLowerCase();
    const candIso = parseIso(rawDate);
    for (let i = 0; i < existing.length; i++) {
      const rec = existing[i];
      const exIso = parseIso(rec.get("event_date"));
      if (candIso && exIso) {
        const diffDays = Math.abs(new Date(candIso + "T00:00:00Z").getTime() - new Date(exIso + "T00:00:00Z").getTime()) / 86400000;
        if (diffDays > 3) continue;
      }
      const reg = String(rec.get("registration_url") || "").split("?")[0].replace(/\/$/, "").toLowerCase();
      const web = String(rec.get("website_url") || "").split("?")[0].replace(/\/$/, "").toLowerCase();
      if (baseUrl && (reg === baseUrl || web === baseUrl)) return true;
      const en = cleanText(rec.get("name"));
      if (cn && en && (en.indexOf(cn) !== -1 || cn.indexOf(en) !== -1)) return true;
    }
    return false;
  };

  const saveSyncLog = (source, fetched, created, status, details) => {
    const log = new Record(logsCol);
    log.set("ran_at", new Date().toISOString());
    log.set("source", source);
    log.set("fetched_count", fetched);
    log.set("created_count", created);
    log.set("updated_count", 0);
    log.set("status", status);
    log.set("details", details || {});
    $app.save(log);
  };

  const createDraft = (source, item) => {
    const iso = parseIso(item.date) || new Date().getUTCFullYear() + "-01-01";
    const year = parseInt(iso.slice(0, 4), 10) || new Date().getUTCFullYear();
    const cleanName = String(item.name).trim();
    const slug = slugify(cleanName, year);
    const rawLoc = item.location || "Nova Scotia, Canada";
    const normalizedLoc = /,\s*ns\b|nova scotia/i.test(rawLoc) ? rawLoc : rawLoc + ", NS";
    const region = inferRegion(normalizedLoc);
    const distances = /\bhyrox\b/i.test(cleanName)
      ? ["8 × 1K Run + 8 Fitness Stations"]
      : /\b10\s*k/i.test(cleanName)
        ? ["10K"]
        : /\b5\s*k/i.test(cleanName)
          ? ["5K"]
          : ["See event page"];
    const driveMap = {
      "Halifax Metro": "~15-20 min",
      "Annapolis Valley": "~1 hr 15 min",
      "South Shore": "~1 hr 15 min",
      "Northern NS": "~1 hr 30 min",
      "Cape Breton": "~4 hr",
    };

    const rec = new Record(eventsCol);
    rec.set("slug", slug);
    rec.set("name", cleanName);
    rec.set("year", year);
    rec.set("event_date", iso + " 12:00:00.000Z");
    rec.set("custom_date_label", "");
    rec.set("location", normalizedLoc);
    rec.set("region", region);
    rec.set("distances", distances);
    rec.set("category", /\bhyrox\b|\bbrew\b|\bfun run\b/i.test(cleanName) ? "EXTRA" : "NORMAL");
    rec.set("event_source", source);
    rec.set("series_type", source + " Event");
    rec.set("organizer", item.organizer || source);
    rec.set("description", cleanName + " in " + normalizedLoc + ". Listed via " + source + " — check the registration link for full details.");
    rec.set("course_surface", /\bhyrox\b/i.test(cleanName) ? "Indoor Gym & Paved Run Loop" : "Paved Road / Trail");
    rec.set("elevation_profile", "See course details");
    rec.set("registration_price", "See " + source + " for registration fees");
    rec.set("registration_url", item.url || "");
    rec.set("website_url", item.url || "");
    rec.set("results_url", source === "Route 541" ? "https://www.route541.com/Results" : "https://atlanticchip.ca/events/");
    rec.set("google_maps_url", "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(normalizedLoc));
    rec.set("drive_time_from_halifax", driveMap[region] || "Nova Scotia");
    rec.set("cover_image_url", item.imageUrl || "https://images.unsplash.com/photo-1513593771513-7b58b6c4af38?auto=format&fit=crop&w=800&q=80");
    rec.set("highlight_badge", source);
    rec.set("sync_source_id", slugify(source) + ":" + slug);
    rec.set("featured_on_homepage", false);
    rec.set("status", "draft");
    $app.save(rec);
    existing.push(rec);
    return slug;
  };

  // 1. Atlantic Chip API
  try {
    const res = $http.send({
      url: "https://timer.raceroster.com/widgets/api/g7QHLyu5Ejpahe7MWgnqXcz?offset=0",
      method: "GET",
      timeout: 30,
    });
    const rows = (res.json && res.json.rows) || [];
    const createdSlugs = [];
    for (let i = 0; i < rows.length; i++) {
      const info = rows[i][0] || {};
      const loc = rows[i][2] || "Nova Scotia, Canada";
      if (shouldSkip(info.name, loc) || isAlreadyTracked(info.name, info.url, rows[i][1])) continue;
      try {
        createdSlugs.push(createDraft("Atlantic Chip", {
          name: info.name,
          url: info.url || "",
          date: rows[i][1] || "",
          location: rows[i][2] || "Nova Scotia, Canada",
          imageUrl: info.logo || "",
        }));
      } catch (_) {}
    }
    saveSyncLog("Atlantic Chip", rows.length, createdSlugs.length, "ok", { created_slugs: createdSlugs });
  } catch (err) {
    saveSyncLog("Atlantic Chip", 0, 0, "error", { error: String(err) });
  }

  // 2. Route 541 Upcoming Events HTML
  try {
    const res = $http.send({
      url: "https://www.route541.com/Events/UpcomingEvents",
      method: "GET",
      timeout: 30,
    });
    const html = res.raw || "";
    const trRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
    let m;
    let fetched = 0;
    const createdSlugs = [];
    while ((m = trRegex.exec(html)) !== null) {
      const row = m[1];
      if (row.indexOf("/Events/Summary?EVENT_ID=") === -1) continue;
      const linkMatch = row.match(/href="([^"]*\/Events\/Summary\?EVENT_ID=[^"]*)"/i);
      const tdRegex = /<td[^>]*>([\s\S]*?)<\/td>/gi;
      const cells = [];
      let cm;
      while ((cm = tdRegex.exec(row)) !== null) {
        cells.push(cm[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
      }
      if (cells.length >= 5) {
        fetched++;
        const url = linkMatch ? "https://www.route541.com" + linkMatch[1] : "";
        if (!shouldSkip(cells[1], cells[3]) && !isAlreadyTracked(cells[1], url, cells[4])) {
          try {
            createdSlugs.push(createDraft("Route 541", {
              name: cells[1],
              organizer: cells[2],
              location: cells[3],
              date: cells[4],
              url,
            }));
          } catch (_) {}
        }
      }
    }
    saveSyncLog("Route 541", fetched, createdSlugs.length, "ok", { created_slugs: createdSlugs });
  } catch (err) {
    saveSyncLog("Route 541", 0, 0, "error", { error: String(err) });
  }

  // 3. Race Roster NS Search API
  try {
    let nextUrl = "https://search.raceroster.com/search?q=nova%20scotia&t=upcoming";
    let fetched = 0;
    const createdSlugs = [];
    let guard = 0;
    while (nextUrl && guard < 10) {
      guard++;
      const res = $http.send({ url: nextUrl, method: "GET", timeout: 30 });
      const items = (res.json && res.json.data) || [];
      fetched += items.length;
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        const name = it.name || it.title || "";
        const url = it.url || "";
        const loc = [it.city, it.province || "NS"].filter(Boolean).join(", ");
        if (shouldSkip(name, loc) || isAlreadyTracked(name, url, it.startDate || it.date)) continue;
        try {
          createdSlugs.push(createDraft("Race Roster", {
            name,
            date: it.startDate || it.date || "",
            location: [it.city, it.province || "NS"].filter(Boolean).join(", "),
            url,
            imageUrl: it.imageUrl || it.logoUrl || "",
          }));
        } catch (_) {}
      }
      nextUrl = (res.json && res.json.meta && res.json.meta.nextPage) || "";
    }
    saveSyncLog("Race Roster", fetched, createdSlugs.length, "ok", { created_slugs: createdSlugs });
  } catch (err) {
    saveSyncLog("Race Roster", 0, 0, "error", { error: String(err) });
  }
});
