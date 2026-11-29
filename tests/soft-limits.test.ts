import { describe, expect, test } from "bun:test";
import { BADGE_MAX_VISIBLE, partitionBadges, splitBadgeItems } from "../src/contact-badges";
import { replay, type StoryRow } from "../src/engine";
import { emptyDocument } from "../src/model";
import { defaultWordingTemplate, formatMacro, trackerInstructions } from "../src/phone-macros";
import { parseExpanded } from "../src/schema";

const row = (index: number, block: string): StoryRow => ({
  id: `m${index}`,
  chat_id: "a",
  index_in_chat: index,
  role: "assistant",
  content: `Story text.\n<phone-state>\n${block}\n</phone-state>`,
  swipe_id: 0,
  swipe_dates: [],
});

describe("Step 3: Shorter tags soft limits vs hard validation limits", () => {
  test("prompt instructions and default wording template use semicolon syntax and soft limits", () => {
    const doc = emptyDocument("sample");
    doc.trackingEnabled = true;
    const instructions = trackerInstructions(doc).join("\n");
    const formatted = formatMacro(doc);
    const template = defaultWordingTemplate(doc);

    expect(instructions).toContain("roles=role; role");
    expect(instructions).toContain("phys=state; state");
    expect(instructions).toContain("mood=mood; mood");
    expect(instructions).toContain("Tag fields (roles/phys/mood): <=3 \"; \"-separated items, <=4w each (mood <=3w).");
    expect(instructions).toContain("mood <=3w");
    expect(formatted).toContain("phys=state; state");
    expect(template).toContain("Tag fields (roles/phys/mood): <=3 \"; \"-separated items, <=4w each (mood <=3w).");
    expect(template).toContain("mood <=3w");
  });

  test("values over the soft limit but within hard limits still replay cleanly and paginate via +N", () => {
    const sixRoles = "RSOA Major; Garrison Commander; Veteran Scout; Field Medic; Quartermaster; Signal Officer";
    // 10 words total (over soft limit of 3 items x 3 words, within 12-word hard limit)
    const longMood = "deeply uneasy; barely holding back anger; exhausted from watching; wary";
    // 11 words total (within 12-word hard limit)
    const longPhys = "bruised left shoulder; bandaged forearm; dry cracked lips; limping badly; feverish";

    const rows = [row(0, `present: Graham\nc: Graham | roles=${sixRoles} | mood=${longMood} | phys=${longPhys}`)];
    const replayed = replay(emptyDocument("a"), rows, []);
    const g = replayed.state.contacts.find(c => c.name === "Graham")!;

    expect(g.fields.roles?.value).toHaveLength(6);
    expect(g.fields.mood?.value).toBe(longMood);
    expect(g.fields.physical?.value).toBe(longPhys);

    // Display-only badge pagination shows first 4 + "+N" instead of dropping the line
    const roleBadges = partitionBadges(splitBadgeItems("roles", g.fields.roles?.value as string[]), false);
    expect(roleBadges.visible).toHaveLength(BADGE_MAX_VISIBLE);
    expect(roleBadges.hiddenCount).toBe(2);

    const physBadges = partitionBadges(splitBadgeItems("physical", g.fields.physical?.value as string), false);
    expect(physBadges.visible).toHaveLength(BADGE_MAX_VISIBLE);
    expect(physBadges.hiddenCount).toBe(1);
  });

  test("hard validation limits remain unchanged (12 words for mood/phys, 13 words rejected)", () => {
    const twelve = Array(12).fill("word").join(" ");
    const thirteen = Array(13).fill("word").join(" ");
    expect(parseExpanded(`c: Graham | mood=${twelve}`)).not.toBeNull();
    expect(parseExpanded(`c: Graham | mood=${thirteen}`)).toBeNull();
    expect(parseExpanded(`c: Graham | phys=${twelve}`)).not.toBeNull();
    expect(parseExpanded(`c: Graham | phys=${thirteen}`)).toBeNull();
  });
});
