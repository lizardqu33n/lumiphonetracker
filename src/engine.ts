import {applyCalendar,calendarEdit} from "./calendar";
import {applyStatEdit,applyStats,clearStatUpdated} from "./stats";
import { WEATHER_DETAILS, WEATHER_KEYS, WEATHER_ALERT_ENDED, alertEndedIn, statedTemperature, type WeatherDetail } from "./weather-fields";
import {canonicalContact,projectMerges} from "./contact-merge";
import {captureUserVersion,fieldAllows} from "./field-protection";
import {projectContacts,contactMatch} from "./contact-info";
import {callId,helperCallSource} from "./calls";
import { applyActivities,applyActivityEdit } from "./activity";
import { parseExpandedReply, change, validateExpanded, validateNote, short, type ParseIssue } from "./schema";
import { parseReply as parseLegacy } from "./parser";
import { type AnyContactKey, EXTRA_CONTACT_KEYS, ALL_CONTACT_KEYS, CONTACT_KEYS, SCENE_KEYS, SECTIONS, emptyPatch, emptyState, normalize, type Accepted, type Cell, type Change, type Contact, type Document, type ManualEdit, type Note, type Origin, type Patch, type Section, type State } from "./model";
import type { HistoryMessage } from "./history";
import { readSnapshot } from "./history";
import { isRecord, normalSpaces } from "./shared";
import { usable, placeholder } from "./shorthand";
import { transformTags } from "./tags";

export type StoryRow = HistoryMessage & { name?: string };
export const rowSignature = (row: StoryRow): string => JSON.stringify([row.index_in_chat, row.role, row.name ?? null, row.swipe_id, row.swipe_dates?.[row.swipe_id] ?? null, row.content]);
export const helperSourceSignature=(row:StoryRow):string=>rowSignature({...row,content:transformTags(row.content,"strip")});
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const nameOfPlace = (state: State) => {
  const v = state.scene.location?.value;
  return v && typeof v === "object" && "name" in v ? v.name : "";
};
const namesPresent = (state: State): string[] => Array.isArray(state.scene.present?.value) ? state.scene.present!.value as string[] : [];
export function evidenceValid(evidence: string | undefined, prose: string): boolean {
  return !!evidence && evidence.trim().length >= 3 && normalSpaces(prose).includes(normalSpaces(evidence));
}
function setCell(old: Cell | undefined, update: Change | undefined, at: Origin, prose: string,
  infer: boolean): Cell | undefined {
  if (!update || !usable(update.value)) return old;
  if (old && same(old.value, update.value)) return old;
  if (update.inferred && (!infer || old)) return old;
  // User versions, chronology, evidence and explicit locks are checked by fieldAllows.
  return { value: update.value, by: "ai", at, inferred: update.inferred === true };
}
function notice(state: State, text: string): void { if (!state.notices.includes(text)) state.notices.push(text); }
function legacyPatch(content: string): Patch | null {
  const legacy = parseLegacy(content);
  if (legacy.invalidTracker) return null;
  const patch = emptyPatch();
  for (const key of ["location", "time", "present"] as const) {
    const value = legacy.patch[key]; if (value !== undefined) patch.scene[key] = change(key, value);
  }
  if (legacy.patch.weather !== undefined) patch.weather = change("weather", legacy.patch.weather);
  // Legacy notes remain in the preserved legacy payload; never guess their category.
  return patch;
}

