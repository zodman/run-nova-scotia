/// <reference path="../pb_data/types.d.ts" />

migrate((app) => {
  const col = app.findCollectionByNameOrId("volunteer_opportunities");
  const eventsCol = app.findCollectionByNameOrId("events");

  const addIfMissing = (field) => {
    if (!col.fields.getByName(field.name)) {
      col.fields.add(new Field(field));
    }
  };

  addIfMissing({ name: "event_date", type: "date" });
  addIfMissing({ name: "shift_time", type: "text" });
  addIfMissing({ name: "spots_needed", type: "number", onlyInt: true });
  addIfMissing({ name: "roles_summary", type: "text" });
  addIfMissing({
    name: "status",
    type: "select",
    maxSelect: 1,
    values: ["open", "filled", "completed"],
  });
  addIfMissing({
    name: "related_event",
    type: "relation",
    collectionId: eventsCol.id,
    maxSelect: 1,
    cascadeDelete: false,
  });

  app.save(col);

  // Default status to "open" on existing records
  const records = app.findAllRecords(col);
  for (const r of records) {
    if (!r.getString("status")) {
      r.set("status", "open");
      app.save(r);
    }
  }
}, (app) => {
  const col = app.findCollectionByNameOrId("volunteer_opportunities");
  for (const name of ["event_date", "shift_time", "spots_needed", "roles_summary", "status", "related_event"]) {
    const f = col.fields.getByName(name);
    if (f) col.fields.removeById(f.id);
  }
  app.save(col);
});
