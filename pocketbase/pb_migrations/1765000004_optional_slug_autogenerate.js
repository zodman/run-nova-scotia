/// <reference path="../pb_data/types.d.ts" />

// Makes `slug` optional in the PocketBase Admin UI form so editors can leave it
// blank and let pocketbase/pb_hooks/auto_slug.pb.js auto-generate a unique slug
// from `name` (or `title` for membership_benefits). UNIQUE indexes remain active.
migrate((app) => {
  const collections = [
    "events",
    "run_clubs",
    "sponsors",
    "board_members",
    "life_members",
    "membership_plans",
    "membership_benefits",
  ];

  for (const name of collections) {
    const col = app.findCollectionByNameOrId(name);
    const slugField = col.fields.getByName("slug");
    if (slugField) {
      slugField.required = false;
      app.save(col);
    }
  }
}, (app) => {
  const collections = [
    "events",
    "run_clubs",
    "sponsors",
    "board_members",
    "life_members",
    "membership_plans",
    "membership_benefits",
  ];

  for (const name of collections) {
    const col = app.findCollectionByNameOrId(name);
    const slugField = col.fields.getByName("slug");
    if (slugField) {
      slugField.required = true;
      app.save(col);
    }
  }
});