export function replay(document: Document, rows: StoryRow[], playerNames: string[], report?: (row: StoryRow, issues: ParseIssue[]) => void, incremental?:{lastUser?:StoryRow}): Document {
  const next:Document = structuredClone(incremental?document:{...document,state:emptyState(),accepted:[]});
  const state = next.state; state.notices = incremental ? [...document.notices] : document.notices.filter(n => !n.startsWith("Stats: "));
  const players = new Set(playerNames.map(normalize).filter(Boolean));
  // A saved user message is authoritative evidence of that row's author name.
  for (const row of rows) if (row.role === "user" && row.name?.trim()) players.add(normalize(row.name));
  for(const player of [...players])players.add(normalize(canonicalContact(document,player)));
  // A user's display-name correction must not remove player-field restrictions.
  for (const edit of document.edits) if (edit.target === "contact" && edit.rename && players.has(normalize(edit.name ?? ""))) players.add(normalize(edit.rename));
  const previous = new Map((incremental?[]:document.accepted).map(e => [JSON.stringify([e.at.id, e.at.variant]), e]));
  const knownNotes = new Set(SECTIONS.flatMap(s => document.state.notes[s].map(n => `${s}/${normalize(n.name)}`)));
  const tombstones = new Set<string>();
  let oldNotes: string[] = [];
  let oldDetails = "";
  const legacyEntries = !incremental&&document.legacy ? readSnapshot(document.legacy, document.chatId).entries : [];
  const sorted = [...rows].sort((a, b) => a.index_in_chat - b.index_in_chat);
  const ids = new Set<string>(); const indexes = new Set<number>();
  const rowsById=new Map(sorted.map(row=>[row.id,row]));
  const signatures=new Map<string,string>();
  const sourceMatches=(source:{id:string;signature:string})=>{
    const row=rowsById.get(source.id);if(!row)return false;
    let signature=signatures.get(source.id);
    if(signature===undefined){signature=helperSourceSignature(row);signatures.set(source.id,signature);}
    return signature===source.signature;
  };
  const helpersByMessage=new Map<string,Document["helperEntries"]>();
  for(const entry of incremental?[]:document.helperEntries??[]){
    const group=helpersByMessage.get(entry.at.id)??[];group.push(entry);helpersByMessage.set(entry.at.id,group);
  }

  const parsedRows=new Map<string,ReturnType<typeof parseExpandedReply>>();
  for (const row of sorted) {
    if (row.chat_id !== document.chatId || ids.has(row.id) || indexes.has(row.index_in_chat) ||
      !row.id || !Number.isInteger(row.index_in_chat) || row.index_in_chat < 0) throw new Error("Invalid history");
    ids.add(row.id); indexes.add(row.index_in_chat);
  }
  for(const m of Object.values(next.contactMerges??{})){const anchor=rowsById.get(m.after??"");m.index=anchor?.index_in_chat??Math.min(m.index,sorted.at(-1)?.index_in_chat??-1);}
  const displayPlayers = new Map<string, string>();
  for (const name of [...(incremental?document.playerNames:[]),...playerNames, ...rows.filter(r => r.role === "user").map(r => r.name ?? "")]) {
    if (name.trim()) displayPlayers.set(normalize(name), name.trim());
  }
  next.playerNames = [...displayPlayers.values()];
  for (const [key, name] of displayPlayers) if (players.has(key) && state.contacts.length < 30 && !state.contacts.some(c=>normalize(c.name)===key)) state.contacts.push({ name, player: true, fields: {} });
  // Migrate old ordinal/swipe IDs once, from the validated saved source journal.
  const callAliases=new Map<string,string>();
  for(const entry of incremental?[]:document.accepted)for(const [i,c]of (entry.patch.calls??[]).entries())callAliases.set(JSON.stringify([entry.at.id,entry.at.variant,"calls",i]),callId(entry.at.id,c));
  for(const entry of incremental?[]:document.helperEntries??[])for(const [i,c]of (validateExpanded(entry.values).calls??[]).entries())callAliases.set(JSON.stringify([entry.at.id,entry.at.variant,"calls",i]),callId(c.source??entry.at.id,c));
  for(const edit of next.edits)if(edit.target==="call"&&edit.name)edit.name=callAliases.get(edit.name)??edit.name;
  const callCandidates=new Set<string>();
  for(const row of sorted){const parsed=parseExpandedReply(row.content);parsedRows.set(row.id,parsed);const prior=previous.get(JSON.stringify([row.id,JSON.stringify([row.swipe_id,row.swipe_dates?.[row.swipe_id]??null])]));for(const c of (parsed.patch?.calls??(parsed.patch===null?prior?.patch.calls:[])??[]))callCandidates.add(callId(row.id,c));}
  for(const entry of incremental?[]:document.helperEntries??[])if(entry.sources.every(sourceMatches))for(const c of validateExpanded(entry.values).calls??[])if(!c.source||helperCallSource(c,sorted))callCandidates.add(callId(c.source??entry.at.id,c));
  for(const edit of next.edits)if(edit.target==="call"&&!edit.name&&!edit.remove)callCandidates.add(edit.id);
  const deletedCalls=new Set(next.edits.filter(e=>e.target==="call"&&e.remove).map(e=>e.name??e.id));
  const eventCandidates=new Set<string>();
  for(const p of parsedRows.values())for(const e of p.patch?.calendar??[])eventCandidates.add(normalize(e.name));
  for(const old of incremental?[]:document.accepted){
    const row=rowsById.get(old.at.id),parsed=parsedRows.get(old.at.id);
    // Reserve old capacity only for rejected fields on the same selected swipe.
    // Deleted or regenerated sources must release their slots.
    if(!row||old.at.variant!==JSON.stringify([row.swipe_id,row.swipe_dates?.[row.swipe_id]??null])||!parsed)continue;
    for(const e of old.patch.calendar??[])if(parsed.patch===null||parsed.invalidFields.includes("calendar")||parsed.invalidFields.includes(`calendar:${normalize(e.name)}`))eventCandidates.add(normalize(e.name));
  }
  for(const e of next.edits)if(e.target==="calendar"&&!e.remove)eventCandidates.add(normalize(e.rename??e.name??""));
  const reservedCalendar=new Set((document.calendarAdmissions??(document.state.calendar??[]).map(e=>normalize(e.name))).filter(k=>eventCandidates.has(k)));
  const reservedCalls=new Set((document.callAdmissions??document.state.calls.map(c=>c.id)).map(id=>callAliases.get(id)??id).filter(id=>(!!incremental||callCandidates.has(id))&&!deletedCalls.has(id)));
  const editsByIndex = new Map<number, ManualEdit[]>();
  for (const edit of next.edits) {
    const anchor = rowsById.get(edit.after??"");
    let index: number;
    if (anchor) index = anchor.index_in_chat;
    else if (edit.target === "stat") {
      let prev = -1;
      for (const r of sorted) if (r.index_in_chat < edit.index) prev = r.index_in_chat;
      index = prev;
    } else index = Math.min(edit.index, sorted.at(-1)?.index_in_chat ?? -1);
    editsByIndex.set(index, [...editsByIndex.get(index) ?? [], edit]);
  }
  const manualAt = (index: number) => {
    if(incremental)return;
    for (const edit of editsByIndex.get(index) ?? []) {
      // A changed/deleted source cannot resurrect its old edited call as a manual add.
      if(edit.target==="call"&&edit.name&&!state.calls.some(c=>c.id===edit.name))continue;
      // A past NPC edit must remain in the journal without becoming a private
      // player-field edit if that character is later used as a persona.
      const nowPlayer=players.has(normalize(edit.name??""))||players.has(normalize(edit.rename??""));
      const previouslyPlayer=document.playerNames.some(n=>[edit.name,edit.rename].some(name=>typeof name==="string"&&normalize(name)===normalize(n)));
      if(edit.target==="contact"&&edit.playerAtEdit===undefined&&nowPlayer&&!previouslyPlayer)edit.playerAtEdit=false;
      const replayEdit=edit.target==="contact"&&edit.playerAtEdit===false&&isRecord(edit.value)&&nowPlayer?{...edit,value:Object.fromEntries(Object.entries(edit.value).filter(([key])=>["physical","position","attire",...(EXTRA_CONTACT_KEYS as readonly string[])].includes(key)))}:edit;
      const mapped={...replayEdit,index,...(replayEdit.name?{name:replayEdit.target==="calendar"?replayEdit.name:canonicalContact(next,replayEdit.name,index)}:{})};applyManual(state,mapped,players,tombstones,document.settings.aiPlayerTexts);
    }
  };
  manualAt(-1);projectMerges(next,-1);
  let previousUser:StoryRow|undefined=incremental?.lastUser;
  for (const row of sorted) {
    const lastUser=previousUser;
    if(row.role==="user")previousUser=row;
    const at = { id: row.id, index: row.index_in_chat,
      variant: JSON.stringify([row.swipe_id, row.swipe_dates?.[row.swipe_id] ?? null]) };
    if (row.role !== "system") {
      const parsed = parsedRows.get(row.id)!;
      parsedRows.delete(row.id);
      const prior = previous.get(JSON.stringify([at.id, at.variant]));
      const oldFormat = row.content.includes("\nnotes=") || row.content.includes("\ndetails=");
      if (row.role === "assistant") {
        const validLegacy = oldFormat && !parseLegacy(row.content).invalidTracker;
        if(validLegacy)parsed.issues=[];
      }
      if (row.role === "assistant" && oldFormat) {
        const old = parseLegacy(row.content);
        if (!old.invalidTracker) {
          if (old.patch.notes) oldNotes = old.patch.notes;
          if (old.patch.details) oldDetails = old.patch.details;
        }
      }
      if (row.role === "assistant" && parsed.patch === null) {
        const legacyEntry = legacyEntries.find(e => e.source.messageId === at.id && e.source.variant === at.variant);
        if (legacyEntry?.patch.notes) oldNotes = legacyEntry.patch.notes;
        if (legacyEntry?.patch.details) oldDetails = legacyEntry.patch.details;
      }
      const patch = row.role === "user" ? {...emptyPatch(),calls:parsed.patch?.calls,bank:parsed.patch?.bank,transactions:parsed.patch?.transactions,calendar:parsed.patch?.calendar} : parsed.patch ?? (oldFormat ? legacyPatch(row.content) : null) ?? prior?.patch ?? emptyPatch();
      // For a malformed edit to the same saved source, retain only its rejected
      // top-level fields. Valid lines still replace their old contributions.
      if (parsed.patch && prior && row.role === "assistant") for (const key of parsed.invalidFields) {
        if (key.includes(":")) {
          const [section,...parts]=key.split(":"); const name=parts.join(":");
          if(section==="contacts") { const old=prior.patch.contacts.find(c=>normalize(c.name)===name);if(old&&!patch.contacts.some(c=>normalize(c.name)===name))patch.contacts.push(old); }
          else if(section==="calendar"){const old=prior.patch.calendar?.find(e=>normalize(e.name)===name);if(old&&!(patch.calendar??=[]).some(e=>normalize(e.name)===name))patch.calendar.push(old);}
          else if(section==="locations") { const old=prior.patch.locations.find(c=>normalize(c.name)===name);if(old&&!patch.locations.some(c=>normalize(c.name)===name))patch.locations.push(old); }
          else if(["calls","bank","transactions"].includes(section)){const k=section as "calls";const match=normalize(name.split(" | ")[0]);const current=(patch[k]??=[]) as unknown as Record<string,unknown>[];for(const old of (prior.patch[k]??[]) as unknown as Record<string,unknown>[])if(normalize(String(old.name??old.description))===match&&!current.some(v=>JSON.stringify(v)===JSON.stringify(old)))current.push(old);}
          else if(SECTIONS.includes(section as Section)) { const k=section as Section;const old=prior.patch.notes[k]?.find(n=>normalize(n.name)===name);if(old&&!(patch.notes[k]??=[]).some(n=>normalize(n.name)===name))patch.notes[k]!.push(old); }
        }
        else if (SCENE_KEYS.includes(key as never)) patch.scene[key as typeof SCENE_KEYS[number]] = prior.patch.scene[key as typeof SCENE_KEYS[number]];
        else if (["calls","bank","transactions"].includes(key)) {const k=key as "calls";patch[k]=prior.patch[k];}
        else if (key === "weather" || key === "condition") patch.weather = prior.patch.weather;
        else if (WEATHER_DETAILS.includes(key as WeatherDetail) && prior.patch.weatherDetails?.[key as WeatherDetail]) (patch.weatherDetails??={})[key as WeatherDetail]=prior.patch.weatherDetails[key as WeatherDetail];
        else if (key === "contacts") patch.contacts = prior.patch.contacts;
        else if(key==="calendar")patch.calendar=prior.patch.calendar;
        else if(key==="stats")patch.stats=prior.patch.stats;
        else if (key === "locations") patch.locations = prior.patch.locations;
        else if (SECTIONS.includes(key as never)) patch.notes[key as Section] = prior.patch.notes[key as Section];
      }
      const texts = parsed.badTexts ? prior?.texts ?? parsed.texts : parsed.texts;
      const emails=parsed.badEmails&&prior?[...parsed.emails,...(prior.emails??[]).filter(old=>!parsed.emails.some(e=>e.from===old.from&&e.subject===old.subject&&e.time===old.time))]:parsed.emails;
      const accepted: Accepted = { at, patch, texts,emails, role: row.role, ...(row.name ? { name: row.name } : {}), prose: "" };
      next.accepted.push(accepted);
      if (row.role === "assistant") { clearStatUpdated(next.state); applyAI(next, patch, at, parsed.prose, players, tombstones, knownNotes); applyStats(next, patch.stats ?? [], at, parsed.prose); }
      applyCalendar(next,patch.calendar??[],at,parsed.prose,tombstones,reservedCalendar);

      const needsBankFallback=parsed.patch===null||parsed.invalidFields.some(k=>k==="bank"||k.startsWith("bank:"));
      const proven=needsBankFallback?prior?.bankProof??[]:[];
      const proofRow:StoryRow={...row,content:proven.map(b=>[b.name,b.balance,b.evidence??""].join(" ")).join("\n")};
      applyActivities(next,patch,emails,at,[...(lastUser?[lastUser]:[]),row,...(proven.length?[proofRow]:[])],players,row.role==="user",tombstones,reservedCalls);
      accepted.bankProof=(patch.bank??[]).filter(b=>state.bank.some(saved=>saved.at.id===at.id&&saved.at.variant===at.variant&&normalize(saved.name)===normalize(b.name)&&saved.balance===b.balance));
      for (const [ordinal, rawText] of texts.entries()) {
        const text={...rawText,from:contactMatch(document,rawText.from)??rawText.from,...(rawText.to?{to:contactMatch(document,rawText.to)??rawText.to}:{})};
        let from = text.from; let direction: "incoming" | "outgoing" = "incoming";
        if (row.role === "user") {
          if (!row.name || normalize(text.from) !== normalize(row.name)) continue;
          from = row.name; direction = "outgoing";
        } else {
          if (players.has(normalize(text.from))) {
            if (!document.settings.aiPlayerTexts) continue;
            direction = "outgoing";
          } else if(text.to!==undefined && !players.has(normalize(text.to))) {
            // Explicit non-player or ambiguous/group recipients never enter the player's phone.
            parsed.issues.push({line:null,field:"phone-text",reason:"recipient is not a confirmed player"});
            continue;
          }
        }
        state.messages.push({ ...text, authoredByUser:row.role==="user",from,...(rawText.from!==from?{originalFrom:rawText.from}:{}),...(rawText.to!==text.to?{originalTo:rawText.to}:{}), direction, at, ...(typeof state.scene.date?.value==="string"?{date:state.scene.date.value}:{}), id: JSON.stringify([at.id, at.variant, ordinal]) });
      }
      if(row.role==="assistant")report?.(row,parsed.issues);
    }
    for (const entry of helpersByMessage.get(row.id)??[]) if (
      entry.at.variant === at.variant && entry.sources.every(sourceMatches)) {
      const helperPatch=validateExpanded(entry.values);applyAI(next, helperPatch, entry.at, entry.prose, players, tombstones, knownNotes);
      const sources=sorted.filter(r=>entry.sources.some(s=>s.id===r.id));
      for(const [ordinal,call] of (helperPatch.calls??[]).entries()) {
        const source=helperCallSource(call,sources);
        // Existing pre-attribution journals retain their old anchor; new Helper output requires verified source+quote.
        if(!source && call.source)continue;
        const origin=source?{id:source.id,index:source.index_in_chat,variant:JSON.stringify([source.swipe_id,source.swipe_dates?.[source.swipe_id]??null])}:entry.at;
        applyActivities(next,{...helperPatch,calls:[call],bank:[],transactions:[]},[],origin,sources,players,false,tombstones,reservedCalls);
        const saved=state.calls.find(c=>c.id===callId(origin.id,call));
        const legacyId=JSON.stringify([entry.at.id,entry.at.variant,"calls",ordinal]);
        if(saved && !saved.legacyIds?.includes(legacyId))saved.legacyIds=[...saved.legacyIds??[],legacyId];
      }
      applyActivities(next,{...helperPatch,calls:[]},[],entry.at,sources,players,false,tombstones,reservedCalls);
    }
    manualAt(row.index_in_chat);projectMerges(next,row.index_in_chat);
  }
  // Untyped Step 2 notes cannot be assigned a story-log category without guessing.
  // Preserve them in Misc, not marked user-added and not sent to AI without opt-in.
  for (const [i, detail] of [...oldNotes, ...(oldDetails ? [oldDetails] : [])].entries()) {
    const name = `Earlier note ${i + 1}`;
    if (state.notes.misc.some(n => normalize(n.name) === normalize(name)) || tombstones.has(`note/misc/${normalize(name)}`)) continue;
    state.notes.misc.push({ name, detail, context: "Preserved from the earlier tracker", resolved: false,
      sendToAI: false, by: "ai", addedByUser: false, updated: false, at: { id: "legacy", index: -1, variant: "legacy" } });
  }
  projectMerges(next,Infinity);
  next.callAdmissions=state.calls.map(c=>c.id);
  state.calls.sort((a,b)=>a.at.index-b.at.index);
  next.notices = [...state.notices];
  projectContacts(next);
  next.calendarAdmissions=state.calendar.map(e=>normalize(e.name));
  return next;
}

