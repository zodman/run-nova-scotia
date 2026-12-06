/// <reference path="../pb_data/types.d.ts" />

// Removes unnecessary `slug` fields (and their unique indexes) from collections
// that do not need URL slugs (`run_clubs`, `sponsors`, `board_members`,
// `life_members`, `membership_plans`, `membership_benefits`).
// Keeps `slug` ONLY on `events` (auto-generated from `name` + `event_date` year).
migrate((app) => {
  const collections = [
    "run_clubs",
    "sponsors",
    "board_members",
    "life_members",
    "membership_plans",
    "membership_benefits",
  ];

  for (const name of collections) {
    const col = app.findCollectionByNameOrId(name);
    col.indexes = col.indexes.filter((idx) => idx.indexOf("slug") === -1);
    col.fields.removeByName("slug");
    app.save(col);
  }
}, () => {
  // Forward-only schema cleanup on cmsless branch
});
