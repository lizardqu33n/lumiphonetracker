import { canonicalContact } from "./contact-merge";
import { fieldAllows } from "./field-protection";
import { normalize, type Document, type ManualEdit, type Origin, type State } from "./model";
import { isRecord, normalSpaces } from "./shared";

export const STATS_MAX_CHARACTERS = 4;
export const STATS_MAX_FIELDS = 40;
export const STATS_MAX_SENT_FIELDS = 16;
export const STATS_MAX_LABEL_LENGTH = 24;
export const STATS_MAX_DELTA = 2;
export const STATS_MAX_CHANGES_PER_CHAR = 5;
export const STATS_MAX_NOTICES_PER_REPLY = 3;
export const STATS_DEFAULT_MIN = 0;
export const STATS_DEFAULT_MAX = 20;
export const STATS_DEFAULT_START = 0;
export const STATS_MIN_BOUND = -999999;
export const STATS_MAX_BOUND = 999999;

export type StatKind = "number" | "text";

export interface StatField {
  id: string;
  label: string;
  kind: StatKind;
  min?: number;
  max?: number;
  start?: number;
  sendToAI: boolean;
  aliases: string[];
  removed?: boolean;
}

export interface StatValue {
  value: number | string;
  by: "ai" | "user";
  at: Origin;
  updated: boolean;
}

export interface StatCharacter {
  name: string;
  values: Record<string, StatValue>;
}

export interface StatsState {
  fields: StatField[];
  characters: StatCharacter[];
}

export interface StatDeltaItem {
  label: string;
  delta: number;
}

export interface StatPatch {
  name: string;
  changes: StatDeltaItem[];
  overflow?: number;
  droppedDeltas?: string[];
  evidence?: string;
}

export type StatEditAction =
  | { op: "add_field"; id: string; label: string; kind: StatKind; min?: number; max?: number; start?: number; sendToAI?: boolean }
  | { op: "apply_starter"; preset: "dnd" | "romance" | "survival" | "custom"; fields: Array<{ id: string; label: string; kind: StatKind; min?: number; max?: number; start?: number; sendToAI?: boolean }> }
  | { op: "update_field"; id: string; label?: string; min?: number; max?: number; start?: number; sendToAI?: boolean }
  | { op: "remove_field"; id: string }
  | { op: "reorder_fields"; order: string[] }
  | { op: "track_character"; name: string }
  | { op: "untrack_character"; name: string }
  | { op: "set_value"; name: string; fieldId: string; value: number | string };

export interface StarterFieldSpec {
  label: string;
  kind: StatKind;
  min?: number;
  max?: number;
  start?: number;
  sendToAI?: boolean;
}

export const DND_STARTER_SPEC: ReadonlyArray<{ label: string; kind: "number"; min: number; max: number; start: number }> = [
  { label: "Level", kind: "number", min: 1, max: 20, start: 1 },
  { label: "Strength", kind: "number", min: 1, max: 20, start: 10 },
  { label: "Dexterity", kind: "number", min: 1, max: 20, start: 10 },
  { label: "Constitution", kind: "number", min: 1, max: 20, start: 10 },
  { label: "Intelligence", kind: "number", min: 1, max: 20, start: 10 },
  { label: "Wisdom", kind: "number", min: 1, max: 20, start: 10 },
  { label: "Charisma", kind: "number", min: 1, max: 20, start: 10 },
];

export const ROMANCE_STARTER_SPEC: ReadonlyArray<{ label: string; kind: "number"; min: number; max: number; start: number }> = [
  { label: "Affection", kind: "number", min: 0, max: 100, start: 20 },
  { label: "Trust", kind: "number", min: 0, max: 100, start: 25 },
  { label: "Tension", kind: "number", min: 0, max: 100, start: 10 },
  { label: "Chemistry", kind: "number", min: 0, max: 100, start: 25 },
  { label: "Comfort", kind: "number", min: 0, max: 100, start: 30 },
];

export const SURVIVAL_STARTER_SPEC: ReadonlyArray<{ label: string; kind: "number"; min: number; max: number; start: number }> = [
  { label: "Health", kind: "number", min: 0, max: 100, start: 100 },
  { label: "Hunger", kind: "number", min: 0, max: 100, start: 100 },
  { label: "Thirst", kind: "number", min: 0, max: 100, start: 100 },
  { label: "Stamina", kind: "number", min: 0, max: 100, start: 100 },
  { label: "Warmth", kind: "number", min: 0, max: 100, start: 80 },
  { label: "Morale", kind: "number", min: 0, max: 100, start: 75 },
];

