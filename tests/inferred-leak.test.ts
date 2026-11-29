import { describe, expect, test } from "bun:test";
import { helperSourceSignature, replay, type StoryRow } from "../src/engine";
import { emptyDocument, type Document } from "../src/model";
import { contactsMacro, formatMacro, notesMacro, sceneMacro, stateMacro } from "../src/phone-macros";
import { parseExpanded } from "../src/schema";
import { cleanStoredValue, stripInferredMarker } from "../src/shared";

const row = (index: number, block: string, prose = "Story text."): StoryRow => ({
  id: `m${index}`,
  chat_id: "a",
  index_in_chat: index,
  role: "assistant",
  content: `${prose}\n<phone-state>\n${block}\n</phone-state>`,
  swipe_id: 0,
  swipe_dates: [],
});

describe("Step 1: ~ inferred leak fix", () => {
  test("parses optional whitespace before/after ~ for inferred and quoted suffixes", () => {
    for (const variant of [
      "c: Graham | roles=RSOA Major ~ inferred",
      "c: Graham | roles=RSOA Major~ inferred",
      "c: Graham | roles=RSOA Major ~inferred",
      "c: Graham | roles=RSOA Major~inferred",
    ]) {
      const patch = parseExpanded(variant);
      expect(patch).not.toBeNull();
      expect(patch!.contacts[0].fields.roles).toEqual({ value: ["RSOA Major"], inferred: true });
    }

    const perItem = parseExpanded("c: Graham | roles=RSOA Major~ inferred; Officer");
    expect(perItem).not.toBeNull();
    expect(perItem!.contacts[0].fields.roles).toEqual({ value: ["RSOA Major", "Officer"], inferred: true });

    const quotedNoLeadSpace = parseExpanded('c: Graham | pos=by the door~ "Graham stood by the door."');
    expect(quotedNoLeadSpace).not.toBeNull();
    expect(quotedNoLeadSpace!.contacts[0].fields.position).toEqual({
      value: "by the door",
      evidence: "Graham stood by the door.",
    });

    const both = parseExpanded('c: Graham | mood=tense~ "His jaw tightened."~ inferred');
    expect(both).not.toBeNull();
    expect(both!.contacts[0].fields.mood).toEqual({
      value: "tense",
      evidence: "His jaw tightened.",
      inferred: true,
    });
  });

  test("preserves literal tildes in values and quotes, while still rejecting bad suffixes", () => {
    const literalTilde = parseExpanded("c: Graham | pos=about ~3 meters from the gate");
    expect(literalTilde).not.toBeNull();
    expect(literalTilde!.contacts[0].fields.position).toEqual({ value: "about ~3 meters from the gate" });

    const tildeInQuote = parseExpanded('c: Graham | pos=by door ~ "say ~ inferred aloud"');
    expect(tildeInQuote).not.toBeNull();
    expect(tildeInQuote!.contacts[0].fields.position).toEqual({
      value: "by door",
      evidence: "say ~ inferred aloud",
    });

    expect(parseExpanded("c: Graham | mood=calm ~ inferred ~ inferred")).toBeNull();
    expect(parseExpanded("weather: Rain ~ not-a-quote")).toBeNull();
    expect(parseExpanded("weather: Rain~ inferred")).toBeNull();
  });

  test("replay strips ~ inferred from stored values, respects inferMissing, and user edit clears inferred", () => {
    const rows = [row(0, "present: Graham\nc: Graham | roles=RSOA Major~ inferred | mood=guarded~ inferred")];

    const offDoc = replay(emptyDocument("a"), rows, []);
    const offContact = offDoc.state.contacts.find(c => c.name === "Graham");
    expect(offContact?.fields.roles).toBeUndefined();
    expect(offContact?.fields.mood).toBeUndefined();

    const onDoc: Document = emptyDocument("a");
    onDoc.settings.inferMissing = true;
    const replayed = replay(onDoc, rows, []);
    const g = replayed.state.contacts.find(c => c.name === "Graham")!;
    expect(g.fields.roles?.value).toEqual(["RSOA Major"]);
    expect(g.fields.roles?.inferred).toBe(true);
    expect(g.fields.mood?.value).toBe("guarded");
    expect(g.fields.mood?.inferred).toBe(true);

    replayed.edits.push({
      id: "e1",
      after: "m0",
      index: 0,
      target: "contact",
      name: "Graham",
      value: { roles: ["RSOA Major", "Commander"] },
    });
    const afterEdit = replay(replayed, rows, []);
    const gEdited = afterEdit.state.contacts.find(c => c.name === "Graham")!;
    expect(gEdited.fields.roles?.value).toEqual(["RSOA Major", "Commander"]);
    expect(gEdited.fields.roles?.by).toBe("user");
    expect(gEdited.fields.roles?.inferred).toBe(false);
    expect(gEdited.fields.mood?.inferred).toBe(true);
  });

  test("stripInferredMarker and cleanStoredValue clean legacy leaked strings at read time", () => {
    expect(stripInferredMarker("RSOA Major~ inferred")).toEqual({ text: "RSOA Major", inferred: true });
    expect(stripInferredMarker("RSOA Major ~inferred")).toEqual({ text: "RSOA Major", inferred: true });
    expect(stripInferredMarker("RSOA Major")).toEqual({ text: "RSOA Major", inferred: false });
    expect(cleanStoredValue(["RSOA Major~ inferred", "Officer"], "macro")).toBe("RSOA Major / Officer");
    expect(cleanStoredValue({ worn: ["coat~ inferred"], removed: ["boots~ inferred"] }, "macro")).toBe("Worn: coat; Removed: boots");
  });

  test("read-time macro and Preview stripping handles leaked markers in checkpoint state, past manual edit, and helperEntries without mutating storage", () => {
    const at = { id: "m0", index: 0, variant: "0" };

    // 1. Cached checkpoint state loaded before a full rebuild
    const checkpointDoc = emptyDocument("a");
    checkpointDoc.state.scene.present = { value: ["Graham"], by: "ai", at, inferred: false };
    checkpointDoc.state.contacts.push({
      name: "Graham",
      player: false,
      fields: {
        roles: { value: ["RSOA Major~ inferred"], by: "ai", at, inferred: false },
        mood: { value: "guarded ~inferred", by: "ai", at, inferred: true },
      },
    });
    checkpointDoc.state.notes.people.push({
      name: "Graham",
      detail: "RSOA Major",
      context: "Leads the garrison",
      resolved: false,
      sendToAI: true,
      at,
      by: "ai",
      addedByUser: false,
      updated: false,
    });

    for (const out of [sceneMacro(checkpointDoc), contactsMacro(checkpointDoc), stateMacro(checkpointDoc), formatMacro(checkpointDoc)]) {
      expect(out).not.toContain("~ inferred");
      expect(out).not.toContain("~inferred");
      expect(out).toContain("RSOA Major");
      expect(out).toContain("guarded");
    }
    // linkedNoteParts deduplicates "RSOA Major" even when stored contact role had leaked "~ inferred"
    const noteOut = notesMacro(checkpointDoc);
    expect(noteOut).toContain("Leads the garrison");
    expect(noteOut).not.toContain("RSOA Major");
    // Stored checkpoint state was NOT mutated
    expect(checkpointDoc.state.contacts[0].fields.roles?.value).toEqual(["RSOA Major~ inferred"]);

    // 2. Past manual edit saved while leaked marker was present
    const baseRow = row(0, "present: Graham");
    const editDoc = emptyDocument("a");
    editDoc.edits.push({
      id: "e-legacy",
      after: "m0",
      index: 0,
      target: "contact",
      name: "Graham",
      value: { roles: ["RSOA Major~ inferred"], physical: "scarred cheek~ inferred" },
    });
    const replayedEdit = replay(editDoc, [baseRow], []);
    for (const out of [sceneMacro(replayedEdit), contactsMacro(replayedEdit), stateMacro(replayedEdit), formatMacro(replayedEdit)]) {
      expect(out).not.toContain("~ inferred");
      expect(out).toContain("RSOA Major");
      expect(out).toContain("scarred cheek");
    }
    // Manual edit journal was NOT mutated
    expect((replayedEdit.edits[0].value as Record<string, unknown>).roles).toEqual(["RSOA Major~ inferred"]);

    // 3. Older helperEntries record containing a leaked marker
    const helperRow: StoryRow = {
      id: "m1",
      chat_id: "a",
      index_in_chat: 0,
      role: "assistant",
      content: "Graham stood watch at the gate.",
      swipe_id: 0,
      swipe_dates: [],
    };
    const helperDoc = emptyDocument("a");
    helperDoc.helperEntries.push({
      id: "h1",
      at: { id: "m1", index: 0, variant: JSON.stringify([0, null]) },
      sources: [{ id: "m1", signature: helperSourceSignature(helperRow) }],
      values: {
        present: ["Graham"],
        contacts: [{ name: "Graham", roles: ["RSOA Major~ inferred"], mood: "stoic~ inferred" }],
      },
      prose: helperRow.content,
    });
    const replayedHelper = replay(helperDoc, [helperRow], []);
    for (const out of [sceneMacro(replayedHelper), contactsMacro(replayedHelper), stateMacro(replayedHelper), formatMacro(replayedHelper)]) {
      expect(out).not.toContain("~ inferred");
      expect(out).toContain("RSOA Major");
      expect(out).toContain("stoic");
    }
    // Stored helperEntries record was NOT mutated
    expect(((replayedHelper.helperEntries[0].values.contacts as Array<{ roles: string[] }>)[0]).roles).toEqual(["RSOA Major~ inferred"]);
  });
});
