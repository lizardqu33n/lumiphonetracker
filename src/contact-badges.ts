import { cleanStoredText } from "./shared";

export type BadgeField = "roles" | "physical" | "mood" | "worn" | "removed" | "appearance";

export const BADGE_MAX_VISIBLE = 4;

const COMMA_SPLIT_FIELDS = new Set<BadgeField>(["roles", "mood", "physical"]);
const SEMI_SPLIT = /[;；\u061b]+/u;
const SEMI_AND_COMMA_SPLIT = /[;；\u061b,，、\u060c]+/u;

/**
 * Display-only splitter for list-like contact fields.
 * Never mutates stored data or manual-edit values.
 */
export function splitBadgeItems(field: BadgeField, raw: string | readonly string[] | undefined): string[] {
  if (raw === undefined) return [];
  const sources = Array.isArray(raw) ? raw : [raw];
  const pattern = COMMA_SPLIT_FIELDS.has(field) ? SEMI_AND_COMMA_SPLIT : SEMI_SPLIT;
  const seen = new Set<string>();
  const out: string[] = [];
  for (const entry of sources) {
    if (typeof entry !== "string") continue;
    const cleaned = cleanStoredText(entry);
    if (!cleaned) continue;
    for (const part of cleaned.split(pattern)) {
      const item = part.trim();
      if (!item) continue;
      const key = item.normalize("NFKC").toLocaleLowerCase("en-US");
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(item);
    }
  }
  return out;
}

export function partitionBadges(
  items: readonly string[],
  expanded = false,
  limit = BADGE_MAX_VISIBLE,
): { visible: string[]; hiddenCount: number } {
  if (expanded || items.length <= limit) return { visible: [...items], hiddenCount: 0 };
  return { visible: items.slice(0, limit), hiddenCount: items.length - limit };
}
