import { readFileSync } from "node:fs";
import { makeUndo, restoreUndo } from "../src/manual-undo";
import { checkStatEditConstraints, estimateStatsTokens, STATS_MAX_SENT_FIELDS } from "../src/stats";
import { describe, expect, test } from "bun:test";
import { replay, type StoryRow } from "../src/engine";
import { fieldKey, restorable, restoreEdit } from "../src/field-protection";
import { defaults, emptyDocument, type ManualEdit } from "../src/model";
import { PersonalStore, presetSnapshot, validatePreset } from "../src/personal-settings";
import { defaultWordingTemplate, formatMacro, rulesMacro, stateMacro, statsMacro } from "../src/phone-macros";
import { readDocument } from "../src/phone-store";
import { parseExpandedReply } from "../src/schema";
import {
  DND_STARTER_SPEC,
  ROMANCE_STARTER_SPEC,
  SURVIVAL_STARTER_SPEC,
  STATS_DEFAULT_MAX,
  STATS_DEFAULT_MIN,
  STATS_MAX_CHANGES_PER_CHAR,
  STATS_MAX_CHARACTERS,
  STATS_MAX_DELTA,
  STATS_MAX_FIELDS,
  STATS_MAX_LABEL_LENGTH,
  STATS_MAX_NOTICES_PER_REPLY,
} from "../src/stats";
import { parseWordingBlocks, syntaxLine } from "../src/wording";

const row = (index: number, prose: string, lines: string, swipe_id = 0): StoryRow => ({
  id: `m${index}`,
  chat_id: "chat1",
  index_in_chat: index,
  swipe_id,
  role: "assistant",
  content: lines ? `${prose}\n<phone-state>\n${lines}\n</phone-state>` : prose,
});

const edit = (
  id: string,
  after: string | null,
  index: number,
  value: Record<string, unknown>,
  extra: Partial<ManualEdit> = {},
): ManualEdit => ({
  id,
  after,
  index,
  target: "stat",
  value,
  ...extra,
});

