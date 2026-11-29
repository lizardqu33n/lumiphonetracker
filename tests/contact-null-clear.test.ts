import { describe, expect, test } from "bun:test";
import { type StoryRow } from "../src/engine";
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
    names: async () => [],
  };
  return { saved, histories, store: new PhoneStore(io) };
}

describe("Step 4a: Null-clear journaling for built-in contact fields", () => {
  test("cleared built-in fields stay cleared across rebuild, swipe, deleting a later message, and restore on Undo", async () => {
    const f = fixture();
    f.histories.set("c1", [
      row(0, "present: Graham\nc: Graham | roles=RSOA Major | mood=guarded | phys=scarred brow | worn=wool coat | off=gloves"),
      row(1, "c: Graham | pos=by the doorway"),
    ]);

    let doc = await f.store.update("u1", "c1", 0, { trackingEnabled: true });
    doc = await f.store.sync("u1", "c1");
    let g = doc.state.contacts.find(c => c.name === "Graham")!;
    expect(g.fields.mood?.value).toBe("guarded");
    expect(g.fields.attire?.value).toEqual({ worn: ["wool coat"], removed: ["gloves"] });

    // Clear mood and attire explicitly via journaled null-clear edit
    doc = await f.store.update("u1", "c1", doc.revision, {
      edit: { target: "contact", name: "Graham", value: { mood: null, attire: null } },
    });
    g = doc.state.contacts.find(c => c.name === "Graham")!;
    expect(g.fields.mood).toBeUndefined();
    expect(g.fields.attire).toBeUndefined();
    expect(g.fields.roles?.value).toEqual(["RSOA Major"]);

    // 1. Fresh rebuild from storage keeps fields cleared
    const rebuilt = await new PhoneStore({
      authorize: async () => true,
      read: async id => f.saved.get(id) ?? "",
      write: async (id, data) => { f.saved.set(id, data); },
      history: async id => structuredClone(f.histories.get(id) ?? []),
      player: async () => "Begonia Finch",
      names: async () => [],
    }).sync("u1", "c1");
    const gRebuilt = rebuilt.state.contacts.find(c => c.name === "Graham")!;
    expect(gRebuilt.fields.mood).toBeUndefined();
    expect(gRebuilt.fields.attire).toBeUndefined();

    // 2. Swiping message 1 keeps mood and attire cleared
    f.histories.set("c1", [
      row(0, "present: Graham\nc: Graham | roles=RSOA Major | mood=guarded | phys=scarred brow | worn=wool coat | off=gloves"),
      row(1, "c: Graham | pos=at the window | mood=calm", 1),
    ]);
    const swiped = await f.store.sync("u1", "c1");
    const gSwiped = swiped.state.contacts.find(c => c.name === "Graham")!;
    expect(gSwiped.fields.mood).toBeUndefined();
    expect(gSwiped.fields.attire).toBeUndefined();
    expect(gSwiped.fields.position?.value).toBe("at the window");

    // 3. Deleting the later message (m1) keeps mood and attire cleared
    f.histories.set("c1", [
      row(0, "present: Graham\nc: Graham | roles=RSOA Major | mood=guarded | phys=scarred brow | worn=wool coat | off=gloves"),
    ]);
    const deletedLater = await f.store.sync("u1", "c1");
    const gDeleted = deletedLater.state.contacts.find(c => c.name === "Graham")!;
    expect(gDeleted.fields.mood).toBeUndefined();
    expect(gDeleted.fields.attire).toBeUndefined();

    // 4. Undo restores mood and attire cleanly
    const f2 = fixture();
    f2.histories.set("c1", [
      row(0, "present: Graham\nc: Graham | roles=RSOA Major | mood=guarded | worn=wool coat | off=gloves"),
    ]);
    let d2 = await f2.store.update("u1", "c1", 0, { trackingEnabled: true });
    d2 = await f2.store.sync("u1", "c1");
    d2 = await f2.store.update("u1", "c1", d2.revision, {
      edit: { target: "contact", name: "Graham", value: { mood: null, attire: null } },
    });
    expect(d2.state.contacts.find(c => c.name === "Graham")!.fields.mood).toBeUndefined();
    expect(d2.state.contacts.find(c => c.name === "Graham")!.fields.attire).toBeUndefined();

    const undone = await f2.store.update("u1", "c1", d2.revision, { undo: true });
    const gUndone = undone.state.contacts.find(c => c.name === "Graham")!;
    expect(gUndone.fields.mood?.value).toBe("guarded");
    expect(gUndone.fields.attire?.value).toEqual({ worn: ["wool coat"], removed: ["gloves"] });
  });

  test("removed field then AI writes respects allowAIUserEdits off and on", async () => {
    const f = fixture();
    f.histories.set("c1", [
      row(0, "present: Graham\nc: Graham | mood=guarded", 0, "Graham looked guarded."),
    ]);

    let doc = await f.store.update("u1", "c1", 0, { trackingEnabled: true });
    doc = await f.store.sync("u1", "c1");
    // User explicitly removes mood
    doc = await f.store.update("u1", "c1", doc.revision, {
      edit: { target: "contact", name: "Graham", value: { mood: null } },
    });
    expect(doc.state.contacts.find(c => c.name === "Graham")!.fields.mood).toBeUndefined();

    // 1. With allowAIUserEdits OFF: later AI write (even with a quote) cannot resurrect cleared field
    f.histories.set("c1", [
      row(0, "present: Graham\nc: Graham | mood=guarded", 0, "Graham looked guarded."),
      row(1, 'c: Graham | mood=calm ~ "Graham finally looked calm."', 0, "Graham finally looked calm."),
    ]);
    doc = await f.store.sync("u1", "c1");
    expect(doc.settings.allowAIUserEdits).toBe(false);
    expect(doc.state.contacts.find(c => c.name === "Graham")!.fields.mood).toBeUndefined();

    // 2. With allowAIUserEdits ON: unquoted AI write still blocked; literal-quoted AI write succeeds
    doc = await f.store.update("u1", "c1", doc.revision, { settings: { allowAIUserEdits: true } });
    // Now m1 has a literal quote ("Graham finally looked calm.") so mood=calm is admitted
    expect(doc.state.contacts.find(c => c.name === "Graham")!.fields.mood?.value).toBe("calm");

    // Clear again and verify unquoted AI write is still rejected even with allowAIUserEdits ON
    doc = await f.store.update("u1", "c1", doc.revision, {
      edit: { target: "contact", name: "Graham", value: { mood: null } },
    });
    expect(doc.state.contacts.find(c => c.name === "Graham")!.fields.mood).toBeUndefined();
    f.histories.set("c1", [
      ...f.histories.get("c1")!,
      row(2, "c: Graham | mood=furious", 0, "Graham was furious."),
    ]);
    doc = await f.store.sync("u1", "c1");
    expect(doc.state.contacts.find(c => c.name === "Graham")!.fields.mood).toBeUndefined();
  });
});
