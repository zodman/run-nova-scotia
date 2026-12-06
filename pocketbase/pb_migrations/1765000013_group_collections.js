/// <reference path="../pb_data/types.d.ts" />

/**
 * Migration 1765000013: Group & Consolidate PocketBase Collections (20 -> 14)
 *
 * Groups collections alphabetically in the PocketBase Admin sidebar and merges
 * small/related tables without losing existing records or uploaded media:
 *
 *   Community:
 *     - community_board      (renamed from board_members)
 *     - community_clubs      (renamed from run_clubs)
 *     - community_directory  (merged life_members + running_organizations)
 *     - community_sponsors   (renamed from sponsors)
 *   Events:
 *     - events               (unchanged)
 *     - events_standings     (renamed from statistics_archive)
 *   Inbox:
 *     - inbox_contact_view   (read-only SQLite VIEW over contact submissions)
 *     - inbox_submissions    (merged all 5 public intake collections)
 *   Members:
 *     - members              (unchanged)
 *     - membership_plans     (unchanged; membership_benefits folded into site_settings)
 *   Resources:
 *     - resources_documents  (renamed from documents)
 *     - resources_volunteers (renamed from volunteer_opportunities)
 *   System:
 *     - site_settings        (+ membership_benefits JSON)
 *     - sys_sync_logs        (renamed from sync_logs)
 */