describe("Stats app — Parts (a) and (b)", () => {
  test("Stats is off by default and older documents/presets load cleanly", () => {
    const settings = defaults();
    expect(settings.apps.Stats).toBe(false);
    expect(settings.enabled.stats).toBe(true);

    const legacyPreset = presetSnapshot(settings) as Record<string, unknown>;
    delete (legacyPreset.apps as Record<string, unknown>).Stats;
    delete (legacyPreset.enabled as Record<string, unknown>).stats;
    const validated = validatePreset(legacyPreset);
    expect(validated.apps.Stats).toBe(false);
    expect(validated.enabled.stats).toBe(true);

    const doc = emptyDocument("chat1");
    const rawObj = JSON.parse(JSON.stringify(doc));
    delete rawObj.state.stats;
    delete rawObj.settings.apps.Stats;
    delete rawObj.settings.enabled.stats;
    const loaded = readDocument(JSON.stringify(rawObj), "chat1");
    expect(loaded.settings.apps.Stats).toBe(false);
    expect(loaded.state.stats).toEqual({ fields: [], characters: [] });
  });

  test("parses deltas, drops invalid/unknown/text items individually, caps notices per reply, and removes notices on swipe/delete", () => {
    const parsed = parseExpandedReply(
      'Ada parried.\n<phone-state>\nstat: Ada | Swordplay +1; Bad +5; Zero +0; Perception -2; NotADelta\n</phone-state>'
    );
    expect(parsed.patch?.stats).toHaveLength(1);
    expect(parsed.patch?.stats?.[0].changes).toEqual([
      { label: "Swordplay", delta: 1 },
      { label: "Perception", delta: -2 },
    ]);
    expect(parsed.patch?.stats?.[0].droppedDeltas).toEqual(["Bad +5"]);

    const inferred = parseExpandedReply(
      'Ada smiled.\n<phone-state>\nstat: Ada | Swordplay +1 ~ inferred\n</phone-state>'
    );
    expect(inferred.patch).toBeNull();

    const doc = emptyDocument("chat1");
    doc.edits.push(
      edit("e1", null, -1, { op: "track_character", name: "Ada" }),
      ...["A", "B", "C", "D", "E", "F", "G"].map((label, i) =>
        edit(`f${i}`, null, -1, { op: "add_field", id: `f_${i}`, label, kind: "number", min: 0, max: 20, start: 5 })
      ),
      edit("ft", null, -1, { op: "add_field", id: "f_title", label: "Title", kind: "text" }),
    );
    // Single reply triggers >3 notice reasons: overflow, +3 delta, unknown stat, untracked character
    const r0 = row(
      0,
      "Ada trained hard.",
      "stat: Ada | A +1; B +1; C +1; D +1; E +1; F +1; G +1; A +3\nstat: Ghost | A +1\nstat: Shadow | A +1"
    );
    const first = replay(doc, [r0], []);
    const second = replay(doc, [r0], []);

    expect(first.state.stats.characters.map(c => c.name)).toEqual(["Ada"]);
    const vals = first.state.stats.characters[0].values;
    expect(vals.f_0.value).toBe(6);
    expect(vals.f_4.value).toBe(6);
    expect(vals.f_5.value).toBe(5);
    // Notices are capped at STATS_MAX_NOTICES_PER_REPLY (3) and deterministic across rebuilds
    const statNotices = first.notices.filter(n => n.startsWith("Stats: "));
    expect(statNotices.length).toBe(STATS_MAX_NOTICES_PER_REPLY);
    expect(statNotices.some(n => n.includes("A +3"))).toBe(true);
    expect(statNotices.at(-1)).toMatch(/more ignored stat items/);
    expect(second.notices).toEqual(first.notices);

    // Swiping r0 to a clean reply removes all stale Stats notices
    const r0Clean = row(0, "Ada rested.", "stat: Ada | A +1", 1);
    const afterSwipe = replay(first, [r0Clean], []);
    expect(afterSwipe.notices.filter(n => n.startsWith("Stats: "))).toEqual([]);

    // Deleting r0 also removes all stale Stats notices
    const afterDelete = replay(first, [], []);
    expect(afterDelete.notices.filter(n => n.startsWith("Stats: "))).toEqual([]);

    // AI cannot write text fields; unknown labels dropped with notice
    const r1 = row(1, "Ada earned a title.", "stat: Ada | Title +1; Unknown +1; F +2");
    const afterR1 = replay(doc, [r0Clean, r1], []);
    expect(afterR1.state.stats.characters[0].values.f_title).toBeUndefined();
    expect(afterR1.state.stats.characters[0].values.f_5.value).toBe(7);
    expect(afterR1.state.stats.characters[0].values.f_5.updated).toBe(true);
    expect(afterR1.state.stats.characters[0].values.f_0.updated).toBe(false);
    expect(afterR1.notices.some(n => n.includes('unknown stat "Unknown"'))).toBe(true);
  });

  test("enforces 4-character cap, 40-field cap, 24-char label cap, clamping, and D&D starter preset", () => {
    const doc = emptyDocument("chat1");
    for (const name of ["Ada", "Ben", "Cara", "Dan", "Eve"]) {
      doc.edits.push(edit(`t_${name}`, null, -1, { op: "track_character", name }));
    }
    doc.edits.push(
      edit("starter", null, -1, {
        op: "apply_starter",
        preset: "dnd",
        fields: DND_STARTER_SPEC.map((f, i) => ({ id: `dnd_${i}`, ...f })),
      })
    );
    for (let i = 0; i < 40; i++) {
      doc.edits.push(edit(`extra_${i}`, null, -1, { op: "add_field", id: `x_${i}`, label: `Skill ${i}`, kind: "number" }));
    }
    const built = replay(doc, [], []);
    expect(built.state.stats.characters).toHaveLength(STATS_MAX_CHARACTERS);
    expect(built.state.stats.fields.filter(f => !f.removed)).toHaveLength(STATS_MAX_FIELDS);
    const skill0 = built.state.stats.fields.find(f => f.label === "Skill 0")!;
    expect(skill0.min).toBe(STATS_DEFAULT_MIN);
    expect(skill0.max).toBe(STATS_DEFAULT_MAX);

    // 24-char label cap rejects 25-char label
    const longLabelDoc = emptyDocument("chat1");
    longLabelDoc.edits.push(
      edit("long", null, -1, { op: "add_field", id: "long_1", label: "A".repeat(STATS_MAX_LABEL_LENGTH + 1), kind: "number" })
    );
    expect(() => replay(longLabelDoc, [], [])).toThrow();

    const r0 = row(0, "Level down and strength up.", "stat: Ada | Level -2; Strength +2");
    const clamped = replay(doc, [r0], []);
    const ada = clamped.state.stats.characters[0].values;
    expect(ada.dnd_0.value).toBe(1);
    expect(ada.dnd_1.value).toBe(12);
    expect(STATS_MAX_DELTA).toBe(2);
  });

  test("swipe, edit, delete, and rebuild never double-count", () => {
    const doc = emptyDocument("chat1");
    doc.edits.push(
      edit("t1", null, -1, { op: "track_character", name: "Ada" }),
      edit("f1", null, -1, { op: "add_field", id: "sw", label: "Swordplay", kind: "number", min: 0, max: 20, start: 5 })
    );
    const m0 = row(0, "Practice.", "stat: Ada | Swordplay +1");
    const m1a = row(1, "Duel A.", "stat: Ada | Swordplay +2", 0);
    const m1b = row(1, "Duel B.", "stat: Ada | Swordplay -1", 1);

    const s1 = replay(doc, [m0, m1a], []);
    expect(s1.state.stats.characters[0].values.sw.value).toBe(8);
    const s2 = replay(s1, [m0, m1b], []);
    expect(s2.state.stats.characters[0].values.sw.value).toBe(5);
    const s3 = replay(s2, [m0], []);
    expect(s3.state.stats.characters[0].values.sw.value).toBe(6);
    const s4 = replay(s3, [m0], []);
    expect(s4.state.stats.characters[0].values.sw.value).toBe(6);
  });

  test("manual set is a new baseline regardless of allowAIUserEdits; only explicit locks block; Restore my version stays available", () => {
    const doc = emptyDocument("chat1");
    doc.edits.push(
      edit("t1", null, -1, { op: "track_character", name: "Ada" }),
      edit("f1", null, -1, { op: "add_field", id: "sw", label: "Swordplay", kind: "number", min: 0, max: 20, start: 5 }),
      edit("u1", "m0", 0, { op: "set_value", name: "Ada", fieldId: "sw", value: 10 }, { name: "Ada", field: "sw" })
    );
    const m0 = row(0, "Warmup.", "stat: Ada | Swordplay +1");
    const m1NoQuote = row(1, "Ada won the bout.", "stat: Ada | Swordplay +2");

    // allowAIUserEdits OFF: continues on top of baseline 10 -> 12 without needing a quote
    const rOff = replay(doc, [m0, m1NoQuote], []);
    expect(rOff.state.stats.characters[0].values.sw.value).toBe(12);
    const ref = { target: "stat" as const, name: "Ada", field: "sw" };
    expect(restorable(rOff, ref)).toBe(true);
    expect((restoreEdit(rOff, ref).value as { value: number }).value).toBe(10);

    // allowAIUserEdits ON: still continues on top of baseline 10 -> 12 without needing a quote
    const onDoc = structuredClone(doc);
    onDoc.settings.allowAIUserEdits = true;
    const rOn = replay(onDoc, [m0, m1NoQuote], []);
    expect(rOn.state.stats.characters[0].values.sw.value).toBe(12);

    // Explicit lock always blocks AI deltas
    const lockedDoc = structuredClone(doc);
    lockedDoc.fieldLocks = { [fieldKey(ref)]: true };
    const rLocked = replay(lockedDoc, [m0, m1NoQuote], []);
    expect(rLocked.state.stats.characters[0].values.sw.value).toBe(10);
  });

  test("time-anchored config: mid-chat add, mid-chat max change, rename, remove, and deleting/swiping the anchor message", () => {
    // 1. Add field mid-chat after an earlier line -> earlier line must NOT count
    const docAdd = emptyDocument("chat1");
    docAdd.edits.push(
      edit("t1", null, -1, { op: "track_character", name: "Ada" }),
      edit("add_late", "m0", 0, { op: "add_field", id: "sw", label: "Swordplay", kind: "number", min: 0, max: 20, start: 5 })
    );
    const m0 = row(0, "Before field existed.", "stat: Ada | Swordplay +2");
    const m1 = row(1, "After field existed.", "stat: Ada | Swordplay +1");
    const resAdd = replay(docAdd, [m0, m1], []);
    expect(resAdd.state.stats.characters[0].values.sw.value).toBe(6);

    // Check 1a: Swipe anchor message m0 -> field still added after m0, so new swipe's m0 is still ignored and m1 still counts
    const m0Swiped = row(0, "Alt before field.", "stat: Ada | Swordplay +1", 1);
    const resSwiped = replay(resAdd, [m0Swiped, m1], []);
    expect(resSwiped.state.stats.characters[0].values.sw.value).toBe(6);

    // Check 1b: Delete anchor message m0 -> edit falls back before m1 (index -1), so field exists for m1 and m1 still counts!
    const resDelM0 = replay(resAdd, [m1], []);
    expect(resDelM0.state.stats.fields.some(f => f.id === "sw")).toBe(true);
    expect(resDelM0.state.stats.characters[0].values.sw.value).toBe(6);

    // Check 1c: Anchor at m1 in [m0, m1, m2], delete m1 -> falls back after m0 (before m2), so m0 still ignored and m2 still counts!
    const docMid = emptyDocument("chat1");
    docMid.edits.push(
      edit("t1", null, -1, { op: "track_character", name: "Ada" }),
      edit("add_mid", "m1", 1, { op: "add_field", id: "sw", label: "Swordplay", kind: "number", min: 0, max: 20, start: 5 })
    );
    const mm0 = row(0, "Turn 0.", "stat: Ada | Swordplay +2");
    const mm2 = row(2, "Turn 2.", "stat: Ada | Swordplay +1");
    const resDelM1 = replay(docMid, [mm0, mm2], []);
    expect(resDelM1.state.stats.characters[0].values.sw.value).toBe(6); // mm0 ignored, mm2 counted

    // 2. Change a max mid-chat
    const docMax = emptyDocument("chat1");
    docMax.edits.push(
      edit("t1", null, -1, { op: "track_character", name: "Ada" }),
      edit("f1", null, -1, { op: "add_field", id: "sw", label: "Swordplay", kind: "number", min: 0, max: 20, start: 10 }),
      edit("max1", "m0", 0, { op: "update_field", id: "sw", max: 13 })
    );
    const dm0 = row(0, "First gain.", "stat: Ada | Swordplay +2");
    const dm1 = row(1, "Second gain.", "stat: Ada | Swordplay +2");
    expect(replay(docMax, [dm0, dm1], []).state.stats.characters[0].values.sw.value).toBe(13);

    // 3. Rename then rebuild
    const docRen = emptyDocument("chat1");
    docRen.edits.push(
      edit("t1", null, -1, { op: "track_character", name: "Ada" }),
      edit("f1", null, -1, { op: "add_field", id: "sw", label: "Swordplay", kind: "number", min: 0, max: 20, start: 5 }),
      edit("ren1", "m0", 0, { op: "update_field", id: "sw", label: "Bladework" })
    );
    const resRen = replay(
      docRen,
      [row(0, "Old.", "stat: Ada | Swordplay +1"), row(1, "New.", "stat: Ada | Bladework +1"), row(2, "Alias.", "stat: Ada | Swordplay +1")],
      []
    );
    expect(resRen.state.stats.fields[0].label).toBe("Bladework");
    expect(resRen.state.stats.characters[0].values.sw.value).toBe(8);

    // 4. Remove then rebuild
    const docRem = emptyDocument("chat1");
    docRem.edits.push(
      edit("t1", null, -1, { op: "track_character", name: "Ada" }),
      edit("f1", null, -1, { op: "add_field", id: "sw", label: "Swordplay", kind: "number", min: 0, max: 20, start: 5 }),
      edit("f2", null, -1, { op: "add_field", id: "hp", label: "Health", kind: "number", min: 0, max: 20, start: 10 }),
      edit("rem1", "m0", 0, { op: "remove_field", id: "sw" })
    );
    const resRem = replay(
      docRem,
      [row(0, "Before.", "stat: Ada | Swordplay +1; Health -1"), row(1, "After.", "stat: Ada | Swordplay +2; Health -1")],
      []
    );
    expect(resRem.state.stats.fields.find(f => f.id === "sw")?.removed).toBe(true);
    expect(resRem.state.stats.characters[0].values.sw.value).toBe(6);
    expect(resRem.state.stats.characters[0].values.hp.value).toBe(8);
  });

  test("Part (b): prompt syntax line, continuity format, wording template, and Preview token estimates", () => {
    const doc = emptyDocument("chat1");
    // Off by default -> no stats prompt line or continuity
    expect(rulesMacro(doc)).not.toContain("stat: Name");
    expect(stateMacro(doc)).not.toContain("stats:");
    expect(statsMacro(doc)).toBe("");

    // Enable Stats
    doc.settings.apps.Stats = true;
    doc.settings.enabled.stats = true;
    doc.edits.push(
      edit("t1", null, -1, { op: "track_character", name: "Ada" }),
      edit("f1", null, -1, { op: "add_field", id: "lvl", label: "Level", kind: "number", min: 1, max: 20, start: 3 }),
      edit("f2", null, -1, { op: "add_field", id: "cls", label: "Class", kind: "text" }),
      edit("f3", null, -1, { op: "add_field", id: "old", label: "Retired", kind: "number", min: 0, max: 10, start: 2 }),
      edit("r3", null, -1, { op: "remove_field", id: "old" }),
      edit("v1", null, -1, { op: "set_value", name: "Ada", fieldId: "cls", value: "Northern Ranger of the Silver Pine" }, { name: "Ada", field: "cls" }),
    );
    const built = replay(doc, [], []);
    const rules = rulesMacro(built);
    expect(rules).toContain("stat: Name | Label +1; Label -1");
    expect(rules).toContain("Stats: change ONLY listed stat labels when the story shows it");
    expect(syntaxLine("stat: Name | Label +1; Label -1")).toBe(true);

    const cont = statsMacro(built);
    expect(cont).toContain("fields: Level");
    expect(cont).toContain("Ada: Level 3; Class Northern Ranger of the");
    expect(cont).not.toContain("Retired");
    expect(stateMacro(built)).toContain("stats:\n" + cont);
    expect(formatMacro(built)).toContain("stat: Name | Label +1; Label -1");

    // defaultWordingTemplate includes [Stats] section cleanly without leaking active stats data
    const tpl = defaultWordingTemplate(built);
    expect(tpl).toContain("[Stats]");
    expect(tpl).not.toContain("Northern Ranger");
    const blocks = parseWordingBlocks(tpl).blocks;
    expect(blocks.some(b => b.title === "Stats")).toBe(true);
  });

  test("per-field Send to AI: first 16 default on, 17th defaults off, turning on 17th blocked, mid-chat toggle preserves earlier replay, unsent AI line dropped with notice, survives rename/remove/swipe/delete/Undo", () => {
    const doc = emptyDocument("chat1");
    doc.settings.apps.Stats = true;
    doc.settings.enabled.stats = true;
    doc.edits.push(edit("t1", null, -1, { op: "track_character", name: "Ada" }));
    // Add 15 numeric + 1 text = 16 sent fields, plus 17th numeric field (defaults to sendToAI: false)
    for (let i = 0; i < 15; i++) {
      doc.edits.push(edit(`n${i}`, null, -1, { op: "add_field", id: `n_${i}`, label: `Stat ${i}`, kind: "number", min: 0, max: 20, start: 5 }));
    }
    doc.edits.push(edit("tx15", null, -1, { op: "add_field", id: "t_15", label: "Title", kind: "text" }));
    doc.edits.push(edit("n16", null, -1, { op: "add_field", id: "n_16", label: "Secret", kind: "number", min: 0, max: 20, start: 5 }));

    const base = replay(doc, [], []);
    expect(base.state.stats.fields.filter(f => !f.removed && f.sendToAI)).toHaveLength(STATS_MAX_SENT_FIELDS);
    expect(base.state.stats.fields.find(f => f.id === "t_15")?.sendToAI).toBe(true);
    expect(base.state.stats.fields.find(f => f.id === "n_16")?.sendToAI).toBe(false);

    // Continuity omits unsent field "Secret"
    expect(statsMacro(base)).toContain("Stat 0");
    expect(statsMacro(base)).not.toContain("Secret");

    // Turning on 17th field is blocked with clear message
    expect(() =>
      checkStatEditConstraints(base.state.stats, { op: "update_field", id: "n_16", sendToAI: true })
    ).toThrow(/Up to 16 fields can be sent to the AI/);

    // AI line for unsent field "Secret" is dropped with a notice
    const m0 = row(0, "Ada trained secretly.", "stat: Ada | Stat 0 +1; Secret +2");
    const afterM0 = replay(doc, [m0], []);
    expect(afterM0.state.stats.characters[0].values.n_0.value).toBe(6);
    expect(afterM0.state.stats.characters[0].values.n_16.value).toBe(5);
    expect(afterM0.notices.some(n => n.includes('unsent stat "Secret"'))).toBe(true);

    // Toggle Stat 0 OFF mid-chat (after m0): earlier m0 (+1 -> 6) MUST NOT change; m1 for Stat 0 is dropped with notice
    const docMidToggle = structuredClone(doc);
    docMidToggle.edits.push(edit("off0", "m0", 0, { op: "update_field", id: "n_0", sendToAI: false }));
    const m1 = row(1, "Ada trained again.", "stat: Ada | Stat 0 +1; Stat 1 +1");
    const afterM1 = replay(docMidToggle, [m0, m1], []);
    expect(afterM1.state.stats.characters[0].values.n_0.value).toBe(6); // m0 preserved, m1 dropped
    expect(afterM1.state.stats.characters[0].values.n_1.value).toBe(6);
    expect(afterM1.notices.some(n => n.includes('unsent stat "Stat 0"'))).toBe(true);

    // Rename Stat 0 -> Bladework preserves sendToAI: false across rebuild, swipe, delete
    const docRenamed = structuredClone(docMidToggle);
    docRenamed.edits.push(edit("ren0", "m1", 1, { op: "update_field", id: "n_0", label: "Bladework" }));
    const afterRen = replay(docRenamed, [m0, m1], []);
    expect(afterRen.state.stats.fields.find(f => f.id === "n_0")?.label).toBe("Bladework");
    expect(afterRen.state.stats.fields.find(f => f.id === "n_0")?.sendToAI).toBe(false);
    // Swipe m1 and delete m1 keep sendToAI: false intact
    expect(replay(docRenamed, [m0, row(1, "Alt.", "stat: Ada | Stat 1 +1", 1)], []).state.stats.fields.find(f => f.id === "n_0")?.sendToAI).toBe(false);
    expect(replay(docRenamed, [m0], []).state.stats.fields.find(f => f.id === "n_0")?.sendToAI).toBe(false);

    // Undo restores sendToAI toggle cleanly
    const beforeUndo = replay(doc, [m0], []);
    const afterToggle = structuredClone(beforeUndo);
    afterToggle.edits.push(edit("off0_u", "m0", 0, { op: "update_field", id: "n_0", sendToAI: false }));
    afterToggle.revision = 1;
    const undoRec = makeUndo(beforeUndo, afterToggle, "u1", "hist1", "Stats updated");
    expect(undoRec).toBeDefined();
    restoreUndo(afterToggle, undoRec!);
    const undone = replay(afterToggle, [m0], []);
    expect(undone.state.stats.fields.find(f => f.id === "n_0")?.sendToAI).toBe(true);

    // Live token estimate matches formatter output
    expect(estimateStatsTokens(base.state.stats)).toBe(Math.ceil(statsMacro(base).length / 4));
  });

  test("Part (c): Stats screen UI uses classes/variables only, reuses Send to AI and Updated classes, and is documented in STYLING.md", () => {
    const pv = readFileSync("src/phone-view.ts", "utf8");
    const start = pv.indexOf("private updatedBadge(): HTMLElement {");
    const end = pv.indexOf("private calendar(", start);
    expect(start).toBeGreaterThan(-1);
    expect(end).toBeGreaterThan(start);
    const statsFn = pv.slice(start, end);
    expect(statsFn).toContain("lpt-send-ai-toggle");
    expect(statsFn).toContain("lpt-send-ai-check");
    expect(statsFn).toContain("lpt-note-updated");
    expect(statsFn).toContain("estimateStatsTokens");
    expect(statsFn).not.toContain(".style.");
    expect(statsFn).not.toContain('setAttribute("style"');

    const styling = readFileSync("STYLING.md", "utf8");
    expect(styling).toContain("`--lpt-stats-step-size`");
    expect(styling).toContain("`.lpt-stats-stepper`");
  });

  test("Part (d): Sidebar/App Store wiring, Stats-off Preview byte-identical, old preset/chat compatibility, and no-macros build gating", () => {
    // Sidebar has Stats title and hint under What to track, off by default
    const sidebar = readFileSync("src/sidebar.ts", "utf8");
    expect(sidebar).toContain('stats:"Character stats"');
    expect(sidebar).toContain('stats:"Numeric stat deltas for tracked characters only; text fields are user-only."');
    expect(defaults().apps.Stats).toBe(false);

    // Populated Stats chat with Stats turned OFF -> prompt lines & continuity vanish completely
    const clean = replay(emptyDocument("chat1"), [row(0, "They met at the cafe.", "loc: Cafe\npresent: Ada\nc: Ada | mood=calm")], []);
    const populatedOff = structuredClone(clean);
    populatedOff.edits.push(
      edit("t1", null, -1, { op: "track_character", name: "Ada" }),
      edit("f1", null, -1, { op: "add_field", id: "sw", label: "Swordplay", kind: "number", min: 0, max: 20, start: 10 }),
    );
    const replayedOff = replay(populatedOff, [row(0, "They met at the cafe.", "loc: Cafe\npresent: Ada\nc: Ada | mood=calm\nstat: Ada | Swordplay +1")], []);
    expect(replayedOff.settings.apps.Stats).toBe(false);
    expect(statsMacro(replayedOff)).toBe("");
    expect(stateMacro(replayedOff)).toBe(stateMacro(clean));
    expect(rulesMacro(replayedOff)).toBe(rulesMacro(clean));
    expect(formatMacro(replayedOff)).toBe(formatMacro(clean));
    // Custom wording built from defaultWordingTemplate() also strips [Stats] completely when Stats is off
    const tpl = defaultWordingTemplate(replayedOff);
    expect(tpl).toContain("[Stats]");
    expect(formatMacro(replayedOff, tpl)).toBe(formatMacro(clean, tpl));
    expect(formatMacro(replayedOff, tpl)).not.toContain("stat: Name");
    expect(formatMacro(replayedOff, tpl)).not.toContain("Stats:");
    expect(formatMacro(replayedOff, tpl)).not.toContain("Swordplay");

    // Old saved chat without Stats keys opens and replays existing Scene/Contacts unchanged
    const legacyRaw = JSON.parse(JSON.stringify(clean));
    delete legacyRaw.state.stats;
    delete legacyRaw.settings.apps.Stats;
    delete legacyRaw.settings.enabled.stats;
    const loadedOld = readDocument(JSON.stringify(legacyRaw), "chat1");
    const replayedOld = replay(loadedOld, [row(0, "They met at the cafe.", "loc: Cafe\npresent: Ada\nc: Ada | mood=calm")], []);
    expect(replayedOld.state.scene.location?.value).toEqual({ name: "Cafe", wider: [] });
    expect(replayedOld.state.contacts.find(c => c.name === "Ada")?.fields.mood?.value).toBe("calm");
    expect(replayedOld.state.stats).toEqual({ fields: [], characters: [] });
    expect(formatMacro(replayedOld)).toBe(formatMacro(clean));

    // Built dist/backend-no-macros.js contains Stats wording/gating and never registers prompt macros
    const noMacrosBundle = readFileSync("dist/backend-no-macros.js", "utf8");
    expect(noMacrosBundle).toContain("Stats: change ONLY listed stat labels");
    expect(noMacrosBundle).toContain("if (s.enabled.stats)");
  });
});

  test("Romance, Survival, and custom Stats presets work and persist per user", async () => {
    const rows = [row(0, "They met at camp.", "")];
    const makeStatsDoc = (preset: "romance" | "survival", spec: typeof ROMANCE_STARTER_SPEC) => {
      const doc = emptyDocument("chat1");
      doc.settings.apps.Stats = true;
      doc.settings.enabled.stats = true;
      doc.edits.push(edit(`st-${preset}`, "m0", 0, {
        op: "apply_starter",
        preset,
        fields: spec.map((f, i) => ({ id: `${preset}${i}`, ...f })),
      }));
      return replay(doc, rows, []);
    };
    const s1 = makeStatsDoc("romance", ROMANCE_STARTER_SPEC);
    expect(s1.state.stats?.fields.map(f => f.label)).toEqual(["Affection", "Trust", "Tension", "Chemistry", "Comfort"]);

    const s2 = makeStatsDoc("survival", SURVIVAL_STARTER_SPEC);
    expect(s2.state.stats?.fields.map(f => f.label)).toEqual(["Health", "Hunger", "Thirst", "Stamina", "Warmth", "Morale"]);

    const mem = new Map<string, unknown>();
    const store = new PersonalStore({
      read: async u => mem.get(u),
      write: async (u, v) => { mem.set(u, structuredClone(v)); },
      warn: () => {},
    });
    let p = await store.read("u1");
    expect(p.statsPresets).toEqual([]);
    p = await store.update("u1", p.revision, {
      kind: "stats_preset_save",
      name: "Cozy Cafe",
      fields: [{ label: "Energy", kind: "number", min: 0, max: 100, start: 80 }, { label: "Role", kind: "text" }],
    });
    expect(p.statsPresets).toHaveLength(1);
    expect(p.statsPresets[0].name).toBe("Cozy Cafe");
    const pid = p.statsPresets[0].id;
    p = await store.update("u1", p.revision, { kind: "stats_preset_rename", id: pid, name: "Cozy Bakery" });
    expect(p.statsPresets[0].name).toBe("Cozy Bakery");
    p = await store.update("u1", p.revision, { kind: "stats_preset_delete", id: pid });
    expect(p.statsPresets).toEqual([]);
  });

