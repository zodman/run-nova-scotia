/// <reference path="../pb_data/types.d.ts" />

migrate((app) => {
  const autodateFields = [
    { name: "created", type: "autodate", onCreate: true, onUpdate: false },
    { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
  ];

  // 1. events
  const events = new Collection({
    type: "base",
    name: "events",
    listRule: 'status = "published"',
    viewRule: 'status = "published"',
    createRule: null,
    updateRule: null,
    deleteRule: null,
    fields: [
      { name: "slug", type: "text", required: true },
      { name: "name", type: "text", required: true },
      { name: "year", type: "number", required: true, onlyInt: true },
      { name: "iso_date", type: "text", required: true, pattern: "^\\d{4}-\\d{2}-\\d{2}$" },
      { name: "display_date", type: "text" },
      { name: "location", type: "text", required: true },
      {
        name: "region",
        type: "select",
        maxSelect: 1,
        values: [
          "Halifax Metro",
          "South Shore",
          "Annapolis Valley",
          "Northern NS",
          "Cape Breton",
          "Province-wide",
        ],
      },
      { name: "distances", type: "json" },
      {
        name: "category",
        type: "select",
        required: true,
        maxSelect: 1,
        values: ["PERFORMANCE", "NORMAL", "EXTRA"],
      },
      {
        name: "source",
        type: "select",
        maxSelect: 1,
        values: ["Run Nova Scotia", "Atlantic Chip", "Route 541", "Race Roster", "Manual"],
      },
      { name: "type", type: "text" },
      { name: "organizer", type: "text" },
      { name: "description", type: "text" },
      { name: "course_type", type: "text" },
      { name: "price", type: "text" },
      { name: "registration_url", type: "url" },
      { name: "website_url", type: "url" },
      { name: "results_url", type: "url" },
      { name: "maps_url", type: "url" },
      { name: "badge", type: "text" },
      { name: "elevation", type: "text" },
      { name: "drive_time_from_halifax", type: "text" },
      {
        name: "image",
        type: "file",
        maxSelect: 1,
        maxSize: 5242880,
        mimeTypes: ["image/jpeg", "image/png", "image/webp", "image/svg+xml"],
        thumbs: ["400x260", "800x520"],
      },
      { name: "image_url", type: "url" },
      { name: "external_uid", type: "text" },
      { name: "is_featured", type: "bool" },
      {
        name: "status",
        type: "select",
        required: true,
        maxSelect: 1,
        values: ["published", "draft", "cancelled"],
      },
      ...autodateFields,
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_events_slug ON events (slug)",
      "CREATE INDEX idx_events_iso_date ON events (iso_date)",
      "CREATE INDEX idx_events_year_cat_status ON events (year, category, status)",
    ],
  });
  app.save(events);

  // 2. run_clubs
  const runClubs = new Collection({
    type: "base",
    name: "run_clubs",
    listRule: "active = true",
    viewRule: "active = true",
    createRule: null,
    updateRule: null,
    deleteRule: null,
    fields: [
      { name: "slug", type: "text", required: true },
      { name: "name", type: "text", required: true },
      { name: "city", type: "text", required: true },
      {
        name: "region",
        type: "select",
        required: true,
        maxSelect: 1,
        values: [
          "Halifax Metro",
          "South Shore",
          "Annapolis Valley",
          "Northern NS",
          "Cape Breton",
          "Province-wide",
        ],
      },
      { name: "location", type: "text" },
      { name: "meets", type: "text" },
      { name: "focus", type: "text" },
      { name: "contact", type: "text" },
      { name: "website", type: "text" },
      {
        name: "link_type",
        type: "select",
        maxSelect: 1,
        values: ["website", "instagram", "facebook", "whatsapp", "email", "phone"],
      },
      { name: "tags", type: "json" },
      {
        name: "logo",
        type: "file",
        maxSelect: 1,
        maxSize: 5242880,
        mimeTypes: ["image/jpeg", "image/png", "image/webp", "image/svg+xml"],
        thumbs: ["200x200"],
      },
      { name: "sort_order", type: "number", onlyInt: true },
      { name: "active", type: "bool" },
      ...autodateFields,
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_run_clubs_slug ON run_clubs (slug)",
      "CREATE INDEX idx_run_clubs_region_sort ON run_clubs (region, sort_order)",
    ],
  });
  app.save(runClubs);

  // 3. sponsors
  const sponsors = new Collection({
    type: "base",
    name: "sponsors",
    listRule: "active = true",
    viewRule: "active = true",
    createRule: null,
    updateRule: null,
    deleteRule: null,
    fields: [
      { name: "slug", type: "text", required: true },
      { name: "name", type: "text", required: true },
      { name: "tier", type: "text" },
      { name: "category", type: "text" },
      { name: "location", type: "text" },
      {
        name: "logo",
        type: "file",
        maxSelect: 1,
        maxSize: 5242880,
        mimeTypes: ["image/jpeg", "image/png", "image/webp", "image/svg+xml"],
        thumbs: ["300x180"],
      },
      { name: "remote_logo", type: "url" },
      { name: "website", type: "url" },
      { name: "description", type: "text" },
      { name: "sort_order", type: "number", onlyInt: true },
      { name: "active", type: "bool" },
      ...autodateFields,
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_sponsors_slug ON sponsors (slug)",
      "CREATE INDEX idx_sponsors_sort ON sponsors (sort_order)",
    ],
  });
  app.save(sponsors);

  // 4. board_members
  const boardMembers = new Collection({
    type: "base",
    name: "board_members",
    listRule: "active = true",
    viewRule: "active = true",
    createRule: null,
    updateRule: null,
    deleteRule: null,
    fields: [
      { name: "slug", type: "text", required: true },
      { name: "name", type: "text", required: true },
      { name: "role", type: "text", required: true },
      { name: "bio", type: "text" },
      {
        name: "photo",
        type: "file",
        maxSelect: 1,
        maxSize: 5242880,
        mimeTypes: ["image/jpeg", "image/png", "image/webp"],
        thumbs: ["400x400"],
      },
      { name: "photo_url", type: "url" },
      { name: "email", type: "email" },
      { name: "sort_order", type: "number", onlyInt: true },
      { name: "active", type: "bool" },
      ...autodateFields,
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_board_members_slug ON board_members (slug)",
    ],
  });
  app.save(boardMembers);

  // 5. life_members
  const lifeMembers = new Collection({
    type: "base",
    name: "life_members",
    listRule: "",
    viewRule: "",
    createRule: null,
    updateRule: null,
    deleteRule: null,
    fields: [
      { name: "slug", type: "text", required: true },
      { name: "name", type: "text", required: true },
      { name: "inducted_year", type: "number", onlyInt: true },
      { name: "bio", type: "text" },
      { name: "sort_order", type: "number", onlyInt: true },
      ...autodateFields,
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_life_members_slug ON life_members (slug)",
    ],
  });
  app.save(lifeMembers);

  // 6. membership_plans
  const membershipPlans = new Collection({
    type: "base",
    name: "membership_plans",
    listRule: "active = true",
    viewRule: "active = true",
    createRule: null,
    updateRule: null,
    deleteRule: null,
    fields: [
      { name: "slug", type: "text", required: true },
      { name: "name", type: "text", required: true },
      { name: "price_display", type: "text", required: true },
      { name: "amount", type: "number", required: true },
      { name: "currency", type: "text", required: true },
      { name: "period", type: "text" },
      { name: "badge", type: "text" },
      { name: "is_popular", type: "bool" },
      { name: "description", type: "text" },
      { name: "features", type: "json" },
      { name: "cta_text", type: "text" },
      { name: "raceroster_url", type: "url" },
      { name: "sort_order", type: "number", onlyInt: true },
      { name: "active", type: "bool" },
      ...autodateFields,
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_membership_plans_slug ON membership_plans (slug)",
    ],
  });
  app.save(membershipPlans);

  // 7. membership_benefits
  const membershipBenefits = new Collection({
    type: "base",
    name: "membership_benefits",
    listRule: "",
    viewRule: "",
    createRule: null,
    updateRule: null,
    deleteRule: null,
    fields: [
      { name: "slug", type: "text", required: true },
      { name: "title", type: "text", required: true },
      { name: "desc", type: "text", required: true },
      { name: "icon", type: "text" },
      { name: "sort_order", type: "number", onlyInt: true },
      ...autodateFields,
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_membership_benefits_slug ON membership_benefits (slug)",
    ],
  });
  app.save(membershipBenefits);
}, (app) => {
  const names = [
    "membership_benefits",
    "membership_plans",
    "life_members",
    "board_members",
    "sponsors",
    "run_clubs",
    "events",
  ];
  for (const name of names) {
    try {
      const col = app.findCollectionByNameOrId(name);
      app.delete(col);
    } catch (_) {
      // already deleted
    }
  }
});
