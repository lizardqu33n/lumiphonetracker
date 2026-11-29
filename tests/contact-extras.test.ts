import { describe, expect, test } from "bun:test";
import { replay, type StoryRow } from "../src/engine";
import { fieldKey, restorable, restoreEdit } from "../src/field-protection";
import { emptyDocument } from "../src/model";
import { PhoneStore, type PhoneIO } from "../src/phone-store";
import { parseExpanded } from "../src/schema";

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

describe("Step 4b: Six accepted extra contact fields", () => {
  test("parses all six fields with age 0-999 cap and semicolon-separated appearance", () => {
    const patch = parseExpanded(
      "c: Mira | age=28 | pronouns=she/her | species=Human | appearance=tall; scarred cheek; dark curls | birthday=Oct 14 | hometown=First Light",
    );
    expect(patch).not.toBeNull();
    const f = patch!.contacts[0].fields;
    expect(f.age?.value).toBe("28");
    expect(f.pronouns?.value).toBe("she/her");
    expect(f.species?.value).toBe("Human");
    expect(f.appearance?.value).toEqual(["tall", "scarred cheek", "dark curls"]);
    expect(f.birthday?.value).toBe("Oct 14");
    expect(f.hometown?.value).toBe("First Light");

    // Age caps: 0 and 999 accepted; -1, 1000, non-numeric rejected
    expect(parseExpanded("c: Mira | age=0")).not.toBeNull();
    expect(parseExpanded("c: Mira | age=999")).not.toBeNull();
    expect(parseExpanded("c: Mira | age=1000")).toBeNull();
    expect(parseExpanded("c: Mira | age=-5")).toBeNull();
    expect(parseExpanded("c: Mira | age=twenty")).toBeNull();
  });

  test("AI sets extra fields on NPC contacts only (skipped on Player and Main), and unwinds on swipe/delete", async () => {
    const f = fixture();
    f.histories.set("c1", [
      row(
        0,
        "present: Begonia Finch; Graham Purcell; Mira\n" +
          "c: Begonia Finch | phys=tired | age=25 | pronouns=she/her\n" +
          "c: Graham Purcell | mood=stoic | age=38 | hometown=First Light\n" +
          "c: Mira | age=28 | pronouns=she/her | species=Human | appearance=dark hair; silver ring",
      ),
    ]);

    let doc = await f.store.update("u1", "c1", 0, { trackingEnabled: true });
    // First sync projects Graham Purcell as Main from character card names
    doc = await f.store.sync("u1", "c1");
    // Re-sync after Main is in contactInfo
    doc = await f.store.update("u1", "c1", doc.revision, {
      contactInfo: { name: "Graham Purcell", kind: "Main" },
    });

    const player = doc.state.contacts.find(c => c.name === "Begonia Finch")!;
    const main = doc.state.contacts.find(c => c.name === "Graham Purcell")!;
    const npc = doc.state.contacts.find(c => c.name === "Mira")!;

    // AI skipped extras on Player and Main, set them on NPC
    expect(player.fields.age).toBeUndefined();
    expect(player.fields.pronouns).toBeUndefined();
    expect(main.fields.age).toBeUndefined();
    expect(main.fields.hometown).toBeUndefined();
    expect(npc.fields.age?.value).toBe("28");
    expect(npc.fields.pronouns?.value).toBe("she/her");
    expect(npc.fields.species?.value).toBe("Human");
    expect(npc.fields.appearance?.value).toEqual(["dark hair", "silver ring"]);

    // Swiping message 0 without Mira's age/species unwinds them cleanly (no per-chat list)
    f.histories.set("c1", [
      row(0, "present: Mira\nc: Mira | mood=calm", 1),
    ]);
    const swiped = await f.store.sync("u1", "c1");
    const npcSwiped = swiped.state.contacts.find(c => c.name === "Mira")!;
    expect(npcSwiped.fields.age).toBeUndefined();
    expect(npcSwiped.fields.species).toBeUndefined();
    expect(npcSwiped.fields.mood?.value).toBe("calm");
  });

  test("user can add/clear extra fields on Player, Main, or NPC (per-contact only), with locks, Restore my version, and inferred support", async () => {
    const f = fixture();
    f.histories.set("c1", [
      row(0, "present: Begonia Finch; Mira\nc: Mira | hometown=Port Ash~ inferred", 0, "Mira mentioned Port Ash."),
    ]);

    let doc = await f.store.update("u1", "c1", 0, { trackingEnabled: true });
    doc = await f.store.sync("u1", "c1");
    doc = await f.store.update("u1", "c1", doc.revision, { settings: { inferMissing: true, allowAIUserEdits: true } });

    // Inferred suffix works identically on extra fields
    let mira = doc.state.contacts.find(c => c.name === "Mira")!;
    expect(mira.fields.hometown?.value).toBe("Port Ash");
    expect(mira.fields.hometown?.inferred).toBe(true);

    // User adds age on Player (applies to Player only, not Mira)
    doc = await f.store.update("u1", "c1", doc.revision, {
      edit: { target: "contact", name: "Begonia Finch", value: { age: "24", pronouns: "she/her" } },
    });
    expect(doc.state.contacts.find(c => c.name === "Begonia Finch")!.fields.age?.value).toBe("24");
    expect(doc.state.contacts.find(c => c.name === "Mira")!.fields.age).toBeUndefined();

    // User edits Mira's hometown, then AI updates with a literal quote -> Restore my version works
    doc = await f.store.update("u1", "c1", doc.revision, {
      edit: { target: "contact", name: "Mira", value: { hometown: "Old Harbor" } },
    });
    f.histories.set("c1", [
      row(0, "present: Begonia Finch; Mira\nc: Mira | hometown=Port Ash~ inferred", 0, "Mira mentioned Port Ash."),
      row(1, 'c: Mira | hometown=New Haven ~ "Mira revealed she grew up in New Haven."', 0, "Mira revealed she grew up in New Haven."),
    ]);
    doc = await f.store.sync("u1", "c1");
    mira = doc.state.contacts.find(c => c.name === "Mira")!;
    expect(mira.fields.hometown?.value).toBe("New Haven");
    const ref = { target: "contact" as const, name: "Mira", field: "hometown" };
    expect(restorable(doc, ref)).toBe(true);

    // Restore my version brings back Old Harbor
    doc = await f.store.update("u1", "c1", doc.revision, { edit: restoreEdit(doc, ref) });
    expect(doc.state.contacts.find(c => c.name === "Mira")!.fields.hometown?.value).toBe("Old Harbor");

    // Field lock prevents later AI overwrite
    doc = await f.store.update("u1", "c1", doc.revision, { fieldControl: { ...ref, action: "lock" } });
    expect(doc.fieldLocks?.[fieldKey(ref)]).toBe(true);
    f.histories.set("c1", [
      ...f.histories.get("c1")!,
      row(2, 'c: Mira | hometown=Ironfall ~ "Mira said Ironfall is home."', 0, "Mira said Ironfall is home."),
    ]);
    doc = await f.store.sync("u1", "c1");
    expect(doc.state.contacts.find(c => c.name === "Mira")!.fields.hometown?.value).toBe("Old Harbor");

    // Null-clear removes Player's age cleanly
    doc = await f.store.update("u1", "c1", doc.revision, {
      edit: { target: "contact", name: "Begonia Finch", value: { age: null } },
    });
    expect(doc.state.contacts.find(c => c.name === "Begonia Finch")!.fields.age).toBeUndefined();
  });
});
