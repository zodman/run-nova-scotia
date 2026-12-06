/// <reference path="../pb_data/types.d.ts" />

migrate((app) => {
  const autodateFields = [
    { name: "created", type: "autodate", onCreate: true, onUpdate: false },
    { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
  ];

  // 1. members — Official member number lookup (public read-only search)
  const members = new Collection({
    type: "base",
    name: "members",
    listRule: 'active = true',
    viewRule: 'active = true',
    createRule: null,
    updateRule: null,
    deleteRule: null,
    fields: [
      { name: "full_name", type: "text", required: true },
      { name: "member_number", type: "text", required: true },
      { name: "season_year", type: "number", onlyInt: true },
      { name: "active", type: "bool" },
      ...autodateFields,
    ],
    indexes: [
      "CREATE INDEX idx_members_name ON members (full_name)",
      "CREATE UNIQUE INDEX idx_members_number ON members (member_number)",
    ],
  });
  app.save(members);

  // 2. event_submissions — Public "Submit Race to Events Calendar" intake
  const eventSubmissions = new Collection({
    type: "base",
    name: "event_submissions",
    listRule: null,
    viewRule: null,
    createRule: "",
    updateRule: null,
    deleteRule: null,
    fields: [
      { name: "race_title", type: "text", required: true },
      { name: "location", type: "text", required: true },
      { name: "event_date", type: "text", required: true },
      { name: "start_time", type: "text", required: true },
      { name: "short_description", type: "text" },
      { name: "website_url", type: "text" },
      { name: "contact_first_name", type: "text", required: true },
      { name: "contact_last_name", type: "text", required: true },
      { name: "contact_email", type: "email", required: true },
      {
        name: "status",
        type: "select",
        maxSelect: 1,
        values: ["pending", "approved", "rejected"],
      },
      ...autodateFields,
    ],
    indexes: [
      "CREATE INDEX idx_event_submissions_status ON event_submissions (status)",
    ],
  });
  app.save(eventSubmissions);

  // 3. series_applications — Public "Road Race / Performance Series Application" intake
  const seriesApplications = new Collection({
    type: "base",
    name: "series_applications",
    listRule: null,
    viewRule: null,
    createRule: "",
    updateRule: null,
    deleteRule: null,
    fields: [
      { name: "race_name", type: "text", required: true },
      { name: "location", type: "text", required: true },
      { name: "start_finish_location", type: "text", required: true },
      { name: "average_participants", type: "text", required: true },
      { name: "participant_cap", type: "text" },
      { name: "event_date", type: "text", required: true },
      { name: "start_time", type: "text", required: true },
      { name: "distances", type: "text", required: true },
      { name: "series_distances", type: "text", required: true },
      {
        name: "course_type",
        type: "select",
        maxSelect: 1,
        values: ["Out & Back", "Single Loop", "Multiple Loops", "Point to Point"],
      },
      { name: "years_held", type: "text", required: true },
      { name: "runner_amenities", type: "text", required: true },
      { name: "associated_events", type: "text", required: true },
      {
        name: "timing_method",
        type: "select",
        maxSelect: 1,
        values: ["Chip Timed", "Manual Timing"],
      },
      { name: "registration_fee", type: "text", required: true },
      { name: "contact_person", type: "text", required: true },
      { name: "street_address", type: "text", required: true },
      { name: "city", type: "text", required: true },
      { name: "province", type: "text", required: true },
      { name: "postal_code", type: "text", required: true },
      { name: "phone", type: "text", required: true },
      { name: "email", type: "email", required: true },
      { name: "website", type: "text", required: true },
      { name: "apply_road_race", type: "bool" },
      { name: "apply_performance", type: "bool" },
      { name: "is_certified", type: "bool" },
      { name: "certification_notes", type: "text" },
      { name: "agreed_to_terms", type: "bool", required: true },
      {
        name: "status",
        type: "select",
        maxSelect: 1,
        values: ["pending", "approved", "rejected"],
      },
      ...autodateFields,
    ],
    indexes: [
      "CREATE INDEX idx_series_applications_status ON series_applications (status)",
    ],
  });
  app.save(seriesApplications);

  // 4. contact_messages — Public Contact Us inquiries
  const contactMessages = new Collection({
    type: "base",
    name: "contact_messages",
    listRule: null,
    viewRule: null,
    createRule: "",
    updateRule: null,
    deleteRule: null,
    fields: [
      { name: "name", type: "text", required: true },
      { name: "email", type: "email", required: true },
      { name: "message", type: "text", required: true },
      {
        name: "status",
        type: "select",
        maxSelect: 1,
        values: ["new", "replied", "archived"],
      },
      ...autodateFields,
    ],
    indexes: [
      "CREATE INDEX idx_contact_messages_status ON contact_messages (status)",
    ],
  });
  app.save(contactMessages);

  // 5. newsletter_subscribers — Footer newsletter sign-ups
  const newsletterSubscribers = new Collection({
    type: "base",
    name: "newsletter_subscribers",
    listRule: null,
    viewRule: null,
    createRule: "",
    updateRule: null,
    deleteRule: null,
    fields: [
      { name: "email", type: "email", required: true },
      { name: "active", type: "bool" },
      ...autodateFields,
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_newsletter_email ON newsletter_subscribers (email)",
    ],
  });
  app.save(newsletterSubscribers);

  // 6. volunteer_opportunities — Volunteer hub open shifts
  const volunteerOpportunities = new Collection({
    type: "base",
    name: "volunteer_opportunities",
    listRule: 'active = true',
    viewRule: 'active = true',
    createRule: null,
    updateRule: null,
    deleteRule: null,
    fields: [
      { name: "title", type: "text", required: true },
      { name: "dates_label", type: "text" },
      { name: "location", type: "text" },
      { name: "description", type: "text" },
      { name: "signup_url", type: "url" },
      { name: "active", type: "bool" },
      { name: "display_order", type: "number", onlyInt: true },
      ...autodateFields,
    ],
    indexes: [
      "CREATE INDEX idx_volunteer_active_order ON volunteer_opportunities (active, display_order)",
    ],
  });
  app.save(volunteerOpportunities);

  // 7. documents — Governance & Race Director downloads stored in public/uploads/
  const documents = new Collection({
    type: "base",
    name: "documents",
    listRule: 'active = true',
    viewRule: 'active = true',
    createRule: null,
    updateRule: null,
    deleteRule: null,
    fields: [
      { name: "title", type: "text", required: true },
      { name: "subtitle", type: "text" },
      { name: "description", type: "text" },
      {
        name: "category",
        type: "select",
        required: true,
        maxSelect: 1,
        values: ["governance", "race_director", "series_agreement"],
      },
      {
        name: "file_format",
        type: "select",
        maxSelect: 1,
        values: ["PDF", "DOCX", "XLSX"],
      },
      {
        name: "file",
        type: "file",
        maxSelect: 1,
        maxSize: 15728640, // 15 MB
        mimeTypes: [
          "application/pdf",
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          "application/msword",
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        ],
      },
      { name: "fallback_url", type: "text" },
      { name: "active", type: "bool" },
      { name: "display_order", type: "number", onlyInt: true },
      ...autodateFields,
    ],
    indexes: [
      "CREATE INDEX idx_documents_category ON documents (category, active, display_order)",
    ],
  });
  app.save(documents);

  // 8. statistics_archive — Current standings + 2001–2025 archive
  const statisticsArchive = new Collection({
    type: "base",
    name: "statistics_archive",
    listRule: "",
    viewRule: "",
    createRule: null,
    updateRule: null,
    deleteRule: null,
    fields: [
      { name: "season_label", type: "text", required: true },
      {
        name: "series",
        type: "select",
        required: true,
        maxSelect: 1,
        values: [
          "Road Race Series",
          "Performance Series",
          "Youth Performance",
          "Participation Series",
          "Other",
        ],
      },
      {
        name: "division",
        type: "select",
        required: true,
        maxSelect: 1,
        values: ["Male", "Female", "Male Youth", "Female Youth", "Combined"],
      },
      { name: "external_url", type: "url", required: true },
      { name: "is_current_season", type: "bool" },
      { name: "display_order", type: "number", onlyInt: true },
      ...autodateFields,
    ],
    indexes: [
      "CREATE INDEX idx_stats_series_order ON statistics_archive (series, is_current_season, display_order)",
    ],
  });
  app.save(statisticsArchive);

  // 9. running_organizations — NS, Canadian, and Worldwide partner links
  const runningOrganizations = new Collection({
    type: "base",
    name: "running_organizations",
    listRule: 'active = true',
    viewRule: 'active = true',
    createRule: null,
    updateRule: null,
    deleteRule: null,
    fields: [
      { name: "name", type: "text", required: true },
      {
        name: "region_group",
        type: "select",
        required: true,
        maxSelect: 1,
        values: ["Nova Scotia", "Canada", "Worldwide"],
      },
      { name: "website", type: "url", required: true },
      { name: "description", type: "text" },
      { name: "active", type: "bool" },
      { name: "display_order", type: "number", onlyInt: true },
      ...autodateFields,
    ],
    indexes: [
      "CREATE INDEX idx_running_orgs_group ON running_organizations (region_group, active, display_order)",
    ],
  });
  app.save(runningOrganizations);
}, (app) => {
  const names = [
    "running_organizations",
    "statistics_archive",
    "documents",
    "volunteer_opportunities",
    "newsletter_subscribers",
    "contact_messages",
    "series_applications",
    "event_submissions",
    "members",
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
