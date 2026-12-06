/// <reference path="../pb_data/types.d.ts" />

// Replaces technical field names (like `iso_date`, `display_date`, `external_uid`,
// `course_type`, `link_type`, `sort_order`, `desc`) with clear, descriptive names,
// upgrades `iso_date` to a real calendar Date Picker (`event_date`), makes `year`
// optional (auto-filled from `event_date`), and reorders Admin forms so key fields
// come first.
migrate((app) => {
  const renameFields = (col, map) => {
    for (const [oldName, newName] of Object.entries(map)) {
      const f = col.fields.getByName(oldName);
      if (f) f.name = newName;
    }
  };

  const reorderFields = (col, preferredOrder) => {
    const ordered = [];
    const seen = {};
    // Keep system `id` first
    const idField = col.fields.getByName("id");
    if (idField) {
      ordered.push(idField);
      seen["id"] = true;
    }
    for (const fname of preferredOrder) {
      const f = col.fields.getByName(fname);
      if (f && !seen[f.name]) {
        ordered.push(f);
        seen[f.name] = true;
      }
    }
    for (let i = 0; i < col.fields.length; i++) {
      const f = col.fields[i];
      if (!seen[f.name]) {
        ordered.push(f);
        seen[f.name] = true;
      }
    }
    col.fields = ordered;
  };

  // -------------------------------------------------------------------------
  // 1. events: add `event_date` (date picker), copy `iso_date`, rename fields
  // -------------------------------------------------------------------------
  const events = app.findCollectionByNameOrId("events");

  if (!events.fields.getByName("event_date")) {
    events.fields.add(new DateField({ name: "event_date", required: false }));
  }

  const yearField = events.fields.getByName("year");
  if (yearField) yearField.required = false;

  renameFields(events, {
    display_date: "custom_date_label",
    source: "event_source",
    type: "series_type",
    course_type: "course_surface",
    elevation: "elevation_profile",
    price: "registration_price",
    maps_url: "google_maps_url",
    badge: "highlight_badge",
    image: "cover_image",
    image_url: "cover_image_url",
    is_featured: "featured_on_homepage",
    external_uid: "sync_source_id",
  });

  // Drop old iso_date index before removing column
  events.indexes = events.indexes.filter((idx) => idx.indexOf("iso_date") === -1);
  app.save(events);

  // Backfill `event_date` from existing `iso_date` values (noon UTC avoids timezone drift)
  const existingEvents = app.findRecordsByFilter("events", "id != ''", "", 1000, 0);
  for (let i = 0; i < existingEvents.length; i++) {
    const rec = existingEvents[i];
    const rawIso = String(rec.get("iso_date") || "").trim();
    if (rawIso && /^\d{4}-\d{2}-\d{2}/.test(rawIso)) {
      const ymd = rawIso.slice(0, 10);
      rec.set("event_date", ymd + " 12:00:00.000Z");
      if (!rec.get("year")) {
        rec.set("year", parseInt(ymd.slice(0, 4), 10));
      }
      app.save(rec);
    }
  }

  // Finalize `events`: remove legacy `iso_date`, require `event_date`, reorder form fields
  const eventsFinal = app.findCollectionByNameOrId("events");
  eventsFinal.fields.removeByName("iso_date");
  const evDateField = eventsFinal.fields.getByName("event_date");
  if (evDateField) evDateField.required = true;

  eventsFinal.indexes = [
    "CREATE UNIQUE INDEX idx_events_slug ON events (slug)",
    "CREATE INDEX idx_events_event_date ON events (event_date)",
    "CREATE INDEX idx_events_year_cat_status ON events (year, category, status)",
  ];

  reorderFields(eventsFinal, [
    "name",
    "event_date",
    "location",
    "region",
    "category",
    "status",
    "distances",
    "series_type",
    "organizer",
    "description",
    "course_surface",
    "elevation_profile",
    "registration_price",
    "registration_url",
    "website_url",
    "results_url",
    "google_maps_url",
    "highlight_badge",
    "drive_time_from_halifax",
    "cover_image",
    "cover_image_url",
    "featured_on_homepage",
    "event_source",
    "slug",
    "year",
    "custom_date_label",
    "sync_source_id",
  ]);
  app.save(eventsFinal);

  // -------------------------------------------------------------------------
  // 2. run_clubs
  // -------------------------------------------------------------------------
  const clubs = app.findCollectionByNameOrId("run_clubs");
  clubs.indexes = clubs.indexes.filter((idx) => idx.indexOf("sort_order") === -1);
  renameFields(clubs, {
    meets: "meeting_schedule",
    focus: "club_description",
    contact: "contact_label",
    link_type: "contact_link_type",
    sort_order: "display_order",
  });
  clubs.indexes.push("CREATE INDEX idx_run_clubs_region_order ON run_clubs (region, display_order)");
  reorderFields(clubs, [
    "name",
    "city",
    "region",
    "location",
    "meeting_schedule",
    "club_description",
    "contact_label",
    "website",
    "contact_link_type",
    "tags",
    "logo",
    "active",
    "display_order",
    "slug",
  ]);
  app.save(clubs);

  // -------------------------------------------------------------------------
  // 3. sponsors
  // -------------------------------------------------------------------------
  const sponsors = app.findCollectionByNameOrId("sponsors");
  sponsors.indexes = sponsors.indexes.filter((idx) => idx.indexOf("sort_order") === -1);
  renameFields(sponsors, {
    remote_logo: "fallback_logo_url",
    sort_order: "display_order",
  });
  sponsors.indexes.push("CREATE INDEX idx_sponsors_order ON sponsors (display_order)");
  reorderFields(sponsors, [
    "name",
    "tier",
    "category",
    "location",
    "logo",
    "fallback_logo_url",
    "website",
    "description",
    "active",
    "display_order",
    "slug",
  ]);
  app.save(sponsors);

  // -------------------------------------------------------------------------
  // 4. board_members
  // -------------------------------------------------------------------------
  const board = app.findCollectionByNameOrId("board_members");
  renameFields(board, {
    photo_url: "fallback_photo_url",
    sort_order: "display_order",
  });
  reorderFields(board, [
    "name",
    "role",
    "bio",
    "photo",
    "fallback_photo_url",
    "email",
    "active",
    "display_order",
    "slug",
  ]);
  app.save(board);

  // -------------------------------------------------------------------------
  // 5. life_members
  // -------------------------------------------------------------------------
  const life = app.findCollectionByNameOrId("life_members");
  renameFields(life, { sort_order: "display_order" });
  reorderFields(life, ["name", "inducted_year", "bio", "display_order", "slug"]);
  app.save(life);

  // -------------------------------------------------------------------------
  // 6. membership_plans
  // -------------------------------------------------------------------------
  const plans = app.findCollectionByNameOrId("membership_plans");
  renameFields(plans, {
    price_display: "display_price",
    amount: "price_cad",
    is_popular: "highlight_as_popular",
    cta_text: "button_label",
    sort_order: "display_order",
  });
  reorderFields(plans, [
    "name",
    "display_price",
    "price_cad",
    "currency",
    "period",
    "badge",
    "highlight_as_popular",
    "description",
    "features",
    "button_label",
    "raceroster_url",
    "active",
    "display_order",
    "slug",
  ]);
  app.save(plans);

  // -------------------------------------------------------------------------
  // 7. membership_benefits
  // -------------------------------------------------------------------------
  const benefits = app.findCollectionByNameOrId("membership_benefits");
  renameFields(benefits, {
    desc: "description",
    icon: "icon_name",
    sort_order: "display_order",
  });
  reorderFields(benefits, ["title", "description", "icon_name", "display_order", "slug"]);
  app.save(benefits);
}, () => {
  // Forward-only schema polish migration on cmsless branch
});
