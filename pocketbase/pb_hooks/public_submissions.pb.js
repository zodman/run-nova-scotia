/// <reference path="../pb_data/types.d.ts" />

/**
 * Single-Center-of-Control Communications & Unified Inbox Guard
 *
 * - Forces safe initial statuses on `inbox_submissions` based on `type`.
 * - Resolves private destination emails server-side from optional
 *   `community_board.contact_emails` JSON maps (e.g. `{"volunteer_management":"foo@bar.com"}`)
 *   and main `site_settings.contact_emails["general"]`.
 * - Strips private email fields from non-superuser API responses via
 *   `onRecordEnrich`, while keeping them completely unblurred in PocketBase Admin (/_/).
 *
 * Note: PocketBase runs each hook callback in an isolated Goja VM, so helper
 * functions are defined inside each handler rather than at file top-level.
 */

onRecordCreate((e) => {
  const parseJsonMap = (record, fieldName) => {
    if (!record) return {};
    try {
      const raw = record.getString(fieldName);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (_) {
      return {};
    }
  };

  const type = String(e.record.getString("type") || "contact").trim();

  // 1. Force safe server-controlled status
  if (type === "event_submission" || type === "series_application") {
    e.record.set("status", "pending");
  } else if (type === "newsletter") {
    e.record.set("status", "confirmed");
  } else {
    e.record.set("status", "new");
  }

  // 2. Determine routing key & optional board coordinator
  let defaultKey = "general";
  if (type === "volunteer_signup") defaultKey = "volunteer_management";
  else if (type === "series_application") defaultKey = "road_race_series";

  let contactKey = String(e.record.getString("contact_key") || defaultKey).trim();
  let boardMemberId = String(e.record.getString("board_member") || "").trim();

  if (type === "volunteer_signup") {
    const oppId = String(e.record.getString("opportunity") || "").trim();
    if (oppId && !boardMemberId) {
      try {
        const opp = e.app.findRecordById("resources_volunteers", oppId);
        if (opp) {
          boardMemberId = opp.getString("coordinator") || boardMemberId;
          contactKey = opp.getString("contact_key") || contactKey;
        }
      } catch (_) {
        // ignore missing opportunity
      }
    }
  }

  // 3. Resolve private destination email from community_board or site_settings
  let member = null;
  if (boardMemberId) {
    try {
      member = e.app.findRecordById("community_board", boardMemberId);
    } catch (_) {
      member = null;
    }
  }
  if (!member && contactKey && contactKey !== "general") {
    try {
      const allBoard = e.app.findAllRecords("community_board");
      for (const b of allBoard) {
        if (!b.getBool("active")) continue;
        const map = parseJsonMap(b, "contact_emails");
        if (map[contactKey]) {
          member = b;
          break;
        }
      }
    } catch (_) {
      // ignore
    }
  }

  let resolvedEmail = "";
  if (member) {
    e.record.set("board_member", member.id);
    const map = parseJsonMap(member, "contact_emails");
    resolvedEmail = String((contactKey && map[contactKey]) || member.getString("email") || "");
  }
  if (!resolvedEmail) {
    try {
      const settings = e.app.findFirstRecordByData("site_settings", "key", "default");
      const map = parseJsonMap(settings, "contact_emails");
      resolvedEmail = String((contactKey && map[contactKey]) || map["general"] || "");
    } catch (_) {
      // ignore
    }
  }

  e.record.set("contact_key", contactKey);
  if (resolvedEmail) {
    e.record.set("resolved_email", resolvedEmail);
  }
  return e.next();
}, "inbox_submissions");

// Strip private email fields from non-superuser API responses dynamically
// while keeping them completely visible (unblurred) in PocketBase Admin UI (/_/),
// and expose `contact_keys` strictly as a read-only computed array derived from `contact_emails`.
onRecordEnrich((e) => {
  let keys = [];
  try {
    const raw = e.record.getString("contact_emails");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        keys = Object.keys(parsed).filter((k) => Boolean(parsed[k]));
      }
    }
  } catch (_) {
    keys = [];
  }
  if (!keys.length && String(e.record.getString("email") || "").trim()) {
    keys = ["general"];
  }

  e.record.withCustomData(true);
  e.record.set("contact_keys", keys);

  if (!e.requestInfo || !e.requestInfo.hasSuperuserAuth()) {
    e.record.hide("email", "contact_emails");
  }
  return e.next();
}, "community_board");

onRecordEnrich((e) => {
  if (!e.requestInfo || !e.requestInfo.hasSuperuserAuth()) {
    e.record.hide("registrar_email", "contact_emails");
  }
  return e.next();
}, "site_settings");

onRecordEnrich((e) => {
  if (!e.requestInfo || !e.requestInfo.hasSuperuserAuth()) {
    e.record.hide("resolved_email");
  }
  return e.next();
}, "inbox_submissions");
