/// <reference path="../pb_data/types.d.ts" />

migrate((app) => {
  const autodateFields = [
    { name: "created", type: "autodate", onCreate: true, onUpdate: false },
    { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
  ];

  const eventsCol = app.findCollectionByNameOrId("events");

  // 1. site_settings (public read, admin write)
  const siteSettings = new Collection({
    type: "base",
    name: "site_settings",
    listRule: "",
    viewRule: "",
    createRule: null,
    updateRule: null,
    deleteRule: null,
    fields: [
      { name: "key", type: "text", required: true },
      { name: "active_season_label", type: "text" },
      { name: "registration_fees_notice", type: "text" },
      { name: "raceroster_membership_url", type: "url" },
      { name: "registrar_name", type: "text" },
      { name: "registrar_email", type: "email" },
      { name: "ticker_items", type: "json" },
      { name: "stats_items", type: "json" },
      {
        name: "featured_event",
        type: "relation",
        collectionId: eventsCol.id,
        maxSelect: 1,
        cascadeDelete: false,
      },
      ...autodateFields,
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_site_settings_key ON site_settings (key)",
    ],
  });
  app.save(siteSettings);

  // 2. sync_logs (admin-only operational audit trail)
  const syncLogs = new Collection({
    type: "base",
    name: "sync_logs",
    listRule: null,
    viewRule: null,
    createRule: null,
    updateRule: null,
    deleteRule: null,
    fields: [
      { name: "ran_at", type: "date", required: true },
      { name: "source", type: "text", required: true },
      { name: "fetched_count", type: "number", onlyInt: true },
      { name: "created_count", type: "number", onlyInt: true },
      { name: "updated_count", type: "number", onlyInt: true },
      {
        name: "status",
        type: "select",
        required: true,
        maxSelect: 1,
        values: ["ok", "error"],
      },
      { name: "details", type: "json" },
      ...autodateFields,
    ],
    indexes: [
      "CREATE INDEX idx_sync_logs_ran_at ON sync_logs (ran_at)",
    ],
  });
  app.save(syncLogs);
}, (app) => {
  for (const name of ["sync_logs", "site_settings"]) {
    try {
      const col = app.findCollectionByNameOrId(name);
      app.delete(col);
    } catch (_) {
      // already deleted
    }
  }
});
