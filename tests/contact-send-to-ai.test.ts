import { describe, expect, test } from "bun:test";
import { CONTACT_CONTINUITY_ITEM_CAP, sendToAIKey } from "../src/contact-info";
import { type StoryRow } from "../src/engine";
import { fieldKey } from "../src/field-protection";
import { contactsMacro, formatMacro, sceneMacro, stateMacro } from "../src/phone-macros";
import { PhoneStore, type PhoneIO } from "../src/phone-store";

const row = (index: number, block: string, swipeId = 0, prose = "Story text."): StoryRow => ({
  id: `m${index}`,
  chat_id: "c1",
  index_in_chat: index,
  role: "assistant",
  content: `${prose}\n<phone-state>\n${block}\n</phone-state>`,
  swipe_id: swipeId,
  swipe_dates: [],
});

function fixture() {
  const saved = new Map<string, string>();
  const histories = new Map<string, StoryRow[]>();
  const io: PhoneIO = {
    authorize: async () => true,
    read: async chatId => saved.get(chatId) ?? "",
    write: async (chatId, data) => { saved.set(chatId, data); },
    history: async chatId => structuredClone(histories.get(chatId) ?? []),
    player: async () => "Begonia Finch",
    names: async () => ["Graham Purcell"],
  };
  return { saved, histories, store: new PhoneStore(io) };
}