export const STATS_STARTERS: ReadonlyArray<{ id: "dnd" | "romance" | "survival"; name: string; fields: ReadonlyArray<StarterFieldSpec> }> = [
  { id: "dnd", name: "D&D-style", fields: DND_STARTER_SPEC },
  { id: "romance", name: "Visual novel / Romance", fields: ROMANCE_STARTER_SPEC },
  { id: "survival", name: "Survival", fields: SURVIVAL_STARTER_SPEC },
];

export const emptyStatsState = (): StatsState => ({ fields: [], characters: [] });

const FIELD_ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
const SUFFIX_START = /(?:\s+~\s+|\s*~\s*(?=inferred(?:\s|$|~)|"))/iu;

function safeLabel(raw: unknown, max = STATS_MAX_LABEL_LENGTH): string {
  if (typeof raw !== "string") throw new Error("Invalid stat label");
  const clean = normalSpaces(raw).trim();
  if (!clean || clean.length > max || /[\r\n\u0000<;|]/.test(clean)) throw new Error("Invalid stat label");
  return clean;
}

function safeName(raw: unknown): string {
  if (typeof raw !== "string") throw new Error("Invalid character name");
  const clean = normalSpaces(raw).trim();
  if (!clean || clean.length > 100 || /[\r\n\u0000<;]/.test(clean) || clean.includes(" | ")) throw new Error("Invalid character name");
  return clean;
}

function safeId(raw: unknown): string {
  if (typeof raw !== "string" || !FIELD_ID_RE.test(raw)) throw new Error("Invalid stat field id");
  return raw;
}

function safeInt(raw: unknown, fallback: number): number {
  const n = raw === undefined ? fallback : raw;
  if (typeof n !== "number" || !Number.isSafeInteger(n) || n < STATS_MIN_BOUND || n > STATS_MAX_BOUND) {
    throw new Error("Invalid stat number");
  }
  return n;
}

export function clampStat(value: number, field: Pick<StatField, "min" | "max">): number {
  const min = field.min ?? STATS_DEFAULT_MIN;
  const max = field.max ?? STATS_DEFAULT_MAX;
  return Math.max(min, Math.min(max, Math.round(value)));
}

function readQuotedSuffix(raw: string, start: number): { quote: string; next: number } {
  let i = start + 1;
  while (i < raw.length) {
    if (raw[i] === "\\") { i += 2; continue; }
    if (raw[i] === '"') {
      const q: unknown = JSON.parse(raw.slice(start, i + 1));
      if (typeof q !== "string" || q.length < 3 || q.length > 800 || /[\r\n<\u0000]/u.test(q) || q.includes(" | ")) {
        throw new Error("Invalid stat quote");
      }
      return { quote: q, next: i + 1 };
    }
    i++;
  }
  throw new Error("Invalid stat quote");
}

function stripStatSuffix(raw: string): { body: string; evidence?: string } {
  const hit = SUFFIX_START.exec(raw);
  if (!hit) return { body: raw.trim() };
  const body = raw.slice(0, hit.index).trim();
  let pos = hit.index + hit[0].length;
  let evidence: string | undefined;
  while (pos < raw.length) {
    while (pos < raw.length && /\s/u.test(raw[pos])) pos++;
    const rest = raw.slice(pos);
    if (/^inferred(?=\s|$|~)/iu.test(rest)) throw new Error("Stats cannot be inferred");
    if (raw[pos] === '"') {
      if (evidence !== undefined) throw new Error("Duplicate stat quote");
      const parsed = readQuotedSuffix(raw, pos);
      evidence = parsed.quote;
      pos = parsed.next;
    } else {
      throw new Error("Invalid stat suffix");
    }
    while (pos < raw.length && /\s/u.test(raw[pos])) pos++;
    if (pos < raw.length) {
      if (raw[pos] !== "~") throw new Error("Invalid stat suffix");
      pos++;
    }
  }
  return { body, ...(evidence ? { evidence } : {}) };
}

export function parseStatLine(raw: string): { patch: StatPatch; dropped: number } {
  const { body, evidence } = stripStatSuffix(raw);
  const parts = body.split(" | ");
  if (parts.length !== 2) throw new Error("Invalid stat line");
  const name = safeName(parts[0]);
  const rawItems = normalSpaces(parts[1]).split(/;\s*/u).map(s => s.trim()).filter(Boolean);
  if (!rawItems.length) throw new Error("Empty stat changes");
  const changes: StatDeltaItem[] = [];
  const droppedDeltas: string[] = [];
  let dropped = 0;
  let overflow = 0;
  for (const item of rawItems) {
    const match = item.match(/^(.+?)\s*([+-])\s*(\d+)$/);
    if (!match) { dropped++; continue; }
    let label: string;
    try { label = safeLabel(match[1], 60); } catch { dropped++; continue; }
    const magnitude = Number(match[3]);
    if (!Number.isSafeInteger(magnitude) || magnitude < 1) { dropped++; continue; }
    if (magnitude > STATS_MAX_DELTA) {
      dropped++;
      if (droppedDeltas.length < 10) droppedDeltas.push(`${label} ${match[2]}${magnitude}`);
      continue;
    }
    const delta = match[2] === "-" ? -magnitude : magnitude;
    if (changes.length < STATS_MAX_CHANGES_PER_CHAR) {
      changes.push({ label, delta });
    } else {
      overflow++;
    }
  }
  if (!changes.length && !droppedDeltas.length) throw new Error("No valid stat changes");
  return {
    patch: {
      name,
      changes,
      ...(overflow > 0 ? { overflow } : {}),
      ...(droppedDeltas.length ? { droppedDeltas } : {}),
      ...(evidence ? { evidence } : {}),
    },
    dropped,
  };
}

export function validateStatPatch(raw: unknown): StatPatch {
  if (!isRecord(raw)) throw new Error("Invalid stat patch");
  for (const k of Object.keys(raw)) {
    if (!["name", "changes", "overflow", "droppedDeltas", "evidence"].includes(k)) throw new Error("Invalid stat patch key");
  }
  const name = safeName(raw.name);
  if (!Array.isArray(raw.changes) || raw.changes.length > STATS_MAX_CHANGES_PER_CHAR) {
    throw new Error("Invalid stat changes");
  }
  const changes: StatDeltaItem[] = [];
  for (const item of raw.changes) {
    if (!isRecord(item)) throw new Error("Invalid stat change");
    const label = safeLabel(item.label, 60);
    const delta = item.delta;
    if (typeof delta !== "number" || !Number.isSafeInteger(delta) || delta === 0 || Math.abs(delta) > STATS_MAX_DELTA) {
      throw new Error("Invalid stat delta");
    }
    changes.push({ label, delta });
  }
  let droppedDeltas: string[] | undefined;
  if (raw.droppedDeltas !== undefined) {
    if (!Array.isArray(raw.droppedDeltas) || raw.droppedDeltas.length > 10 || raw.droppedDeltas.some(d => typeof d !== "string" || !d.trim() || d.length > 80)) {
      throw new Error("Invalid dropped stat deltas");
    }
    droppedDeltas = raw.droppedDeltas;
  }
  if (!changes.length && !(droppedDeltas?.length)) throw new Error("Empty stat patch");
  let overflow: number | undefined;
  if (raw.overflow !== undefined) {
    if (typeof raw.overflow !== "number" || !Number.isSafeInteger(raw.overflow) || raw.overflow < 0 || raw.overflow > 1000) {
      throw new Error("Invalid stat overflow");
    }
    overflow = raw.overflow;
  }
  let evidence: string | undefined;
  if (raw.evidence !== undefined) {
    if (typeof raw.evidence !== "string" || raw.evidence.trim().length < 3 || raw.evidence.length > 800 || /[\r\n<\u0000]/.test(raw.evidence)) {
      throw new Error("Invalid stat quote");
    }
    evidence = raw.evidence;
  }
  return {
    name,
    changes,
    ...(overflow ? { overflow } : {}),
    ...(droppedDeltas?.length ? { droppedDeltas } : {}),
    ...(evidence ? { evidence } : {}),
  };
}

export function resolveStatField(fields: readonly StatField[], label: string): StatField | undefined {
  const key = normalize(label);
  if (!key) return undefined;
  const active = fields.filter(f => !f.removed);
  const direct = active.find(f => normalize(f.label) === key);
  if (direct) return direct;
  return active.find(f => f.aliases.some(a => normalize(a) === key));
}

export function clearStatUpdated(state: State): void {
  const stats = state.stats;
  if (!stats) return;
  for (const ch of stats.characters) {
    for (const cell of Object.values(ch.values)) {
      cell.updated = false;
    }
  }
}

function addNotice(state: State, text: string): void {
  if (!state.notices.includes(text)) state.notices.push(text);
}

export function applyStats(doc: Document, updates: StatPatch[], at: Origin, prose: string): void {
  const stats = doc.state.stats;
  if (!stats || !updates.length) return;
  const usedPerChar = new Map<string, number>();
  const overflowPerChar = new Map<string, { name: string; count: number }>();
  const replyNotices: string[] = [];
  const pushReplyNotice = (text: string) => {
    if (!replyNotices.includes(text)) replyNotices.push(text);
  };

  for (const rawPatch of updates) {
    const resolvedName = canonicalContact(doc, rawPatch.name, at.index);
    const charKey = normalize(resolvedName);
    const char = stats.characters.find(c => normalize(c.name) === charKey);
    if (!char) {
      pushReplyNotice(`Stats: ignored changes for untracked character ${resolvedName}.`);
      continue;
    }

    for (const dropped of rawPatch.droppedDeltas ?? []) {
      pushReplyNotice(`Stats: ignored ${dropped} for ${char.name} (max ±${STATS_MAX_DELTA} per reply).`);
    }

    let used = usedPerChar.get(charKey) ?? 0;
    let extra = rawPatch.overflow ?? 0;

    for (const item of rawPatch.changes) {
      if (used >= STATS_MAX_CHANGES_PER_CHAR) {
        extra++;
        continue;
      }
      const field = resolveStatField(stats.fields, item.label);
      if (!field || field.kind !== "number") {
        pushReplyNotice(`Stats: ignored unknown stat "${item.label}" for ${char.name}.`);
        continue;
      }
      if (!field.sendToAI) {
        pushReplyNotice(`Stats: ignored unsent stat "${field.label}" for ${char.name} (Send to AI is off).`);
        continue;
      }

      used++;
      const existing = char.values[field.id];
      const current = typeof existing?.value === "number" ? existing.value : (field.start ?? STATS_DEFAULT_START);
      const nextVal = clampStat(current + item.delta, field);
      const ref = { target: "stat" as const, name: char.name, field: field.id };
      if (!fieldAllows(doc, ref, nextVal, at, prose, rawPatch.evidence, false)) continue;
      char.values[field.id] = {
        value: nextVal,
        by: "ai",
        at,
        updated: nextVal !== current,
      };
    }

    usedPerChar.set(charKey, used);
    if (extra > 0) {
      const prev = overflowPerChar.get(charKey);
      overflowPerChar.set(charKey, { name: char.name, count: (prev?.count ?? 0) + extra });
    }
  }

  for (const { name, count } of overflowPerChar.values()) {
    pushReplyNotice(`Stats: kept first ${STATS_MAX_CHANGES_PER_CHAR} changes for ${name}; ignored ${count} extra.`);
  }

  if (replyNotices.length <= STATS_MAX_NOTICES_PER_REPLY) {
    for (const n of replyNotices) addNotice(doc.state, n);
  } else {
    const kept = STATS_MAX_NOTICES_PER_REPLY - 1;
    for (let i = 0; i < kept; i++) addNotice(doc.state, replyNotices[i]);
    const rest = replyNotices.length - kept;
    addNotice(doc.state, `Stats: +${rest} more ignored stat items in a reply.`);
  }
}

export function formatStatsContinuity(stats: StatsState | undefined): string {
  if (!stats) return "";
  const sentFields = stats.fields.filter(f => !f.removed && f.sendToAI);
  if (!sentFields.length || !stats.characters.length) return "";
  const safe = (s: string) => s.replaceAll("{{", "{ {").replaceAll("}}", "} }").replace(/\s+/g, " ").trim();
  const clipWords = (s: string, maxWords: number) => safe(s).split(" ").filter(Boolean).slice(0, maxWords).join(" ");

  const lines: string[] = [];
  const numericLabels = sentFields.filter(f => f.kind === "number").map(f => safe(f.label));
  if (numericLabels.length) {
    lines.push(`fields: ${numericLabels.join(", ")}`);
  }
  for (const ch of stats.characters) {
    const pairs: string[] = [];
    for (const f of sentFields) {
      const cell = ch.values[f.id];
      if (f.kind === "number") {
        const val = typeof cell?.value === "number" ? cell.value : (f.start ?? STATS_DEFAULT_START);
        pairs.push(`${safe(f.label)} ${val}`);
      } else if (typeof cell?.value === "string" && cell.value.trim()) {
        const shortText = clipWords(cell.value, 4);
        if (shortText) pairs.push(`${safe(f.label)} ${shortText}`);
      }
    }
    if (pairs.length) {
      lines.push(`${safe(ch.name)}: ${pairs.join("; ")}`);
    }
  }
  return lines.join("\n");
}

export function estimateStatsTokens(stats: StatsState | undefined): number {
  const cont = formatStatsContinuity(stats);
  if (!cont) return 0;
  return Math.ceil(cont.length / 4);
}

export function activeSentCount(stats: StatsState | undefined): number {
  return (stats?.fields ?? []).filter(f => !f.removed && f.sendToAI).length;
}

export function validateStatAction(raw: unknown): StatEditAction {
  if (!isRecord(raw) || typeof raw.op !== "string") throw new Error("Invalid stat edit");
  switch (raw.op) {
    case "add_field": {
      const id = safeId(raw.id);
      const label = safeLabel(raw.label);
      const kind = raw.kind;
      if (kind !== "number" && kind !== "text") throw new Error("Invalid stat field kind");
      if (raw.sendToAI !== undefined && typeof raw.sendToAI !== "boolean") throw new Error("Invalid sendToAI flag");
      const sendToAI = raw.sendToAI as boolean | undefined;
      if (kind === "number") {
        const min = safeInt(raw.min, STATS_DEFAULT_MIN);
        const max = safeInt(raw.max, STATS_DEFAULT_MAX);
        if (min > max) throw new Error("Stat min cannot exceed max");
        const start = safeInt(raw.start, Math.max(min, Math.min(max, STATS_DEFAULT_START)));
        if (start < min || start > max) throw new Error("Stat start must be between min and max");
        return { op: "add_field", id, label, kind, min, max, start, ...(sendToAI !== undefined ? { sendToAI } : {}) };
      }
      return { op: "add_field", id, label, kind, ...(sendToAI !== undefined ? { sendToAI } : {}) };
    }
    case "apply_starter": {
      const preset = raw.preset;
      if ((preset !== "dnd" && preset !== "romance" && preset !== "survival" && preset !== "custom") || !Array.isArray(raw.fields) || !raw.fields.length || raw.fields.length > STATS_MAX_FIELDS) {
        throw new Error("Invalid starter sheet");
      }
      const fields = raw.fields.map(f => {
        if (!isRecord(f) || (f.kind !== "number" && f.kind !== "text")) throw new Error("Invalid starter field");
        const id = safeId(f.id);
        const label = safeLabel(f.label);
        const sendToAI = typeof f.sendToAI === "boolean" ? f.sendToAI : undefined;
        if (f.kind === "number") {
          const min = safeInt(f.min, STATS_DEFAULT_MIN);
          const max = safeInt(f.max, STATS_DEFAULT_MAX);
          if (min > max) throw new Error("Stat min cannot exceed max");
          const start = safeInt(f.start, Math.max(min, Math.min(max, STATS_DEFAULT_START)));
          if (start < min || start > max) throw new Error("Stat start must be between min and max");
          return { id, label, kind: "number" as const, min, max, start, ...(sendToAI !== undefined ? { sendToAI } : {}) };
        }
        return { id, label, kind: "text" as const, ...(sendToAI !== undefined ? { sendToAI } : {}) };
      });
      return { op: "apply_starter", preset, fields };
    }
    case "update_field": {
      const id = safeId(raw.id);
      const out: StatEditAction = { op: "update_field", id };
      if (raw.label !== undefined) out.label = safeLabel(raw.label);
      if (raw.min !== undefined) out.min = safeInt(raw.min, STATS_DEFAULT_MIN);
      if (raw.max !== undefined) out.max = safeInt(raw.max, STATS_DEFAULT_MAX);
      if (raw.start !== undefined) out.start = safeInt(raw.start, STATS_DEFAULT_START);
      if (raw.sendToAI !== undefined) {
        if (typeof raw.sendToAI !== "boolean") throw new Error("Invalid sendToAI flag");
        out.sendToAI = raw.sendToAI;
      }
      if (out.min !== undefined && out.max !== undefined && out.min > out.max) {
        throw new Error("Stat min cannot exceed max");
      }
      if (out.label === undefined && out.min === undefined && out.max === undefined && out.start === undefined && out.sendToAI === undefined) {
        throw new Error("No field changes provided");
      }
      return out;
    }
    case "remove_field":
      return { op: "remove_field", id: safeId(raw.id) };
    case "reorder_fields": {
      if (!Array.isArray(raw.order) || raw.order.length > STATS_MAX_FIELDS * 4) throw new Error("Invalid field order");
      return { op: "reorder_fields", order: raw.order.map(safeId) };
    }
    case "track_character":
      return { op: "track_character", name: safeName(raw.name) };
    case "untrack_character":
      return { op: "untrack_character", name: safeName(raw.name) };
    case "set_value": {
      const name = safeName(raw.name);
      const fieldId = safeId(raw.fieldId);
      const value = raw.value;
      if (typeof value === "number") {
        if (!Number.isFinite(value) || value < STATS_MIN_BOUND || value > STATS_MAX_BOUND) throw new Error("Invalid stat value");
        return { op: "set_value", name, fieldId, value: Math.round(value) };
      }
      if (typeof value === "string") {
        const clean = normalSpaces(value).trim();
        if (clean.length > 160 || /[\r\n\u0000<]/.test(clean)) throw new Error("Invalid stat text");
        return { op: "set_value", name, fieldId, value: clean };
      }
      throw new Error("Invalid stat value");
    }
    default:
      throw new Error("Unknown stat edit");
  }
}

export function checkStatEditConstraints(stats: StatsState | undefined, raw: unknown): void {
  const action = validateStatAction(raw);
  const current = stats ?? emptyStatsState();
  const active = current.fields.filter(f => !f.removed);
  const sent = active.filter(f => f.sendToAI).length;
  if (action.op === "track_character") {
    const key = normalize(action.name);
    if (!current.characters.some(c => normalize(c.name) === key) && current.characters.length >= STATS_MAX_CHARACTERS) {
      throw new Error(`Stats tracks up to ${STATS_MAX_CHARACTERS} characters per chat. Remove one to add another.`);
    }
  } else if (action.op === "add_field") {
    if (active.length >= STATS_MAX_FIELDS) {
      throw new Error(`Stats supports up to ${STATS_MAX_FIELDS} fields per chat. Remove one to add another.`);
    }
    if (active.some(f => normalize(f.label) === normalize(action.label))) {
      throw new Error("A stat field with that label already exists.");
    }
    if (action.sendToAI === true && sent >= STATS_MAX_SENT_FIELDS) {
      throw new Error(`Up to ${STATS_MAX_SENT_FIELDS} fields can be sent to the AI. Turn off Send to AI on another field first.`);
    }
  } else if (action.op === "update_field") {
    const target = active.find(f => f.id === action.id);
    if (target) {
      if (action.label !== undefined && normalize(action.label) !== normalize(target.label) && active.some(f => f.id !== target.id && normalize(f.label) === normalize(action.label!))) {
        throw new Error("A stat field with that label already exists.");
      }
      if (action.sendToAI === true && !target.sendToAI && sent >= STATS_MAX_SENT_FIELDS) {
        throw new Error(`Up to ${STATS_MAX_SENT_FIELDS} fields can be sent to the AI. Turn off Send to AI on another field first.`);
      }
    }
  }
}

export function applyStatEdit(state: State, edit: ManualEdit, at: Origin): void {
  const action = validateStatAction(edit.value);
  const stats = state.stats ?? (state.stats = emptyStatsState());

  switch (action.op) {
    case "add_field": {
      const active = stats.fields.filter(f => !f.removed);
      if (active.length >= STATS_MAX_FIELDS) return;
      if (stats.fields.some(f => f.id === action.id)) return;
      const key = normalize(action.label);
      if (active.some(f => normalize(f.label) === key)) return;
      for (const f of stats.fields) {
        f.aliases = f.aliases.filter(a => normalize(a) !== key);
      }
      const sent = active.filter(f => f.sendToAI).length;
      const sendToAI = action.sendToAI === undefined ? sent < STATS_MAX_SENT_FIELDS : (action.sendToAI && sent < STATS_MAX_SENT_FIELDS);
      const field: StatField = {
        id: action.id,
        label: action.label,
        kind: action.kind,
        ...(action.kind === "number" ? { min: action.min, max: action.max, start: action.start } : {}),
        sendToAI,
        aliases: [],
      };
      stats.fields.push(field);
      if (field.kind === "number") {
        const startVal = field.start ?? STATS_DEFAULT_START;
        for (const ch of stats.characters) {
          if (!ch.values[field.id]) {
            ch.values[field.id] = { value: startVal, by: "user", at, updated: false };
          }
        }
      }
      return;
    }
    case "apply_starter": {
      for (const spec of action.fields) {
        const active = stats.fields.filter(f => !f.removed);
        if (active.length >= STATS_MAX_FIELDS) break;
        const key = normalize(spec.label);
        if (stats.fields.some(f => f.id === spec.id) || active.some(f => normalize(f.label) === key)) continue;
        for (const f of stats.fields) f.aliases = f.aliases.filter(a => normalize(a) !== key);
        const sent = active.filter(f => f.sendToAI).length;
        const wantSend = spec.sendToAI !== undefined ? spec.sendToAI : true;
        const field: StatField = spec.kind === "number"
          ? {
              id: spec.id,
              label: spec.label,
              kind: "number",
              min: spec.min ?? STATS_DEFAULT_MIN,
              max: spec.max ?? STATS_DEFAULT_MAX,
              start: spec.start ?? STATS_DEFAULT_START,
              sendToAI: wantSend && sent < STATS_MAX_SENT_FIELDS,
              aliases: [],
            }
          : {
              id: spec.id,
              label: spec.label,
              kind: "text",
              sendToAI: wantSend && sent < STATS_MAX_SENT_FIELDS,
              aliases: [],
            };
        stats.fields.push(field);
        if (field.kind === "number") {
          const startVal = field.start ?? STATS_DEFAULT_START;
          for (const ch of stats.characters) {
            if (!ch.values[field.id]) {
              ch.values[field.id] = { value: startVal, by: "user", at, updated: false };
            }
          }
        }
      }
      return;
    }
    case "update_field": {
      const field = stats.fields.find(f => f.id === action.id && !f.removed);
      if (!field) return;
      if (action.label !== undefined && normalize(action.label) !== normalize(field.label)) {
        const nextKey = normalize(action.label);
        if (stats.fields.some(f => !f.removed && f.id !== field.id && normalize(f.label) === nextKey)) return;
        const oldKey = normalize(field.label);
        if (oldKey && !field.aliases.some(a => normalize(a) === oldKey)) {
          field.aliases.push(field.label);
        }
        field.aliases = field.aliases.filter(a => normalize(a) !== nextKey);
        for (const other of stats.fields) {
          if (other.id !== field.id) other.aliases = other.aliases.filter(a => normalize(a) !== nextKey);
        }
        field.label = action.label;
      }
      if (action.sendToAI !== undefined) {
        if (action.sendToAI && !field.sendToAI) {
          const sent = stats.fields.filter(f => !f.removed && f.sendToAI).length;
          if (sent < STATS_MAX_SENT_FIELDS) field.sendToAI = true;
        } else if (!action.sendToAI) {
          field.sendToAI = false;
        }
      }
      if (field.kind === "number") {
        const nextMin = action.min ?? field.min ?? STATS_DEFAULT_MIN;
        const nextMax = action.max ?? field.max ?? STATS_DEFAULT_MAX;
        if (nextMin > nextMax) return;
        field.min = nextMin;
        field.max = nextMax;
        if (action.start !== undefined) {
          field.start = clampStat(action.start, field);
        } else if (field.start !== undefined) {
          field.start = clampStat(field.start, field);
        }
        for (const ch of stats.characters) {
          const cell = ch.values[field.id];
          if (cell && typeof cell.value === "number") {
            const clamped = clampStat(cell.value, field);
            if (clamped !== cell.value) {
              ch.values[field.id] = { ...cell, value: clamped };
            }
          }
        }
      }
      return;
    }
    case "remove_field": {
      const field = stats.fields.find(f => f.id === action.id);
      if (field) field.removed = true;
      return;
    }
    case "reorder_fields": {
      const pos = new Map(action.order.map((id, i) => [id, i]));
      stats.fields.sort((a, b) => {
        const ai = pos.get(a.id) ?? Number.MAX_SAFE_INTEGER;
        const bi = pos.get(b.id) ?? Number.MAX_SAFE_INTEGER;
        return ai - bi;
      });
      return;
    }
    case "track_character": {
      const key = normalize(action.name);
      if (stats.characters.some(c => normalize(c.name) === key)) return;
      if (stats.characters.length >= STATS_MAX_CHARACTERS) return;
      const values: Record<string, StatValue> = {};
      for (const f of stats.fields) {
        if (!f.removed && f.kind === "number") {
          values[f.id] = { value: f.start ?? STATS_DEFAULT_START, by: "user", at, updated: false };
        }
      }
      stats.characters.push({ name: action.name, values });
      return;
    }
    case "untrack_character": {
      const key = normalize(action.name);
      stats.characters = stats.characters.filter(c => normalize(c.name) !== key);
      return;
    }
    case "set_value": {
      const key = normalize(edit.name ?? action.name);
      const ch = stats.characters.find(c => normalize(c.name) === key);
      const field = stats.fields.find(f => f.id === action.fieldId && !f.removed);
      if (!ch || !field) return;
      if (field.kind === "number") {
        if (typeof action.value !== "number") return;
        const clamped = clampStat(action.value, field);
        ch.values[field.id] = { value: clamped, by: "user", at, updated: false };
      } else {
        if (typeof action.value !== "string") return;
        if (!action.value) delete ch.values[field.id];
        else ch.values[field.id] = { value: action.value, by: "user", at, updated: false };
      }
      return;
    }
  }
}

export function validateStatsState(raw: unknown): StatsState {
  if (raw === undefined || raw === null) return emptyStatsState();
  if (!isRecord(raw) || !Array.isArray(raw.fields) || !Array.isArray(raw.characters)) {
    throw new Error("Invalid stats state");
  }
  const origin = (v: unknown): v is Origin =>
    isRecord(v) && typeof v.id === "string" && Number.isInteger(v.index) && typeof v.variant === "string";
  let sentSeen = 0;
  const fields: StatField[] = raw.fields.map(f => {
    if (!isRecord(f) || (f.kind !== "number" && f.kind !== "text") || !Array.isArray(f.aliases)) {
      throw new Error("Invalid stat field");
    }
    const id = safeId(f.id);
    const label = safeLabel(f.label);
    const aliases = f.aliases.map(a => safeLabel(a, 60));
    const removed = f.removed === true ? true : undefined;
    const rawSend = typeof f.sendToAI === "boolean" ? f.sendToAI : (!removed && sentSeen < STATS_MAX_SENT_FIELDS);
    if (!removed && rawSend) sentSeen++;
    if (f.kind === "number") {
      const min = safeInt(f.min, STATS_DEFAULT_MIN);
      const max = safeInt(f.max, STATS_DEFAULT_MAX);
      const start = safeInt(f.start, min);
      return { id, label, kind: "number", min, max, start, sendToAI: rawSend, aliases, ...(removed ? { removed: true } : {}) };
    }
    return { id, label, kind: "text", sendToAI: rawSend, aliases, ...(removed ? { removed: true } : {}) };
  });
  if (raw.characters.length > STATS_MAX_CHARACTERS) throw new Error("Invalid stats characters");
  const characters: StatCharacter[] = raw.characters.map(c => {
    if (!isRecord(c) || !isRecord(c.values)) throw new Error("Invalid stats character");
    const name = safeName(c.name);
    const values: Record<string, StatValue> = {};
    for (const [fid, cell] of Object.entries(c.values)) {
      safeId(fid);
      if (
        !isRecord(cell) ||
        !origin(cell.at) ||
        !["ai", "user"].includes(String(cell.by)) ||
        typeof cell.updated !== "boolean" ||
        (typeof cell.value !== "number" && typeof cell.value !== "string")
      ) {
        throw new Error("Invalid stat value");
      }
      values[fid] = { value: cell.value, by: cell.by as "ai" | "user", at: cell.at, updated: cell.updated };
    }
    return { name, values };
  });
  return { fields, characters };
}
