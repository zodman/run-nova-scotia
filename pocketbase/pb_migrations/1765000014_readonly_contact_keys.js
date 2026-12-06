/// <reference path="../pb_data/types.d.ts" />

/**
 * Migration 1765000014: Make `contact_keys` Strictly Read-Only (Computed)
 *
 * Removes the manually editable `contact_keys` column from `community_board`.
 * Instead, `pb_hooks/public_submissions.pb.js` (`onRecordEnrich`) dynamically
 * computes `contact_keys` (read-only via `e.record.withCustomData(true)`) directly
 * from `Object.keys(contact_emails)` so admins only ever maintain one JSON map.
 */
migrate((app) => {
  const boardCol = app.findCollectionByNameOrId("community_board");
  const f = boardCol.fields.getByName("contact_keys");
  if (f) {
    boardCol.fields.removeById(f.id);
    app.save(boardCol);
  }
}, (app) => {
  const boardCol = app.findCollectionByNameOrId("community_board");
  if (!boardCol.fields.getByName("contact_keys")) {
    boardCol.fields.add(new Field({ name: "contact_keys", type: "json" }));
    app.save(boardCol);
  }
});