describe("Per-item Send to AI flag on contact extras and custom details", () => {
  test("unset items keep existing defaults, and Main/Player flagged items are emitted in-scene only", async () => {
    const f = fixture();
    f.histories.set("c1", [
      row(
        0,
        "present: Begonia Finch; Graham Purcell; Mira\n" +
          "c: Mira | age=28 | hometown=Port Ash",
      ),
    ]);

    let doc = await f.store.update("u1", "c1", 0, { trackingEnabled: true });
    doc = await f.store.sync("u1", "c1");
    // Add 4 custom details on NPC Mira (first 3 should default to sent, 4th not sent)
    doc = await f.store.update("u1", "c1", doc.revision, {
      contactInfo: {
        name: "Mira",
        details: [
          { label: "D1", value: "v1" },
          { label: "D2", value: "v2" },
          { label: "D3", value: "v3" },
          { label: "D4", value: "v4" },
        ],
      },
    });
    // Add user extra + custom detail on Player and Main (both default to NOT sent)
    doc = await f.store.update("u1", "c1", doc.revision, {
      edit: { target: "contact", name: "Begonia Finch", value: { age: "24" } },
      contactInfo: { name: "Begonia Finch", details: [{ label: "Scar", value: "left forearm" }] },
    });
    doc = await f.store.update("u1", "c1", doc.revision, {
      edit: { target: "contact", name: "Graham Purcell", value: { hometown: "First Light" } },
      contactInfo: { name: "Graham Purcell", kind: "Main", details: [{ label: "Rank", value: "Major" }] },
    });

    const before = contactsMacro(doc);
    // NPC defaults: extras sent + first 3 custom details sent, 4th omitted
    expect(before).toContain("age=28");
    expect(before).toContain("hometown=Port Ash");
    expect(before).toContain("D1=v1");
    expect(before).toContain("D2=v2");
    expect(before).toContain("D3=v3");
    expect(before).not.toContain("D4=v4");
    // Main & Player defaults: NOT sent
    expect(before).not.toContain("age=24");
    expect(before).not.toContain("Scar=left forearm");
    expect(before).not.toContain("hometown=First Light");
    expect(before).not.toContain("Rank=Major");

    // Explicitly turn Send to AI ON for Player age + Main Rank + NPC D4, and OFF for NPC hometown
    doc = await f.store.update("u1", "c1", doc.revision, {
      contactSendToAI: { name: "Begonia Finch", flags: { "extra:age": true } },
    });
    doc = await f.store.update("u1", "c1", doc.revision, {
      contactSendToAI: { name: "Graham Purcell", flags: { "detail:Rank": true } },
    });
    doc = await f.store.update("u1", "c1", doc.revision, {
      contactSendToAI: { name: "Mira", flags: { "extra:hometown": false, "detail:D4": true } },
    });

    for (const out of [sceneMacro(doc), contactsMacro(doc), stateMacro(doc), formatMacro(doc)]) {
      expect(out).toContain("age=24");
      expect(out).toContain("Rank=Major");
      expect(out).toContain("D4=v4");
      expect(out).not.toContain("hometown=Port Ash");
      expect(out).not.toContain("Scar=left forearm");
    }

    // Move Player & Main off-scene -> their flagged items must NOT appear off-scene (in-scene only!)
    f.histories.set("c1", [
      row(0, "present: Begonia Finch; Graham Purcell; Mira\nc: Mira | age=28 | hometown=Port Ash"),
      row(1, "present: Mira"),
    ]);
    doc = await f.store.sync("u1", "c1");
    for (const out of [sceneMacro(doc), contactsMacro(doc), stateMacro(doc), formatMacro(doc)]) {
      expect(out).not.toContain("age=24");
      expect(out).not.toContain("Rank=Major");
      expect(out).toContain("age=28");
      expect(out).toContain("D4=v4");
      expect(out).not.toContain("hometown=Port Ash");
    }
  });

  test("flag survives rebuild, swipe, deleting a later message, rename, merge, and Undo", async () => {
    const f = fixture();
    f.histories.set("c1", [
      row(0, "present: Mira; M. Vance\nc: Mira | age=28 | hometown=Port Ash"),
      row(1, "c: Mira | species=Human"),
    ]);

    let doc = await f.store.update("u1", "c1", 0, { trackingEnabled: true });
    doc = await f.store.sync("u1", "c1");

    // Turn off hometown on Mira
    doc = await f.store.update("u1", "c1", doc.revision, {
      contactSendToAI: { name: "Mira", flags: { "extra:hometown": false } },
    });
    expect(doc.contactSendToAI?.[sendToAIKey("Mira", "extra", "hometown")]).toBe(false);

    // 1. Rebuild from storage preserves flag
    const rebuilt = await new PhoneStore({
      authorize: async () => true,
      read: async id => f.saved.get(id) ?? "",
      write: async (id, data) => { f.saved.set(id, data); },
      history: async id => structuredClone(f.histories.get(id) ?? []),
      player: async () => "Begonia Finch",
      names: async () => [],
    }).sync("u1", "c1");
    expect(rebuilt.contactSendToAI?.[sendToAIKey("Mira", "extra", "hometown")]).toBe(false);

    // 2. Swipe message 1 preserves flag
    f.histories.set("c1", [
      row(0, "present: Mira; M. Vance\nc: Mira | age=28 | hometown=Port Ash"),
      row(1, "c: Mira | species=Elf", 1),
    ]);
    doc = await f.store.sync("u1", "c1");
    expect(doc.contactSendToAI?.[sendToAIKey("Mira", "extra", "hometown")]).toBe(false);

    // 3. Deleting message 1 preserves flag
    f.histories.set("c1", [
      row(0, "present: Mira; M. Vance\nc: Mira | age=28 | hometown=Port Ash"),
    ]);
    doc = await f.store.sync("u1", "c1");
    expect(doc.contactSendToAI?.[sendToAIKey("Mira", "extra", "hometown")]).toBe(false);

    // 4. Rename Mira -> Mira Vance migrates flag
    doc = await f.store.update("u1", "c1", doc.revision, {
      edit: { target: "contact", name: "Mira", rename: "Mira Vance", value: {} },
    });
    expect(doc.contactSendToAI?.[sendToAIKey("Mira Vance", "extra", "hometown")]).toBe(false);
    expect(doc.contactSendToAI?.[sendToAIKey("Mira", "extra", "hometown")]).toBeUndefined();

    // 5. Merge Mira Vance into M. Vance migrates flag
    doc = await f.store.update("u1", "c1", doc.revision, {
      mergeContacts: { from: "Mira Vance", into: "M. Vance", confirm: true },
    });
    expect(doc.contactSendToAI?.[sendToAIKey("M. Vance", "extra", "hometown")]).toBe(false);
    expect(contactsMacro(doc)).not.toContain("hometown=Port Ash");

    // 6. Undo restores flag state cleanly
    const afterToggle = await f.store.update("u1", "c1", doc.revision, {
      contactSendToAI: { name: "M. Vance", flags: { "extra:hometown": true } },
    });
    expect(afterToggle.contactSendToAI?.[sendToAIKey("M. Vance", "extra", "hometown")]).toBe(true);
    const undone = await f.store.update("u1", "c1", afterToggle.revision, { undo: true });
    expect(undone.contactSendToAI?.[sendToAIKey("M. Vance", "extra", "hometown")]).toBe(false);
  });

  test("toggling Send to AI does not create userVersions or block later AI updates, and AI writing a flag-off field saves without emitting", async () => {
    const f = fixture();
    f.histories.set("c1", [
      row(0, "present: Mira\nc: Mira | hometown=Port Ash"),
    ]);

    let doc = await f.store.update("u1", "c1", 0, { trackingEnabled: true });
    doc = await f.store.sync("u1", "c1");
    expect(doc.settings.allowAIUserEdits).toBe(false);

    // Toggle hometown Send to AI OFF
    doc = await f.store.update("u1", "c1", doc.revision, {
      contactSendToAI: { name: "Mira", flags: { "extra:hometown": false } },
    });
    // Must NOT create a userVersions entry
    expect(doc.state.userVersions?.[fieldKey({ target: "contact", name: "Mira", field: "hometown" })]).toBeUndefined();

    // Later AI message updates hometown WITHOUT a quote -> must succeed because toggling did not mark it user-edited
    f.histories.set("c1", [
      row(0, "present: Mira\nc: Mira | hometown=Port Ash"),
      row(1, "c: Mira | hometown=Ironfall"),
    ]);
    doc = await f.store.sync("u1", "c1");
    expect(doc.state.contacts.find(c => c.name === "Mira")!.fields.hometown?.value).toBe("Ironfall");
    // Still omitted from continuity & Preview because flag is false
    expect(contactsMacro(doc)).not.toContain("Ironfall");
    expect(formatMacro(doc)).not.toContain("Ironfall");
  });

  test("respects hard ceiling of 8 items per contact", async () => {
    expect(CONTACT_CONTINUITY_ITEM_CAP).toBe(8);
    const f = fixture();
    f.histories.set("c1", [
      row(0, "present: Mira\nc: Mira | age=28 | pronouns=she/her | species=Human | appearance=tall | birthday=Oct 14 | hometown=Port Ash"),
    ]);
    let doc = await f.store.update("u1", "c1", 0, { trackingEnabled: true });
    doc = await f.store.sync("u1", "c1");
    doc = await f.store.update("u1", "c1", doc.revision, {
      contactInfo: {
        name: "Mira",
        details: [
          { label: "D1", value: "v1" },
          { label: "D2", value: "v2" },
          { label: "D3", value: "v3" },
          { label: "D4", value: "v4" },
        ],
      },
      contactSendToAI: {
        name: "Mira",
        flags: { "detail:D1": true, "detail:D2": true, "detail:D3": true, "detail:D4": true },
      },
    });
    const out = contactsMacro(doc);
    // 6 extras + first 2 details = 8 items; D3 and D4 capped out
    expect(out).toContain("age=28");
    expect(out).toContain("hometown=Port Ash");
    expect(out).toContain("D1=v1");
    expect(out).toContain("D2=v2");
    expect(out).not.toContain("D3=v3");
    expect(out).not.toContain("D4=v4");
  });
});
