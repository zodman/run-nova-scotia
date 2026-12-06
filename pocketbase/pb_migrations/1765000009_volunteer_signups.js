/// <reference path="../pb_data/types.d.ts" />

migrate((app) => {
  const autodateFields = [
    { name: "created", type: "autodate", onCreate: true, onUpdate: false },
    { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
  ];

  const volCol = app.findCollectionByNameOrId("volunteer_opportunities");

  const volunteerSignups = new Collection({
    type: "base",
    name: "volunteer_signups",
    listRule: null,
    viewRule: null,
    createRule: "",
    updateRule: null,
    deleteRule: null,
    fields: [
      { name: "full_name", type: "text", required: true },
      { name: "email", type: "email", required: true },
      { name: "phone", type: "text" },
      { name: "member_number", type: "text" },
      { name: "event_titles", type: "json", required: true },
      {
        name: "opportunity",
        type: "relation",
        collectionId: volCol.id,
        maxSelect: 5,
        cascadeDelete: false,
      },
      {
        name: "preferred_role",
        type: "select",
        maxSelect: 1,
        values: [
          "Anywhere Needed",
          "Registration & Member Booth",
          "Course Marshal",
          "Water Station",
          "Finish Line & Hospitality",
        ],
      },
      {
        name: "shirt_size",
        type: "select",
        maxSelect: 1,
        values: [
          "Already Have RNS Shirt",
          "Unisex S",
          "Unisex M",
          "Unisex L",
          "Unisex XL",
          "Unisex 2XL",
          "Women XS",
          "Women S",
          "Women M",
          "Women L",
          "Women XL",
        ],
      },
      { name: "notes", type: "text" },
      {
        name: "status",
        type: "select",
        maxSelect: 1,
        values: ["new", "confirmed", "completed", "cancelled"],
      },
      ...autodateFields,
    ],
    indexes: [
      "CREATE INDEX idx_volunteer_signups_status ON volunteer_signups (status)",
    ],
  });
  app.save(volunteerSignups);
}, (app) => {
  try {
    const col = app.findCollectionByNameOrId("volunteer_signups");
    app.delete(col);
  } catch (_) {
    // already deleted
  }
});
