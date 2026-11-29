export const normalSpaces = (text: string): string => text.replaceAll("\u2800", " ");

export const EXTENSION_NAME = "Lumi Phone Tracker";
export const BUILD_STEP = 6;
export const TRACKER_TAG = "phone-state";
export const TEXT_TAG = "phone-text";

export const TRACKER_FIELDS = ["location", "time", "present", "details", "weather", "notes"] as const;
export type TrackerField = typeof TRACKER_FIELDS[number];
export type TrackerPatch = Partial<{
  location: string;
  time: string;
  present: string[];
  details: string;
  weather: string;
  notes: string[];
}>;
export type ItemSwitches = Record<TrackerField | "messages", boolean>;
export const DEFAULT_ITEMS: Readonly<ItemSwitches> = Object.freeze({
  location: true, time: true, present: true, details: true,
  weather: true, notes: true, messages: true,
});

export function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function enabledPatch(patch: TrackerPatch, items: ItemSwitches): TrackerPatch {
  return Object.fromEntries(Object.entries(patch).filter(([key]) => items[key as TrackerField]));
}

export function stripInferredMarker(text: string): { text: string; inferred: boolean } {
  const cleaned = text.replace(/\s*~\s*inferred\b/giu, "").trim();
  return { text: cleaned, inferred: cleaned !== text.trim() };
}

export const cleanStoredText = (text: string): string => stripInferredMarker(text).text;
export function cleanStoredValue(
  value: string | string[] | { name: string; wider: string[] } | { worn: string[]; removed: string[] },
  mode: "macro" | "ui" = "ui",
): string {
  if (typeof value === "string") return cleanStoredText(value);
  if (Array.isArray(value)) {
    const items = value.map(cleanStoredText).filter(Boolean);
    return items.join(mode === "macro" ? " / " : "\n");
  }
  if ("name" in value) {
    if (mode === "macro") return [cleanStoredText(value.name), ...value.wider.map(cleanStoredText).filter(Boolean)].join(", ");
    return cleanStoredText(value.name);
  }
  const worn = value.worn.map(cleanStoredText).filter(Boolean);
  const removed = value.removed.map(cleanStoredText).filter(Boolean);
  if (mode === "macro") return `Worn: ${worn.join(" / ") || "none"}; Removed: ${removed.join(" / ") || "none"}`;
  return worn.join("\n");
}
