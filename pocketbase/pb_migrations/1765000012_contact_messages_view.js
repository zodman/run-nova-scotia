/// <reference path="../pb_data/types.d.ts" />

/**
 * Migration 1765000012: Admin Read-Only `contact_messages_view` View Collection
 *
 * PocketBase `view` collections are SQLite VIEWs (read-only), so `contact_messages`
 * remains the underlying `base` intake table for public form POSTs while
 * `contact_messages_view` gives board admins a unified joined view combining
 * each incoming message with its linked `board_members` coordinator and live
 * `destination_email` from `board_members.contact_emails` / `site_settings.contact_emails`.
 */
migrate((app) => {
  const existing = (() => {
    try {
      return app.findCollectionByNameOrId("contact_messages_view");
    } catch (_) {
      return null;
    }
  })();

  if (existing) return;

  const viewCol = new Collection({
    type: "view",
    name: "contact_messages_view",
    listRule: null,
    viewRule: null,
    viewQuery: `
      SELECT
        cm.id AS id,
        cm.created AS created,
        cm.status AS status,
        cm.name AS sender_name,
        cm.email AS sender_email,
        cm.message AS message,
        cm.contact_key AS contact_key,
        cm.recipient_label AS recipient_label,
        COALESCE(bm.name, 'Run Nova Scotia Admin') AS board_member_name,
        COALESCE(bm.role, 'General Inbox') AS board_member_role,
        COALESCE(
          NULLIF(cm.resolved_email, ''),
          CASE
            WHEN bm.id IS NOT NULL AND cm.contact_key != '' THEN json_extract(bm.contact_emails, '$.' || cm.contact_key)
            ELSE NULL
          END,
          NULLIF(bm.email, ''),
          CASE
            WHEN cm.contact_key != '' THEN json_extract(ss.contact_emails, '$.' || cm.contact_key)
            ELSE NULL
          END,
          json_extract(ss.contact_emails, '$.general'),
          ''
        ) AS destination_email
      FROM contact_messages cm
      LEFT JOIN board_members bm ON bm.id = cm.recipient_board_member
      LEFT JOIN site_settings ss ON ss.key = 'default'
    `,
  });

  app.save(viewCol);
}, (app) => {
  try {
    const col = app.findCollectionByNameOrId("contact_messages_view");
    app.delete(col);
  } catch (_) {
    // already deleted
  }
});
