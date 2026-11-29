import { describe, expect, test } from "bun:test";
import { contactMatch } from "../src/contact-info";
import { type StoryRow } from "../src/engine";
import { emptyDocument } from "../src/model";
import { defaultWordingTemplate, formatMacro, trackerInstructions } from "../src/phone-macros";
import { PhoneStore, type PhoneIO } from "../src/phone-store";

const row = (index: number, block: string): StoryRow => ({
  id: `m${index}`,
  chat_id: "c1",
  index_in_chat: index,
  role: "assistant",
  content: `Story.\n<phone-state>\n${block}\n</phone-state>`,
  swipe_id: 0,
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

describe("Step 4d: Static extras prompt line and Notes <-> Contacts link on rename/merge", () => {
  test("static prompt line lists the six extra fields only when Contacts is on", () => {
    const doc = emptyDocument("sample");
    doc.trackingEnabled = true;
    const onText = trackerInstructions(doc).join("\n");
    expect(onText).toContain("age (0-999), pronouns, species, appearance");
    expect(onText).toContain("birthday, hometown");
    expect(defaultWordingTemplate(doc)).toContain("age (0-999), pronouns, species, appearance");

    doc.settings.apps.Contacts = false;
    const offText = trackerInstructions(doc).join("\n");
    expect(offText).not.toContain("age (0-999)");
    expect(formatMacro(doc)).not.toContain("age (0-999)");
  });

  test("rename and merge keep People to remember linked to the contact and its extra fields without duplicating note data", async () => {
    const f = fixture();
    f.histories.set("c1", [
      row(
        0,
        "present: Mira; M. Vance\n" +
          "c: Mira | age=28 | hometown=Port Ash\n" +
          "c: M. Vance | species=Human\n" +
          "people: Mira | Harbor informant | Met by the docks",
      ),
    ]);

    let doc = await f.store.update("u1", "c1", 0, { trackingEnabled: true });
    doc = await f.store.sync("u1", "c1");

    // 1. Rename Mira -> Mira Vance
    doc = await f.store.update("u1", "c1", doc.revision, {
      edit: { target: "contact", name: "Mira", rename: "Mira Vance", value: {} },
    });
    const noteAfterRename = doc.state.notes.people.find(n => n.name === "Mira")!;
    expect(noteAfterRename).toBeDefined();
    expect(contactMatch(doc, noteAfterRename.name)).toBe("Mira Vance");
    const renamedContact = doc.state.contacts.find(c => c.name === "Mira Vance")!;
    expect(renamedContact.fields.age?.value).toBe("28");
    expect(renamedContact.fields.hometown?.value).toBe("Port Ash");
    // No second stored copy on the note itself
    expect(noteAfterRename.detail).toBe("Harbor informant");

    // 2. Merge Mira Vance into M. Vance -> note "Mira" still resolves to "M. Vance" with merged extras
    doc = await f.store.update("u1", "c1", doc.revision, {
      mergeContacts: { from: "Mira Vance", into: "M. Vance", confirm: true },
    });
    const resolvedAfterMerge = contactMatch(doc, noteAfterRename.name);
    expect(resolvedAfterMerge).toBe("M. Vance");
    const mergedContact = doc.state.contacts.find(c => c.name === "M. Vance")!;
    expect(mergedContact.fields.age?.value).toBe("28");
    expect(mergedContact.fields.species?.value).toBe("Human");
    expect(mergedContact.fields.hometown?.value).toBe("Port Ash");
  });
});