migrate((app) => {
  const autodateFields = [
    { name: "created", type: "autodate", onCreate: true, onUpdate: false },
    { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
  ];

  const findOptional = (name) => {
    try {
      return app.findCollectionByNameOrId(name);
    } catch (_) {
      return null;
    }
  };

  // 1. Drop legacy contact_messages_view before renaming/dropping underlying tables
  const oldContactView = findOptional("contact_messages_view");
  if (oldContactView) {
    app.delete(oldContactView);
  }

  // 2. Rename existing collections in-place (preserves collection IDs, relations & public/uploads/)
  const renames = [
    ["board_members", "community_board"],
    ["run_clubs", "community_clubs"],
    ["sponsors", "community_sponsors"],
    ["statistics_archive", "events_standings"],
    ["documents", "resources_documents"],
    ["volunteer_opportunities", "resources_volunteers"],
    ["sync_logs", "sys_sync_logs"],
  ];
  for (const [oldName, newName] of renames) {
    const col = findOptional(oldName);
    if (col && !findOptional(newName)) {
      col.name = newName;
      app.save(col);
    }
  }

  // 3. Create community_directory (merges life_members + running_organizations)
  let directoryCol = findOptional("community_directory");
  if (!directoryCol) {
    directoryCol = new Collection({
      type: "base",
      name: "community_directory",
      listRule: "active = true",
      viewRule: "active = true",
      createRule: null,
      updateRule: null,
      deleteRule: null,
      fields: [
        {
          name: "entry_type",
          type: "select",
          required: true,
          maxSelect: 1,
          values: ["life_member", "running_organization"],
        },
        { name: "name", type: "text", required: true },
        {
          name: "region_group",
          type: "select",
          maxSelect: 1,
          values: ["Nova Scotia", "Canada", "Worldwide"],
        },
        { name: "website", type: "url" },
        { name: "description", type: "text" },
        { name: "inducted_year", type: "number", onlyInt: true },
        { name: "active", type: "bool" },
        { name: "display_order", type: "number", onlyInt: true },
        ...autodateFields,
      ],
      indexes: [
        "CREATE INDEX idx_community_directory_type ON community_directory (entry_type, active, display_order)",
      ],
    });
    app.save(directoryCol);
  }

  const oldLifeCol = findOptional("life_members");
  if (oldLifeCol) {
    const rows = app.findAllRecords(oldLifeCol);
    for (const r of rows) {
      const rec = new Record(directoryCol);
      rec.set("entry_type", "life_member");
      rec.set("name", r.getString("name"));
      rec.set("description", r.getString("bio"));
      rec.set("inducted_year", r.getInt("inducted_year"));
      rec.set("display_order", r.getInt("display_order") || r.getInt("sort_order") || 0);
      rec.set("active", true);
      app.save(rec);
    }
    app.delete(oldLifeCol);
  }

  const oldOrgsCol = findOptional("running_organizations");
  if (oldOrgsCol) {
    const rows = app.findAllRecords(oldOrgsCol);
    for (const r of rows) {
      const rec = new Record(directoryCol);
      rec.set("entry_type", "running_organization");
      rec.set("name", r.getString("name"));
      rec.set("region_group", r.getString("region_group") || "Canada");
      rec.set("website", r.getString("website"));
      rec.set("description", r.getString("description"));
      rec.set("display_order", r.getInt("display_order") || 0);
      rec.set("active", r.getBool("active"));
      app.save(rec);
    }
    app.delete(oldOrgsCol);
  }

  // 4. Fold membership_benefits into site_settings.membership_benefits JSON
  const settingsCol = app.findCollectionByNameOrId("site_settings");
  if (!settingsCol.fields.getByName("membership_benefits")) {
    settingsCol.fields.add(new Field({ name: "membership_benefits", type: "json" }));
    app.save(settingsCol);
  }

  const oldBenefitsCol = findOptional("membership_benefits");
  if (oldBenefitsCol) {
    const benefitRows = app.findAllRecords(oldBenefitsCol);
    benefitRows.sort((a, b) => (a.getInt("display_order") || 0) - (b.getInt("display_order") || 0));
    const benefitsJson = benefitRows.map((r) => ({
      title: r.getString("title"),
      desc: r.getString("description"),
      icon: r.getString("icon_name") || "Award",
    }));
    try {
      const defSettings = app.findFirstRecordByData("site_settings", "key", "default");
      if (defSettings && benefitsJson.length > 0) {
        defSettings.set("membership_benefits", benefitsJson);
        app.save(defSettings);
      }
    } catch (_) {
      // site_settings default not seeded yet
    }
    app.delete(oldBenefitsCol);
  }

  // 5. Create unified inbox_submissions (merges all 5 public intake collections)
  const boardCol = app.findCollectionByNameOrId("community_board");
  const volCol = app.findCollectionByNameOrId("resources_volunteers");

  let inboxCol = findOptional("inbox_submissions");
  if (!inboxCol) {
    inboxCol = new Collection({
      type: "base",
      name: "inbox_submissions",
      listRule: null,
      viewRule: null,
      createRule: "",
      updateRule: null,
      deleteRule: null,
      fields: [
        {
          name: "type",
          type: "select",
          required: true,
          maxSelect: 1,
          values: [
            "contact",
            "volunteer_signup",
            "event_submission",
            "series_application",
            "newsletter",
          ],
        },
        {
          name: "status",
          type: "select",
          maxSelect: 1,
          values: [
            "new",
            "pending",
            "confirmed",
            "replied",
            "approved",
            "completed",
            "archived",
            "rejected",
            "cancelled",
          ],
        },
        { name: "name", type: "text" },
        { name: "email", type: "email", required: true },
        { name: "summary", type: "text" },
        { name: "message", type: "text" },
        {
          name: "board_member",
          type: "relation",
          collectionId: boardCol.id,
          maxSelect: 1,
          cascadeDelete: false,
        },
        {
          name: "opportunity",
          type: "relation",
          collectionId: volCol.id,
          maxSelect: 1,
          cascadeDelete: false,
        },
        { name: "contact_key", type: "text" },
        { name: "recipient_label", type: "text" },
        { name: "resolved_email", type: "email" },
        { name: "details", type: "json" },
        ...autodateFields,
      ],
      indexes: [
        "CREATE INDEX idx_inbox_submissions_type_status ON inbox_submissions (type, status)",
      ],
    });
    app.save(inboxCol);
  }

  // Copy existing records from legacy intake collections before deleting them
  const oldContactCol = findOptional("contact_messages");
  if (oldContactCol) {
    for (const r of app.findAllRecords(oldContactCol)) {
      const rec = new Record(inboxCol);
      rec.set("type", "contact");
      rec.set("status", r.getString("status") || "new");
      rec.set("name", r.getString("name"));
      rec.set("email", r.getString("email"));
      rec.set("summary", r.getString("recipient_label") || "General Inquiry");
      rec.set("message", r.getString("message"));
      rec.set("board_member", r.getString("recipient_board_member"));
      rec.set("contact_key", r.getString("contact_key") || "general");
      rec.set("recipient_label", r.getString("recipient_label"));
      rec.set("resolved_email", r.getString("resolved_email"));
      rec.set("details", {});
      app.save(rec);
    }
    app.delete(oldContactCol);
  }

  const oldVolSignupsCol = findOptional("volunteer_signups");
  if (oldVolSignupsCol) {
    for (const r of app.findAllRecords(oldVolSignupsCol)) {
      const rec = new Record(inboxCol);
      rec.set("type", "volunteer_signup");
      rec.set("status", r.getString("status") || "new");
      rec.set("name", r.getString("full_name"));
      rec.set("email", r.getString("email"));
      rec.set("summary", r.getString("preferred_role") || "Volunteer Shift");
      rec.set("message", r.getString("notes"));
      rec.set("board_member", r.getString("coordinator"));
      rec.set("opportunity", r.getString("opportunity"));
      rec.set("contact_key", r.getString("contact_key") || "volunteer_management");
      rec.set("resolved_email", r.getString("resolved_email"));
      rec.set("details", {
        phone: r.getString("phone"),
        member_number: r.getString("member_number"),
        preferred_role: r.getString("preferred_role"),
        shirt_size: r.getString("shirt_size"),
        event_titles: r.getString("event_titles"),
      });
      app.save(rec);
    }
    app.delete(oldVolSignupsCol);
  }

  const oldEventSubCol = findOptional("event_submissions");
  if (oldEventSubCol) {
    for (const r of app.findAllRecords(oldEventSubCol)) {
      const rec = new Record(inboxCol);
      rec.set("type", "event_submission");
      rec.set("status", r.getString("status") || "pending");
      rec.set("name", `${r.getString("contact_first_name")} ${r.getString("contact_last_name")}`.trim());
      rec.set("email", r.getString("contact_email"));
      rec.set("summary", r.getString("race_title"));
      rec.set("message", r.getString("short_description"));
      rec.set("contact_key", "general");
      rec.set("details", {
        race_title: r.getString("race_title"),
        location: r.getString("location"),
        event_date: r.getString("event_date"),
        start_time: r.getString("start_time"),
        website_url: r.getString("website_url"),
      });
      app.save(rec);
    }
    app.delete(oldEventSubCol);
  }

  const oldSeriesAppCol = findOptional("series_applications");
  if (oldSeriesAppCol) {
    for (const r of app.findAllRecords(oldSeriesAppCol)) {
      const rec = new Record(inboxCol);
      rec.set("type", "series_application");
      rec.set("status", r.getString("status") || "pending");
      rec.set("name", r.getString("contact_person"));
      rec.set("email", r.getString("email"));
      rec.set("summary", r.getString("race_name"));
      rec.set("message", r.getString("runner_amenities"));
      rec.set("contact_key", "road_race_series");
      rec.set("details", {
        race_name: r.getString("race_name"),
        location: r.getString("location"),
        event_date: r.getString("event_date"),
        distances: r.getString("distances"),
        website: r.getString("website"),
      });
      app.save(rec);
    }
    app.delete(oldSeriesAppCol);
  }

  const oldNewsCol = findOptional("newsletter_subscribers");
  if (oldNewsCol) {
    for (const r of app.findAllRecords(oldNewsCol)) {
      const rec = new Record(inboxCol);
      rec.set("type", "newsletter");
      rec.set("status", r.getBool("active") ? "confirmed" : "archived");
      rec.set("email", r.getString("email"));
      rec.set("summary", "Newsletter Subscription");
      rec.set("details", { active: r.getBool("active") });
      app.save(rec);
    }
    app.delete(oldNewsCol);
  }

  // 6. Create admin-only read-only view `inbox_contact_view` over `inbox_submissions` (type = 'contact')
  if (!findOptional("inbox_contact_view")) {
    const viewCol = new Collection({
      type: "view",
      name: "inbox_contact_view",
      listRule: null,
      viewRule: null,
      viewQuery: `
        SELECT
          s.id AS id,
          s.created AS created,
          s.status AS status,
          s.name AS sender_name,
          s.email AS sender_email,
          s.message AS message,
          s.contact_key AS contact_key,
          s.recipient_label AS recipient_label,
          COALESCE(bm.name, 'Run Nova Scotia Admin') AS board_member_name,
          COALESCE(bm.role, 'General Inbox') AS board_member_role,
          COALESCE(
            NULLIF(s.resolved_email, ''),
            CASE
              WHEN bm.id IS NOT NULL AND s.contact_key != '' THEN json_extract(bm.contact_emails, '$.' || s.contact_key)
              ELSE NULL
            END,
            NULLIF(bm.email, ''),
            CASE
              WHEN s.contact_key != '' THEN json_extract(ss.contact_emails, '$.' || s.contact_key)
              ELSE NULL
            END,
            json_extract(ss.contact_emails, '$.general'),
            ''
          ) AS destination_email
        FROM inbox_submissions s
        LEFT JOIN community_board bm ON bm.id = s.board_member
        LEFT JOIN site_settings ss ON ss.key = 'default'
        WHERE s.type = 'contact'
      `,
    });
    app.save(viewCol);
  }
}, (app) => {
  // Forward-only schema consolidation; restore from pb_data backup if reverting.
});
