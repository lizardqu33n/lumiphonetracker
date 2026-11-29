import { describe, expect, test } from "bun:test";
import { BADGE_MAX_VISIBLE, partitionBadges, splitBadgeItems } from "../src/contact-badges";

describe("Step 2: Contact badges (display only)", () => {
  test("handles empty lists and separator-only strings", () => {
    expect(splitBadgeItems("roles", [])).toEqual([]);
    expect(splitBadgeItems("mood", "")).toEqual([]);
    expect(splitBadgeItems("physical", " ; , ; ")).toEqual([]);
    expect(splitBadgeItems("worn", undefined)).toEqual([]);
    expect(partitionBadges([])).toEqual({ visible: [], hiddenCount: 0 });
  });

  test("deduplicates items case-insensitively while preserving first-seen casing", () => {
    expect(splitBadgeItems("roles", ["Officer", "officer", "Medic; OFFICER", "Scout"])).toEqual([
      "Officer",
      "Medic",
      "Scout",
    ]);
    expect(splitBadgeItems("mood", "calm, Calm; guarded, GUARDED")).toEqual(["calm", "guarded"]);
  });

  test("splits on semicolon always, and commas only for roles, mood, and physical", () => {
    expect(splitBadgeItems("roles", "RSOA Major, Quartermaster; Veteran")).toEqual([
      "RSOA Major",
      "Quartermaster",
      "Veteran",
    ]);
    expect(splitBadgeItems("mood", "tense, watchful; weary")).toEqual(["tense", "watchful", "weary"]);
    expect(splitBadgeItems("physical", "bruised ribs, tired; limping")).toEqual([
      "bruised ribs",
      "tired",
      "limping",
    ]);
    // Attire (worn / removed) splits on semicolon only, keeping internal commas intact
    expect(splitBadgeItems("worn", ["heavy wool coat, mud-stained", "leather boots; brass badge"])).toEqual([
      "heavy wool coat, mud-stained",
      "leather boots",
      "brass badge",
    ]);
    expect(splitBadgeItems("removed", ["scarf, damp; gloves"])).toEqual(["scarf, damp", "gloves"]);
  });

  test("preserves a 12-word phrase and a very long single token without truncation or error", () => {
    const twelveWords = "slowly recovering from an old shoulder wound after last winter's border skirmish";
    expect(twelveWords.split(/\s+/).length).toBe(12);
    expect(splitBadgeItems("physical", twelveWords)).toEqual([twelveWords]);

    const longToken = "supercalifragilisticexpialidocious".repeat(3);
    expect(splitBadgeItems("roles", [longToken])).toEqual([longToken]);
  });

  test("handles non-Latin text and fullwidth/ideographic separators cleanly", () => {
    expect(splitBadgeItems("roles", "司令官、軍医；斥候")).toEqual(["司令官", "軍医", "斥候"]);
    expect(splitBadgeItems("mood", "落ち着いている，警戒中；疲れ気味")).toEqual([
      "落ち着いている",
      "警戒中",
      "疲れ気味",
    ]);
    expect(splitBadgeItems("physical", "مصاب، متعب؛ قلق")).toEqual(["مصاب", "متعب", "قلق"]);
    expect(splitBadgeItems("worn", "черное пальто, поношенное；сапоги")).toEqual([
      "черное пальто, поношенное",
      "сапоги",
    ]);
  });

  test("caps visible badges at 4 with +N hidden count and expands inline", () => {
    expect(BADGE_MAX_VISIBLE).toBe(4);
    const items = ["one", "two", "three", "four", "five", "six"];
    expect(partitionBadges(items, false)).toEqual({
      visible: ["one", "two", "three", "four"],
      hiddenCount: 2,
    });
    expect(partitionBadges(items, true)).toEqual({
      visible: items,
      hiddenCount: 0,
    });
  });

  test("does not mutate stored arrays", () => {
    const stored = ["RSOA Major~ inferred", "Officer, Medic"];
    const copy = [...stored];
    const result = splitBadgeItems("roles", stored);
    expect(result).toEqual(["RSOA Major", "Officer", "Medic"]);
    expect(stored).toEqual(copy);
  });
});
