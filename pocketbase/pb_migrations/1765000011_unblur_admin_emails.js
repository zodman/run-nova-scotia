/// <reference path="../pb_data/types.d.ts" />

/**
 * Migration 1765000011: Unblur / Unhide Email Fields in PocketBase Admin UI
 *
 * Sets `hidden = false` on private email fields so board admins can read and
 * edit them normally in `/_/` without PocketBase's blurred/hidden mask.
 * Public REST API privacy is enforced dynamically per-request by `onRecordEnrich`
 * in `pb_hooks/public_submissions.pb.js` (stripping emails whenever the caller
 * is not an authenticated superuser).
 */
migrate((app) => {
  const unhide = (colName, fieldNames) => {
    const col = app.findCollectionByNameOrId(colName);
    let changed = false;
    for (const name of fieldNames) {
      const f = col.fields.getByName(name);
      if (f && f.hidden) {
        f.hidden = false;
        changed = true;
      }
    }
    if (changed) app.save(col);
  };

  unhide("board_members", ["email", "contact_emails"]);
  unhide("site_settings", ["registrar_email", "contact_emails"]);
  unhide("contact_messages", ["resolved_email"]);
  unhide("volunteer_signups", ["resolved_email"]);
}, (app) => {
  const hide = (colName, fieldNames) => {
    const col = app.findCollectionByNameOrId(colName);
    let changed = false;
    for (const name of fieldNames) {
      const f = col.fields.getByName(name);
      if (f && !f.hidden) {
        f.hidden = true;
        changed = true;
      }
    }
    if (changed) app.save(col);
  };

  hide("board_members", ["email", "contact_emails"]);
  hide("site_settings", ["registrar_email", "contact_emails"]);
  hide("contact_messages", ["resolved_email"]);
  hide("volunteer_signups", ["resolved_email"]);
});