test("manual updates save cleanly without story-changed conflict after AI stat updates", async () => {
  const { PhoneStore } = await import("../src/phone-store");
  let saved = "";
  const rows = [
    {
      id: "m1",
      chat_id: "chat-stats-save",
      index_in_chat: 0,
      role: "assistant" as const,
      swipe_id: 0,
      content: 'Dasha smiles warmly.\n<phone-state>\nlocation: Hallway\npresent: Dasha\ncontact: Dasha | mood: warm\nstat: Dasha | Affection +3\n</phone-state>',
    },
  ];
  const store = new PhoneStore({
    authorize: async () => true,
    read: async () => saved,
    write: async (_id, data) => { saved = data; },
    history: async () => rows,
    player: async () => "Natasha",
  });
  let doc = await store.sync("u1", "chat-stats-save");
  doc = await store.update("u1", "chat-stats-save", doc.revision, { trackingEnabled: true });
  doc = await store.sync("u1", "chat-stats-save");
  doc = await store.update("u1", "chat-stats-save", doc.revision, {
    settings: { apps: { Stats: true }, enabled: { stats: true } },
    edit: { target: "stat", value: { op: "add_field", id: "f1", label: "Affection", kind: "number", min: 0, max: 100, start: 20, sendToAI: true } },
  });
  doc = await store.update("u1", "chat-stats-save", doc.revision, {
    edit: { target: "stat", value: { op: "track_character", name: "Dasha" } },
  });
  // Re-sync so accepted[] persists the AI stat patch into saved JSON
  store.invalidate("chat-stats-save");
  doc = await store.sync("u1", "chat-stats-save");
  expect(doc.accepted.some(e => (e.patch.stats?.length ?? 0) > 0)).toBe(true);
  // Now perform an unrelated manual contact edit; previously readDocument dropped patch.stats causing permanent "The story changed." conflict
  const after = await store.update("u1", "chat-stats-save", doc.revision, {
    contactInfo: { name: "Dasha", kind: "Main" },
  });
  expect(after.revision).toBe(doc.revision + 1);
});
