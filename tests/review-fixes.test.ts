import { test, expect } from "bun:test";
import { emptyDocument, defaults } from "../src/model";
import { emptyContactInfo } from "../src/contact-info";
import { replay } from "../src/engine";
import { trimPhoneHistory } from "../src/retention";
import { defaultWordingTemplate, formatMacro, rulesMacro } from "../src/phone-macros";
import { parseExpanded } from "../src/schema";
import { PhoneStore } from "../src/phone-store";

test("trimPhoneHistory preserves admitted phone-text tags matched by phone number or alias", () => {
  const base = emptyDocument("c1");
  base.trackingEnabled = true;
  base.contactInfo = { ada: { ...emptyContactInfo("Ada"), phone: "555-0123", aliases: ["Station"] } };
  const rows = [
    { id: "m1", chat_id: "c1", index_in_chat: 0, role: "assistant" as const, swipe_id: 0, content: 'Ada texted. <phone-text from="555-0123" to="Player">Meet at dusk.</phone-text>' },
    { id: "m2", chat_id: "c1", index_in_chat: 1, role: "user" as const, name: "Player", swipe_id: 0, content: '<phone-text from="Player" to="555-0123">On my way.</phone-text>' },
  ];
  const doc = replay(base, rows, ["Player"]);
  expect(doc.state.messages).toHaveLength(2);
  const prompt = rows.map(r => ({ role: r.role, content: r.content, __isChatHistory: true as const, sourceMessageId: r.id, sourceIndexInChat: r.index_in_chat }));
  const trimmed = trimPhoneHistory(prompt, { ...defaults(), keepTexts: 3 }, doc);
  expect(String(trimmed[0].content)).toContain('<phone-text from="555-0123" to="Player">Meet at dusk.</phone-text>');
  expect(String(trimmed[1].content)).toContain('<phone-text from="Player" to="555-0123">On my way.</phone-text>');
});

test("defaultWordingTemplate does not leak active chat calendar events", () => {
  const doc = emptyDocument("c1");
  doc.trackingEnabled = true;
  doc.settings.apps.Calendar = true;
  doc.state.calendar = [{ name: "Secret Station Meeting", date: "Friday", time: "7 PM", alarm: true, completed: false, at: { id: "m1", index: 0, variant: "0" }, by: "ai", updated: false }];
  const template = defaultWordingTemplate(doc);
  expect(template).not.toContain("Secret Station Meeting");
});

test("PhoneStore.update preserves character-card contact projection (Main tag and matchHint)", async () => {
  let saved = "";
  const store = new PhoneStore({
    authorize: async () => true,
    read: async () => saved,
    write: async (_chat, data) => { saved = data; },
    history: async () => [],
    player: async () => "Player",
    names: async () => ["Ada Vance"],
  });
  let doc = await store.update("u1", "c1", 0, { trackingEnabled: true });
  doc = await store.update("u1", "c1", doc.revision, { edit: { target: "contact", name: "Ada Vance", value: { mood: "Calm" } } });
  expect(doc.state.contacts.find(c => c.name === "Ada Vance")?.info?.kind).toBe("Main");
  doc = await store.update("u1", "c1", doc.revision, { edit: { target: "contact", name: "Ada", value: { mood: "Alert" } } });
  const partial = doc.state.contacts.find(c => c.name === "Ada");
  expect(partial?.matchHint).toContain("Ada Vance");
});

test("parseShorthand keeps multiple distinct calls or transactions for the same caller/item in one block", () => {
  const patch = parseExpanded("call: Ada | missed | 8:00 PM\ncall: Ada | in | 8:05 PM\ntx: Coffee | -$5 | 9 AM\ntx: Coffee | -$5 | 3 PM");
  expect(patch?.calls).toHaveLength(2);
  expect(patch?.transactions).toHaveLength(2);
});

import { parseWordingBlocks, serializeWordingBlocks } from "../src/wording";

test("parseWordingBlocks splits template into locked section blocks and round-trips cleanly", () => {
  const doc = emptyDocument("c1");
  doc.trackingEnabled = true;
  const template = defaultWordingTemplate(doc);
  const parsed = parseWordingBlocks(template);
  expect(parsed.preamble).toContain("[[phone_syntax]]");
  expect(parsed.blocks.some(b => b.title === "General")).toBe(true);
  expect(parsed.blocks.some(b => b.title === "Contacts")).toBe(true);
  const rebuilt = serializeWordingBlocks(parsed.preamble, parsed.blocks);
  expect(rebuilt).toContain("[[phone_syntax]]");
  expect(parseWordingBlocks(rebuilt).blocks).toEqual(parsed.blocks);
  expect(parsed.blocks.find(b => b.title === "Notes")?.body).toContain("Notes tracks key story memory");
  expect(parsed.blocks.find(b => b.title === "Contacts")?.body).not.toContain("Notes tracks key story memory");
});


test("Notes instructions survive Contacts being removed from a custom wording",()=>{
 const d=emptyDocument("wording-regression");d.trackingEnabled=true;
 const wording=defaultWordingTemplate(d);d.settings.apps.Contacts=false;
 const text=rulesMacro(d,wording);expect(text).toContain("Notes tracks key story memory");expect(text).not.toContain("Contacts tracks named or recurring characters");
});

test("reordering wording blocks changes section order in formatMacro and rulesMacro", () => {
  const doc = emptyDocument("c-order");
  doc.settings.apps.Calendar = true;
  doc.settings.enabled.calendar = true;
  const base = defaultWordingTemplate(doc);
  const parsed = parseWordingBlocks(base);
  const calIdx = parsed.blocks.findIndex(b => b.title === "Calendar");
  const sceneIdx = parsed.blocks.findIndex(b => b.title === "Scene");
  expect(calIdx).toBeGreaterThan(sceneIdx);
  const reordered = [...parsed.blocks];
  const [cal] = reordered.splice(calIdx, 1);
  reordered.splice(sceneIdx, 0, cal);
  const custom = serializeWordingBlocks(parsed.preamble, reordered);
  const rendered = formatMacro(doc, custom);
  expect(rendered.indexOf("Calendar tracks")).toBeGreaterThan(-1);
  expect(rendered.indexOf("Scene tracks")).toBeGreaterThan(-1);
  expect(rendered.indexOf("Calendar tracks")).toBeLessThan(rendered.indexOf("Scene tracks"));
});