function applyAI(doc: Document, patch: Patch, at: Origin, prose: string, players: Set<string>, tombstones: Set<string>, knownNotes: Set<string>): void {
  patch = {...patch, scene: {...patch.scene}, contacts: patch.contacts.filter(c => !c.name.includes(";"))};
  if (patch.scene.present) {
    try { patch.scene.present = change("present", patch.scene.present); }
    catch { delete patch.scene.present; }
  }
  const state = doc.state;
  for (const key of SCENE_KEYS){const c=patch.scene[key];if(c&&fieldAllows(doc,{target:"scene",field:key},c.value,at,prose,c.evidence,c.inferred))state.scene[key]=setCell(state.scene[key],c,at,prose,false);}
  if(patch.weather&&fieldAllows(doc,{target:"weather",field:"weather"},patch.weather.value,at,prose,patch.weather.evidence))state.weather=setCell(state.weather,patch.weather,at,prose,false);
  for (const field of WEATHER_DETAILS) {
    const update=patch.weatherDetails?.[field];
    if (!update) continue;
    if (field==="temperature" && (typeof update.value!=="string"||!statedTemperature(update.value,prose))) continue;
    if (field==="weather_alert" && update.value===WEATHER_ALERT_ENDED && (!evidenceValid(update.evidence,prose)||!alertEndedIn(update.evidence!))) continue;
    if (fieldAllows(doc,{target:"weather",field},update.value,at,prose,update.evidence,update.inferred)) {
      (state.weatherDetails??={})[field]=setCell(state.weatherDetails?.[field],update,at,prose,false);
    }
  }
  if(Array.isArray(state.scene.present?.value))state.scene.present!.value=[...new Set(state.scene.present!.value.map(n=>canonicalContact(doc,n,at.index)))];
  for(const rawContact of patch.contacts){const update={...rawContact,name:canonicalContact(doc,rawContact.name,at.index)};
    const rejectedKey = JSON.stringify([at.id, at.variant, "contacts", update]);
    if (doc.rejected.includes(rejectedKey)) continue;
    const key = normalize(update.name); if (tombstones.has(`contact/${key}`)) continue;
    let contact = state.contacts.find(c => normalize(c.name) === key);
    if (!contact) {
      if (state.contacts.length >= 30) { notice(state, "Contacts is full (30/30). Delete a contact to make room."); doc.rejected.push(rejectedKey); continue; }
      if (!namesPresent(state).some(name=>normalize(name)===key) || placeholder(update.name)) continue;
      if (!Object.values(update.fields).some(c=>c&&usable(c.value))) continue;
      contact = { name: update.name, player: players.has(key), fields: {} }; state.contacts.push(contact);
    }
    contact.player = players.has(key);
    const isMain = doc.contactInfo?.[key]?.kind === "Main" || contact.info?.kind === "Main";
    for (const field of ALL_CONTACT_KEYS) {
      const isExtra = (EXTRA_CONTACT_KEYS as readonly string[]).includes(field);
      if (isExtra && (contact.player || isMain)) continue;
      if (!isExtra && contact.player && !["physical", "position", "attire"].includes(field)) continue;
      const c = update.fields[field];
      const inferenceKey = JSON.stringify([at.id, at.variant, key, field, c]);
      const allowed = doc.settings.inferMissing || doc.inferences.includes(inferenceKey);
      const old = contact.fields[field];
      if(c&&fieldAllows(doc,{target:"contact",name:contact.name,field},c.value,at,prose,c.evidence,c.inferred))contact.fields[field] = setCell(old,c,at,prose,allowed);
      if (contact.fields[field]?.inferred && contact.fields[field] !== old && !doc.inferences.includes(inferenceKey)) doc.inferences.push(inferenceKey);
    }
  }
  for (const name of namesPresent(state)) {
    const key = normalize(name);
    if (tombstones.has(`contact/${key}`) || state.contacts.some(c => normalize(c.name) === key)) continue;
    if (state.contacts.length >= 30) { notice(state, "Contacts is full (30/30). Delete a contact to make room."); continue; }
    state.contacts.push({ name, player: players.has(key), fields: {} });
  }
  // Presence is the sole source for here-now, not a second writable contact flag.
  for (const contact of state.contacts) if (namesPresent(state).map(normalize).includes(normalize(contact.name))) {
    const place = nameOfPlace(state); if (place) contact.lastSeen = place;
  }
  for (const rawUpdate of patch.locations) {
    const update={...rawUpdate,description:rawUpdate.description?.trim()?rawUpdate.description:undefined,relation:rawUpdate.relation?.trim()?rawUpdate.relation:undefined};
    const rejectedKey = JSON.stringify([at.id, at.variant, "locations", update]);
    if (doc.rejected.includes(rejectedKey)) continue;
    const key = normalize(update.name); if (tombstones.has(`location/${key}`)) continue;
    const old = state.locations.find(p => normalize(p.name) === key);
    if (placeholder(update.name) || (update.description!==undefined && (!update.description.trim()||placeholder(update.description))) ||
      (update.relation!==undefined && (!update.relation.trim()||placeholder(update.relation)))) continue;
    if (!old && key===normalize(nameOfPlace(state))) continue;
    if (!old && state.locations.length >= 30) { notice(state, "Locations is full (30/30). Delete a place to make room."); doc.rejected.push(rejectedKey); continue; }
    if (!old && !prose.toLocaleLowerCase().includes(update.name.toLocaleLowerCase())) continue;
    for(const field of ["description","relation"] as const)if(update[field]!==undefined&&!fieldAllows(doc,{target:"location",name:update.name,field},update[field],at,prose,update.evidence))delete update[field];
    if(old&&update.description===undefined&&update.relation===undefined)continue;
    const value = { name: old?.name ?? update.name, description: update.description ?? old?.description ?? "",
      relation: update.relation ?? old?.relation ?? "", at, by: "ai" as const, updated: !!old };
    if (old) Object.assign(old, value); else state.locations.push(value);
  }
  for (const section of SECTIONS.filter(s => s !== "misc")) for (const rawUpdate of patch.notes[section] ?? []) {
    const update={...rawUpdate,detail:rawUpdate.detail?.trim()?rawUpdate.detail:undefined,context:rawUpdate.context?.trim()?rawUpdate.context:undefined};
    const rejectedKey = JSON.stringify([at.id, at.variant, section, update]);
    if (doc.rejected.includes(rejectedKey)) continue;
    const key = normalize(update.name); if (tombstones.has(`note/${section}/${key}`)) continue;
    if (placeholder(update.name) || [update.detail,update.context].some(v=>v!==undefined&&(!v.trim()||placeholder(v)))) continue;
    const notes = state.notes[section]; const old = notes.find(n => normalize(n.name) === key);
    if (!old && !update.resolved && notes.filter(n => !n.resolved).length >= doc.settings.notesPerSection && !knownNotes.has(`${section}/${key}`)) {
      notice(state, `${section[0].toUpperCase() + section.slice(1)} is full (${notes.filter(n => !n.resolved).length}/${doc.settings.notesPerSection}). Delete a note to make room.`);
      doc.rejected.push(rejectedKey); continue;
    }
    if (!old && update.resolved) continue; // Do not manufacture an already-resolved plot.
    for(const field of ["detail","context","resolved"] as const)if(update[field]!==undefined&&!fieldAllows(doc,{target:"note",name:update.name,section,field},update[field],at,prose,update.evidence))delete update[field];
    if(old&&update.detail===undefined&&update.context===undefined&&update.resolved===undefined)continue;
    const detail = update.detail ?? old?.detail ?? ""; const context = update.context ?? old?.context ?? "";
    const resolved = section === "plots" ? update.resolved ?? old?.resolved ?? false : false;
    const changed = !!old && (detail !== old.detail || context !== old.context || resolved !== old.resolved);
    const value: Note = { name: old?.name ?? update.name, detail, context, resolved, sendToAI: false,
      at: changed || !old ? at : old.at, by: changed || !old ? "ai" : old.by,
      addedByUser: old?.addedByUser ?? false, updated: old?.updated === true || changed };
    if (old) Object.assign(old, value); else notes.push(value);
  }
}

