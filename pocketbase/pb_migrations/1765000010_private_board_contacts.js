/// <reference path="../pb_data/types.d.ts" />

/**
 * Migration 1765000010: Private Board Contact Routing & Single-Shift Volunteer Linkage
 *
 * - Hides all real email fields from public REST responses (`hidden: true`) on
 *   `board_members` and `site_settings` so scrapers/spammers cannot harvest them.
 * - Adds hidden JSON `contact_emails` (e.g. `{"volunteer_management": "foo@bar.com"}`)
 *   and public `contact_keys` (topic keys only, no addresses) to `board_members`.
 * - Links `volunteer_opportunities` directly to its `board_members` coordinator
 *   plus `contact_key` (`"volunteer_management"`).
 * - Updates `contact_messages` and `volunteer_signups` to store the linked board
 *   member, `contact_key`, and server-resolved hidden `resolved_email`.
 */
migrate((app) => {
  const boardCol = app.findCollectionByNameOrId("board_members");
  const settingsCol = app.findCollectionByNameOrId("site_settings");
  const volOppCol = app.findCollectionByNameOrId("volunteer_opportunities");
  const contactCol = app.findCollectionByNameOrId("contact_messages");
  const volSignupCol = app.findCollectionByNameOrId("volunteer_signups");
  const clubsCol = app.findCollectionByNameOrId("run_clubs");

  const addIfMissing = (col, field) => {
    if (!col.fields.getByName(field.name)) {
      col.fields.add(new Field(field));
    }
  };

  // 0. run_clubs: allow "contact" link type so clubs never need exposed personal emails
  const linkTypeField = clubsCol.fields.getByName("contact_link_type");
  if (linkTypeField && Array.isArray(linkTypeField.values) && !linkTypeField.values.includes("contact")) {
    linkTypeField.values = [...linkTypeField.values, "contact"];
    app.save(clubsCol);
  }

  // 1. board_members: hide `email`, add hidden `contact_emails` JSON + public `contact_keys` JSON
  const boardEmailField = boardCol.fields.getByName("email");
  if (boardEmailField) {
    boardEmailField.hidden = true;
  }
  addIfMissing(boardCol, {
    name: "contact_emails",
    type: "json",
    hidden: true,
  });
  addIfMissing(boardCol, {
    name: "contact_keys",
    type: "json",
  });
  app.save(boardCol);

  // 2. site_settings: hide `registrar_email`, add hidden `contact_emails` JSON
  const regEmailField = settingsCol.fields.getByName("registrar_email");
  if (regEmailField) {
    regEmailField.hidden = true;
  }
  addIfMissing(settingsCol, {
    name: "contact_emails",
    type: "json",
    hidden: true,
  });
  app.save(settingsCol);

  // 3. volunteer_opportunities: link to board_members coordinator + contact_key
  addIfMissing(volOppCol, {
    name: "coordinator",
    type: "relation",
    collectionId: boardCol.id,
    maxSelect: 1,
    cascadeDelete: false,
  });
  addIfMissing(volOppCol, {
    name: "contact_key",
    type: "text",
  });
  app.save(volOppCol);

  // 4. contact_messages: recipient_board_member, contact_key, recipient_label, hidden resolved_email
  addIfMissing(contactCol, {
    name: "recipient_board_member",
    type: "relation",
    collectionId: boardCol.id,
    maxSelect: 1,
    cascadeDelete: false,
  });
  addIfMissing(contactCol, {
    name: "contact_key",
    type: "text",
  });
  addIfMissing(contactCol, {
    name: "recipient_label",
    type: "text",
  });
  addIfMissing(contactCol, {
    name: "resolved_email",
    type: "email",
    hidden: true,
  });
  app.save(contactCol);

  // 5. volunteer_signups: single-shift relation (maxSelect = 1) + linked coordinator + hidden resolved_email
  const oppRelField = volSignupCol.fields.getByName("opportunity");
  if (oppRelField) {
    oppRelField.maxSelect = 1;
  }
  addIfMissing(volSignupCol, {
    name: "coordinator",
    type: "relation",
    collectionId: boardCol.id,
    maxSelect: 1,
    cascadeDelete: false,
  });
  addIfMissing(volSignupCol, {
    name: "contact_key",
    type: "text",
  });
  addIfMissing(volSignupCol, {
    name: "resolved_email",
    type: "email",
    hidden: true,
  });
  app.save(volSignupCol);
}, (app) => {
  const boardCol = app.findCollectionByNameOrId("board_members");
  const boardEmailField = boardCol.fields.getByName("email");
  if (boardEmailField) boardEmailField.hidden = false;
  for (const name of ["contact_emails", "contact_keys"]) {
    const f = boardCol.fields.getByName(name);
    if (f) boardCol.fields.removeById(f.id);
  }
  app.save(boardCol);

  const settingsCol = app.findCollectionByNameOrId("site_settings");
  const regEmailField = settingsCol.fields.getByName("registrar_email");
  if (regEmailField) regEmailField.hidden = false;
  const scf = settingsCol.fields.getByName("contact_emails");
  if (scf) settingsCol.fields.removeById(scf.id);
  app.save(settingsCol);

  const volOppCol = app.findCollectionByNameOrId("volunteer_opportunities");
  for (const name of ["coordinator", "contact_key"]) {
    const f = volOppCol.fields.getByName(name);
    if (f) volOppCol.fields.removeById(f.id);
  }
  app.save(volOppCol);

  const contactCol = app.findCollectionByNameOrId("contact_messages");
  for (const name of ["recipient_board_member", "contact_key", "recipient_label", "resolved_email"]) {
    const f = contactCol.fields.getByName(name);
    if (f) contactCol.fields.removeById(f.id);
  }
  app.save(contactCol);

  const volSignupCol = app.findCollectionByNameOrId("volunteer_signups");
  const oppRelField = volSignupCol.fields.getByName("opportunity");
  if (oppRelField) oppRelField.maxSelect = 5;
  for (const name of ["coordinator", "contact_key", "resolved_email"]) {
    const f = volSignupCol.fields.getByName(name);
    if (f) volSignupCol.fields.removeById(f.id);
  }
  app.save(volSignupCol);
});