export function applyManual(state:State,edit:ManualEdit,players:Set<string>,tombstones:Set<string>,allowPlayer=false):void {applyManualValue(state,edit,players,tombstones,allowPlayer);captureUserVersion(state,edit);}
function applyManualValue(state: State, edit: ManualEdit, players: Set<string>, tombstones: Set<string>,allowPlayer=false): void {
  if(calendarEdit(state,edit,tombstones))return;
  if(edit.target==="stat"){applyStatEdit(state,edit,{id:`edit:${edit.id}`,index:edit.index,variant:"user"});return;}
  if(applyActivityEdit(state,edit,tombstones,players,allowPlayer||edit.playerWritingAllowed===true))return;
  const at = { id: `edit:${edit.id}`, index: edit.index, variant: "user" };
  if (edit.target === "scene" || edit.target === "weather") {
    const field = edit.target === "weather" ? edit.field??"weather" : edit.field;
    if (!field || (edit.target==="weather"?!WEATHER_KEYS.includes(field as never):!SCENE_KEYS.includes(field as never))) throw new Error("Invalid editable field");
    const value = change(field, edit.value); if (!value) throw new Error("An edit needs a value");
    const cell: Cell = { value: value.value, by: edit.source?"ai":"user", at, inferred: false };
    if (field === "weather") state.weather = cell;
    else if(edit.target==="weather")(state.weatherDetails??={})[field as WeatherDetail]=cell;
    else state.scene[field as typeof SCENE_KEYS[number]] = cell;
    return;
  }
  if (!short(edit.name, 100) || !edit.name.trim()) throw new Error("Missing name");
  const name = edit.name.trim(); const key = normalize(name);
  const renamed = edit.rename === undefined ? name : edit.rename;
  if (!short(renamed, 100) || !renamed.trim()) throw new Error("Give this entry a name");
  const newName = renamed.trim(); const newKey = normalize(newName);
  const renameCurrent = () => {
    const present = state.scene.present;
    if (present && Array.isArray(present.value) && present.value.some(n => normalize(n) === key)) {
      state.scene.present = { value: present.value.map(n => normalize(n) === key ? newName : n), by: edit.source?"ai":"user", at, inferred: false };
    }
    if (state.stats?.characters) {
      for (const ch of state.stats.characters) if (normalize(ch.name) === key) ch.name = newName;
    }
  };
  if (edit.target === "contact") {
    const old = state.contacts.find(c => normalize(c.name) === key);
    if (edit.remove) { state.contacts = state.contacts.filter(c => c !== old); tombstones.add(`contact/${key}`); return; }
    if (!isRecord(edit.value)) throw new Error("Invalid contact edit");
    if (!old && state.contacts.length >= 30) throw new Error("Contacts is full");
    const contact: Contact = old ?? { name, player: players.has(key), fields: {} };
    if (newKey !== key && state.contacts.some(c => normalize(c.name) === newKey)) throw new Error("A contact with that name already exists");
    for (const [field, raw] of Object.entries(edit.value)) {
      const isExtra = (EXTRA_CONTACT_KEYS as readonly string[]).includes(field);
      if (!ALL_CONTACT_KEYS.includes(field as never) || (contact.player && !["physical", "position", "attire"].includes(field) && !(isExtra && !edit.source))) throw new Error("Invalid player/contact field");
      if (raw === null) { delete contact.fields[field as AnyContactKey]; continue; }
      const value = change(field, raw); if (value) contact.fields[field as AnyContactKey] = { value: value.value, by: edit.source?"ai":"user", at, inferred: false };
    }
    contact.name=newName;if(!edit.source)contact.editedByUser=true;else if(edit.source==="setup")contact.addedBySetup=true;
    if (newKey !== key) { tombstones.add(`contact/${key}`); renameCurrent(); }
    if (!old) state.contacts.push(contact); tombstones.delete(`contact/${newKey}`); return;
  }
  if (edit.target === "location") {
    const old = state.locations.find(p => normalize(p.name) === key);
    if (edit.remove) { state.locations = state.locations.filter(p => p !== old); tombstones.add(`location/${key}`); return; }
    if (!isRecord(edit.value) || !short(edit.value.description) || !short(edit.value.relation)) throw new Error("Invalid place edit");
    if (!old && state.locations.length >= 30) throw new Error("Locations is full");
    if (newKey !== key && state.locations.some(p => normalize(p.name) === newKey)) throw new Error("A place with that name already exists");
    const value = { name: newName, description: edit.value.description, relation: edit.value.relation, at, by: edit.source?"ai" as const:"user" as const, updated: !!old };
    if (newKey !== key) {
      tombstones.add(`location/${key}`);
      const current = state.scene.location;
      if (current && typeof current.value === "object" && "name" in current.value && normalize(current.value.name) === key) {
        state.scene.location = { value: { ...current.value, name: newName }, by: edit.source?"ai":"user", at, inferred: false };
      }
    }
    if (old) Object.assign(old, value); else state.locations.push(value); tombstones.delete(`location/${newKey}`); return;
  }
  const section = edit.section; if (!section || !SECTIONS.includes(section)) throw new Error("Invalid section");
  const notes = state.notes[section]; const old = notes.find(n => normalize(n.name) === key);
  if (edit.remove) { state.notes[section] = notes.filter(n => n !== old); tombstones.add(`note/${section}/${key}`); return; }
  const value = validateNote({ ...(isRecord(edit.value) ? edit.value : {}), name }, true);
  if (newKey !== key && notes.some(n => normalize(n.name) === newKey)) throw new Error("A note with that name already exists");
  const note: Note = { name: newName, detail: value.detail ?? old?.detail ?? "", context: value.context ?? old?.context ?? "",
    resolved: section === "plots" && (value.resolved ?? old?.resolved ?? false),
    sendToAI: isRecord(edit.value) && typeof edit.value.sendToAI === "boolean" ? edit.value.sendToAI : old?.sendToAI ?? false,
    at, by: edit.source?"ai":"user", addedByUser: old?.addedByUser ?? (!edit.source&&!old), updated: !!old };
  if (newKey !== key) tombstones.add(`note/${section}/${key}`);
  if (old) Object.assign(old, note); else notes.push(note); tombstones.delete(`note/${section}/${newKey}`);
}
