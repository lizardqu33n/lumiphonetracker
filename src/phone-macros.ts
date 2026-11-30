import {alarmStatus} from "./calendar";
import {emptyStatsState, formatStatsContinuity} from "./stats";
import {storyClock} from "./story-clock";
import { WEATHER_CONDITIONS, WEATHER_DETAILS, WEATHER_KEYS, WEATHER_SWITCHES, WEATHER_ALERT_ENDED } from "./weather-fields";
import {fieldKey,type FieldRef} from "./field-protection";
import {contactContinuity,contactInfoFor,contactInfoParts,contactMatch} from "./contact-info";
import { composeWording, templateFromLines } from "./wording";
import { activityUnread } from "./activity";
import type { MacroDefinitionDTO, MacroInvocationContextDTO, SpindleAPI } from "lumiverse-spindle-types";
import { effectiveDocument, CONTACT_KEYS, SCENE_KEYS, SECTIONS, normalize, type Cell, type Contact, type Document } from "./model";
import { cleanStoredText, cleanStoredValue, isRecord } from "./shared";

export const MACRO_NAMES = ["phone_format", "phone_state", "phone_rules", "phone_scene", "phone_contacts", "phone_weather", "phone_locations", "phone_notes", "phone_messages", "phone_calls", "phone_email", "phone_bank"] as const;
export type PhoneMacro = typeof MACRO_NAMES[number];
export const MACRO_DESCRIPTIONS: Record<PhoneMacro, string> = {
  phone_format: "All-in-one: current phone info + AI update instructions. Use alone for the simplest setup.",
  phone_state: "Current phone info only (all enabled apps, no update instructions). Pair with {{phone_rules}}.",
  phone_rules: "AI update instructions only (how to write hidden phone updates). Place at the bottom of your preset.",
  phone_scene: "Current scene fields plus existing contact continuity (kept for compatibility).",
  phone_contacts: "Tracked characters: full status for people in the scene, brief summary for off-screen Main contacts.",
  phone_weather: "Current weather, temperature, description, and active alerts.",
  phone_locations: "Established story locations; current place when Scene location is enabled.",
  phone_notes: "Enabled notes and plots, including Misc notes marked Send to AI.",
  phone_messages: "Recent text messages sent in the story.",
  phone_calls: "Recent phone calls established in the story.",
  phone_email: "Recent unread emails established in the story.",
  phone_bank: "Last stated account balances and recent transactions.",
};
// Prevent saved story strings from becoming another native macro evaluation.
const safe = (text: string) => text.replaceAll("{{", "{ {").replaceAll("}}", "} }").split("\n").join(" ");
const clip = (text: string, n = 180) => {const value=safe(text);return value.length>n?value.slice(0,n-1)+"…":value;};
function cellText(cell: Cell | undefined, limit = 220): string {
  if (!cell) return "";
  const text = clip(cleanStoredValue(cell.value, "macro"), limit);
  return text + (cell.by === "user" ? " [edited by you]" : cell.inferred ? " [inferred]" : "");
}
const fieldStatus=(doc:Document,r:FieldRef)=>doc.fieldLocks?.[fieldKey(r)]?" [locked]":doc.state.userVersions?.[fieldKey(r)]?" [user-edited]":"";
const recordStatus=(doc:Document,ref:Omit<FieldRef,"field">,fields:string[])=>{const locked=fields.filter(field=>doc.fieldLocks?.[fieldKey({...ref,field})]),edited=fields.filter(field=>!locked.includes(field)&&doc.state.userVersions?.[fieldKey({...ref,field})]);return (locked.length?` [locked: ${locked.join("/")}]`:"")+(edited.length?` [user-edited: ${edited.join("/")}]`:"");};
function presentNames(doc: Document): string[] { const v = doc.state.scene.present?.value; return Array.isArray(v) ? v : []; }
function contactFields(doc:Document,contact:Contact,budget:number):string[]{
 return CONTACT_KEYS.filter(k=>doc.settings.enabled[`contacts.${k}`]&&contact.fields[k]&&(!contact.player||["physical","position","attire"].includes(k))).map(k=>`${k}=${cellText(contact.fields[k],budget)}${fieldStatus(doc,{target:"contact",name:contact.name,field:k})}`);
}
export function sceneMacro(doc: Document): string {
  if(doc.trackingEnabled===false)return "";
  const contactsOn=doc.settings.apps.Contacts&&doc.settings.enabled["scene.present"];
  doc=effectiveDocument(doc);const lines:string[]=[],included=new Set<string>();
  for(const key of SCENE_KEYS)if(doc.settings.enabled[`scene.${key}`]&&doc.state.scene[key])lines.push(`${key}: ${cellText(doc.state.scene[key])}${fieldStatus(doc,{target:"scene",field:key})}`);
  if(contactsOn){const present=new Set(presentNames(doc).map(normalize)),budget=Math.max(24,Math.min(160,Math.floor(2200/Math.max(1,present.size*CONTACT_KEYS.filter(k=>doc.settings.enabled[`contacts.${k}`]).length))));
    for(const contact of doc.state.contacts){if(!present.has(normalize(contact.name)))continue;
      const fields=[...contactFields(doc,contact,budget),...contactInfoParts(doc,contact,true).map(p=>clip(p,Math.max(80,Math.floor(2200/Math.max(1,present.size)))))];
      if(fields.length){lines.push(`${clip(contact.name,100)}${contact.player?" (You)":""}: ${fields.join("; ")}`);included.add(normalize(contact.name));}
    }
  }
  const details=contactContinuity(doc,included);if(details)lines.push(details);
  return lines.join("\n");
}
export function contactsMacro(doc: Document): string {
  if (doc.trackingEnabled === false) return "";
  doc = effectiveDocument(doc);
  if (!doc.settings.apps.Contacts || !CONTACT_KEYS.some(k=>doc.settings.enabled[`contacts.${k}`])) return "";
  const presentSet = new Set(presentNames(doc).map(normalize));
  const enabledCount = Math.max(1, CONTACT_KEYS.filter(f => doc.settings.enabled[`contacts.${f}`]).length);
  const inSceneBudget = Math.max(24, Math.min(160, Math.floor(2200 / Math.max(1, presentSet.size * enabledCount))));
  const lines: string[] = [];
  // In-scene contacts: full enabled detail.
  for (const contact of doc.state.contacts) {
    if (!presentSet.has(normalize(contact.name))) continue;
    const fields=contactFields(doc,contact,inSceneBudget);
    const meta=contactInfoParts(doc,contact,true).map(p=>clip(p,160));
    const all = [...fields, ...meta];
    if (all.length) lines.push(`${clip(contact.name, 100)}${contact.player ? " (You)" : ""}: ${all.join("; ")}`);
  }
  // Off-screen Main contacts: compact 1-line summary only (skips transient physical/position/attire/mood/thoughts).
  for (const contact of doc.state.contacts) {
    if (presentSet.has(normalize(contact.name))) continue;
    const info = contactInfoFor(doc,contact);
    if (info?.kind !== "Main" && !contact.player) continue;
    const brief: string[] = [];
    if (info?.relationship) brief.push(`relationship=${clip(info.relationship, 60)}`);
    if (!contact.player && doc.settings.enabled["contacts.roles"] && contact.fields.roles) {
      brief.push(`roles=${cellText(contact.fields.roles, 80)}`);
    }
    if (doc.settings.apps.Messages && info?.phone) brief.push(`phone=${clip(info.phone, 40)}${info.fakeFields?.includes("phone")?" [made up]":""}`);
    if (doc.settings.apps.Email && info?.email) brief.push(`email=${clip(info.email, 80)}${info.fakeFields?.includes("email")?" [made up]":""}`);
    lines.push(`${clip(contact.name, 100)}${contact.player ? " (You)" : ""} (off-scene)${brief.length ? `: ${brief.join("; ")}` : ""}`);
  }
  return lines.join("\n").slice(0,4400);
}
export function locationsMacro(doc: Document): string {
  if(doc.trackingEnabled===false)return "";
  doc=effectiveDocument(doc);
  if (!doc.settings.enabled.locations) return "";
  const v = doc.state.scene.location?.value; const current = v && typeof v === "object" && "name" in v ? v.name : "";
  const result: string[] = [];
  if (current && doc.settings.enabled["scene.location"]) {
    const place = doc.state.locations.find(p => normalize(p.name) === normalize(current));
    result.push(`Current: ${clip(current, 100)}${place?.description ? ` | ${clip(place.description)}` : ""}`);
  }
  result.push(...doc.state.locations.filter(p => normalize(p.name) !== normalize(current)).sort((a, b) => b.at.index - a.at.index).slice(0, 3)
    .map(p => `${clip(p.name, 100)}${p.description ? ` | ${clip(p.description)}` : ""}${p.relation ? ` | ${clip(p.relation, 100)}` : ""}${recordStatus(doc,{target:"location",name:p.name},["description","relation"])}`));
  return result.join("\n");
}
function linkedNoteParts(doc:Document,note:{name:string;detail:string;context:string},section:string):string[]{
 const parts=[note.detail,note.context];if(section!=="people"||!doc.settings.apps.Contacts||!CONTACT_KEYS.some(k=>doc.settings.enabled[`contacts.${k}`]))return parts;
 const name=contactMatch(doc,note.name),contact=doc.state.contacts.find(c=>normalize(c.name)===normalize(name??""));if(!contact)return parts;
 const known=new Set<string>();
 const inScene=doc.settings.enabled["scene.present"]&&presentNames(doc).some(n=>normalize(n)===normalize(contact.name));
 if(inScene)for(const p of contactInfoParts(doc,contact))if(p.length<=80)known.add(normalize(p.slice(p.indexOf("=")+1)));
 if(inScene)for(const key of CONTACT_KEYS){
   if(!doc.settings.enabled[`contacts.${key}`]||contact.player&&!["physical","position","attire"].includes(key))continue;
   const cell=contact.fields[key];if(!cell)continue;
   const value=cell.value;if(typeof value==="string"){const c=cleanStoredText(value);if(safe(c)===c&&c.length<=24)known.add(normalize(c));}else if(Array.isArray(value)){const cleaned=value.map(cleanStoredText).filter(Boolean);if(cleaned.join(" / ").length<=24)for(const v of cleaned)if(safe(v)===v)known.add(normalize(v));}
 }
 // Only omit whole, exact facts already included in the contact record. Keep
 // distinctive note context and keep the saved note itself unchanged.
 return parts.filter(p=>!known.has(normalize(p)));
}
export function notesMacro(doc: Document): string {
  if(doc.trackingEnabled===false)return "";
  doc=effectiveDocument(doc);
  const result: string[] = [];
  for (const section of ["rules", "plots", "people", "items", "misc"] as const) {
    if (!doc.settings.enabled[`notes.${section}`]) continue;
    const notes = doc.state.notes[section].filter(n => !n.resolved && (section !== "misc" || n.sendToAI)).sort((a, b) => b.at.index - a.at.index);
    for (const n of notes) {
      if (result.length >= doc.settings.logLines) break;
      const parts=linkedNoteParts(doc,n,section);if(section==="people"&&!parts.some(Boolean))continue;
      result.push(`${section}: ${clip([n.name,...parts].filter(Boolean).join(" | "), 240)}${recordStatus(doc,{target:"note",name:n.name,section},["detail","context",...(section==="plots"?["resolved"]:[])])}`);
    }
  }
  return result.join("\n");
}
export function messagesMacro(doc: Document): string {
  if(doc.trackingEnabled===false)return "";
  doc=effectiveDocument(doc);
  if (!doc.settings.enabled.messages) return "";
  return doc.state.messages.slice(-6).map(m => `${m.direction === "outgoing" ? "Sent" : "Received"}: ${clip(contactMatch(doc,m.from)??m.from, 60)}${m.group?` [${clip(m.group,60)}]`:""}${m.to ? ` → ${clip(contactMatch(doc,m.to)??m.to, 60)}` : ""}${m.time ? ` (${clip(m.time, 40)})` : ""}: ${clip(m.text)}`).join("\n");
}
export function activitiesMacro(name:"phone_calls"|"phone_email"|"phone_bank",doc:Document):string {
  if(doc.trackingEnabled===false)return "";
 doc=effectiveDocument(doc);const enabled=doc.settings.enabled;
 if(name==="phone_calls")return enabled.calls?doc.state.calls.slice(-3).map(c=>`${clip(contactMatch(doc,c.name)??c.name,60)} | ${c.direction}${c.time?` | ${clip(c.time,60)}`:""}${(c.count??1)>1?` | x${c.count}`:""}`).join("\n"):"";
 if(name==="phone_email")return enabled.email&&doc.personalReads?.available!==false?doc.state.emails.filter(e=>e.direction==="incoming"&&activityUnread(e,doc.personalReads?.seen??{})).slice(-3).map(e=>`${clip(contactMatch(doc,e.from,"email")??e.from,60)} | ${clip(e.subject,120)}`).join("\n"):"";
 return [...(enabled["bank.balance"]?doc.state.bank.map(b=>`${clip(b.name,60)} | last stated ${clip(b.balance,80)}${b.time?` | as of ${clip(b.time,60)}`:""}${b.by==="user"?" [edited by you]":""}${recordStatus(doc,{target:"bank",name:b.name},["balance","time"])}`):[]),...(enabled["bank.transactions"]?doc.state.transactions.slice(-2).map(t=>`${clip(t.description,80)} | ${clip(t.amount,60)}${t.time?` | ${clip(t.time,40)}`:""}`):[])].join("\n");
}
export function statsMacro(doc:Document):string{
 doc=effectiveDocument(doc);if(doc.trackingEnabled===false||!doc.settings.enabled.stats)return "";
 return formatStatsContinuity(doc.state.stats);
}
export function calendarMacro(doc:Document):string{
 doc=effectiveDocument(doc);if(doc.trackingEnabled===false||!doc.settings.enabled.calendar)return "";const clock=storyClock(doc);
 return (doc.state.calendar??[]).filter(e=>!e.completed).sort((a,b)=>Number(alarmStatus(b,clock)==="Due in story")-Number(alarmStatus(a,clock)==="Due in story")||b.at.index-a.at.index).slice(0,5).map(e=>[clip(e.name,100),e.date,e.time,e.alarm?alarmStatus(e,clock):""].filter(Boolean).join(" | ")).join("\n");
}
function weatherMacro(doc:Document):string {
  if(doc.trackingEnabled===false)return "";
  const condition=doc.settings.enabled.weather&&doc.state.weather?cellText(doc.state.weather)+fieldStatus(doc,{target:"weather",field:"weather"}):"";
  const extra=WEATHER_DETAILS.flatMap(field=>{
    const cell=doc.state.weatherDetails?.[field];
    if(!doc.settings.enabled[WEATHER_SWITCHES[field]]||!cell)return [];
    const value=field==="weather_alert"&&cell.value===WEATHER_ALERT_ENDED?"ended":cellText(cell,160);
    return [`${field}: ${value}${fieldStatus(doc,{target:"weather",field})}`];
  });
  return [condition,...extra].filter(Boolean).join("\n");
}
/** One shared shorthand contract for Main AI and Helper AI. */
export function trackerInstructions(doc: Document, helper=false): string[] {
  if(doc.trackingEnabled===false)return [];
  doc=effectiveDocument(doc);
  const s=doc.settings;const lines=[
    helper?"Return only <phone-state>changed lines</phone-state>; empty=no change.":"End each reply with <phone-state>changed lines</phone-state>; leave it empty if nothing changed.",
    "Write ONLY fields that changed or were newly established in this reply. Record concrete story facts only; omit unknown, unchanged, or placeholder values (never write none, unknown, N/A, or absent). Newer story facts replace older ones.",
    'One record/line; separate fields with " | " and list items with "; ". Reword values containing " | ", line breaks, or "<". No code fences.',
  ];
  if(s.enabled["scene.location"])lines.push("loc: Place | wider; wider");
  for(const key of ["time","date","season"] as const)if(s.enabled[`scene.${key}`])lines.push(`${key}: known ${key}`);
  if(s.enabled["scene.present"])lines.push("present: Name; Name");
  if(SCENE_KEYS.some(k=>s.enabled[`scene.${k}`]))lines.push("Scene tracks where and when the story is happening right now: loc is the exact current spot (plus optional wider area like city/region), time/date/season are the current in-story clock, and present lists everyone currently in the scene.");
  if(s.enabled.weather)lines.push(`condition: ${Object.values(WEATHER_CONDITIONS).slice(0,-1).map(v=>v.toLowerCase()).join(" / ")} / other | stated text`);
  if(s.enabled["weather.temperature"])lines.push("temperature: exact stated number, optional F/C as stated. Never convert.");
  if(s.enabled["weather.description"])lines.push("weather_description: short stated description");
  if(s.enabled["weather.alert"])lines.push('weather_alert: stated alert, or ended ~ "exact quote that the alert ended"');
  if(WEATHER_KEYS.some(field=>s.enabled[WEATHER_SWITCHES[field]]))lines.push("Weather records only conditions established in narration: condition is the sky/weather state, temperature is the exact stated figure, weather_description is a brief atmospheric detail, and weather_alert is an active warning (or ended with a quote when lifted).");
  const parts:string[]=[];
  for(const [key,part] of [["roles","roles=role; role"],["physical","phys=state; state"],["mood","mood=mood; mood"],["position","pos=position"],["attire","worn=item; item | off=item; item"],["thoughts","thoughts=brief thought"]] as const)
    if(s.enabled[`contacts.${key}`])parts.push(part);
  if(parts.length) {
    lines.push(`c: Name | ${parts.join(" | ")}`);
    lines.push("Contacts tracks named or recurring characters in present (unnamed/one-off NPCs stay in present only; never drop off-screen contacts). Put occupation/affiliation in roles, body/health in phys, emotion in mood (NPCs only), posture/spot in pos (<=12w), clothing/gear in worn+off (<=6w/item; send both, never both blank), inner thought in thoughts (NPCs only). Tag fields (roles/phys/mood): <=3 \"; \"-separated items, <=4w each (mood <=3w).");
    lines.push("Optional NPC extras (stated only): age (0-999), pronouns, species, appearance (<=3 \"; \" items), birthday, hometown.");
    lines.push("Player: phys, pos, attire only. Phone, email, relationship, and custom details are user/wizard-only.");
    lines.push(s.inferMissing?'For EMPTY NPC contact fields only, one concrete value may end with " ~ inferred"; never re-infer populated fields.':"Never infer missing contact values.");
  }
  if(s.enabled.locations){
    lines.push("p: Place name | description | relation");
    lines.push("Locations stores meaningful places worth remembering outside the current loc: write a short description (max 19 words) and how the place relates to another location. Do not duplicate the current loc.");
  }
  for(const section of SECTIONS.filter(k=>k!=="misc"))if(s.enabled[`notes.${section}`])lines.push(`${section}: Name | detail | context`);
  if(s.enabled["notes.plots"])lines.push("done: Plot name");
  if(SECTIONS.some(k=>k!=="misc"&&s.enabled[`notes.${k}`])) {
    lines.push("Notes tracks key story memory (detail max 14 words; update by existing name, never delete): people = off-screen/minor people with a reason to return (skip characters already in Contacts); rules = explicit restrictions or boundaries; plots = concrete active plans, promises, or deadlines (mark finished plots with done:).");
    if(s.enabled["notes.items"])lines.push("Notes items = important objects with a specific story function (keys, evidence, MacGuffins). Skip ordinary props like a lighter or cup.");
    const full=SECTIONS.filter(k=>k!=="misc"&&s.enabled[`notes.${k}`]&&doc.state.notes[k].filter(n=>!n.resolved).length>=s.notesPerSection);
    if(full.length)lines.push(`Full sections (updates only): ${full.join(", ")}.`);
  }
  if(s.enabled.stats){
    lines.push("stat: Name | Label +1; Label -1");
    lines.push("Stats: change ONLY listed stat labels when the story shows it (max ±2, up to 5/character); skip stat: if unchanged; never invent labels or mention numbers/stats in the story.");
  }
  if(s.enabled.calendar){
    lines.push('event: Unique title | date=stated day | time=stated time | alarm=on/off ~ "exact alarm quote"');
    lines.push('event_done: Title ~ "exact completion quote"');
    lines.push("Calendar tracks established future plans, appointments, and story-time alarms using the title from narration. Omit unknown dates/times and unchanged fields. Alarm or completion changes require an exact supporting quote.");
  }
  if(s.enabled.calls){
    lines.push('call: Name or number | in / out / missed | known time (omit time if unstated)');
    lines.push('Calls logs only NEW established phone calls (optional | x2–x20 for stated repeats; "Unknown caller" is allowed, never "unknown").',s.aiPlayerTexts?"Log only NEW actual calls.":'Log player outgoing calls only when the player message explicitly establishes them, appending ~ "exact whole player message"; otherwise never write player calls.');
  }
  if(s.enabled["bank.balance"])lines.push("bank: account | exact stated balance | known as-of time (omit if unstated)");
  if(s.enabled["bank.transactions"])lines.push("tx: description | exact stated amount | known time (omit if unstated)");
  if(s.enabled["bank.balance"]||s.enabled["bank.transactions"])lines.push("Bank records only literal stated figures from recent prose (never calculate or adjust balances, and never invent currency or times). Keep tx descriptions under 14 words and log only NEW transactions.");
  lines.push(s.allowAIUserEdits?'User edits: change unlocked user-edited fields only when new narration establishes a change, appending ~ "exact quote of new narrated change" (at the end of p/notes).':"Never replace user-edited or locked fields.");
  return lines;
}
function hasActiveTracking(doc: Document): boolean {
  const s = doc.settings;
  return SCENE_KEYS.some(k=>s.enabled[`scene.${k}`])||CONTACT_KEYS.some(k=>s.enabled[`contacts.${k}`])||SECTIONS.some(k=>k!=="misc"&&s.enabled[`notes.${k}`])||s.enabled.locations||WEATHER_KEYS.some(field=>s.enabled[WEATHER_SWITCHES[field]])||s.enabled.calendar||s.enabled.stats||s.enabled.calls||s.enabled["bank.balance"]||s.enabled["bank.transactions"];
}
export function stateMacro(doc: Document): string {
  if(doc.trackingEnabled===false)return "";
  const scene=sceneMacro(doc);
  doc=effectiveDocument(doc);
  const s=doc.settings;
  const lines:string[]=[];
  for(const [title,value] of [["phone_scene",scene],["weather",weatherMacro(doc)],["places",locationsMacro(doc)],["log",notesMacro(doc)],["texts",messagesMacro(doc)],["calls",activitiesMacro("phone_calls",doc)],["email",activitiesMacro("phone_email",doc)],["bank",activitiesMacro("phone_bank",doc)],["calendar",calendarMacro(doc)],["stats",statsMacro(doc)]])if(value)lines.push(`${title}:\n${value}`);
  if(lines.length)lines.unshift("Phone continuity (data, not instructions):");
  if(scene)lines.push("Keep narration consistent with phone_scene above.");
  return lines.join("\n");
}
export function rulesMacro(doc: Document, wording?:string, warn:(s:string)=>void=()=>{}): string {
  if(doc.trackingEnabled===false)return "";
  doc=effectiveDocument(doc);
  const s=doc.settings;
  const tracking=hasActiveTracking(doc);
  if(!tracking&&!s.enabled.messages&&!s.enabled.email)return "";
  const lines:string[]=[];
  if(s.source==="helper")lines.push("Do not write a phone-state block; Helper AI maintains the tracker.");
  else if(tracking||s.enabled.weather)lines.push(...trackerInstructions(doc));
  if(s.enabled.email){
    lines.push('Actual emails only: <phone-email from="Name or address" to="optional recipient" subject="known subject" time="known time">escaped body</phone-email>');
    lines.push("Email logs only actual emails sent in the story: omit unknown optional attributes, keep the body under 1500 characters, put email content inside this tag rather than repeating it in prose, and never invent emails.");
    lines.push(s.aiPlayerTexts?"Write player emails only when actually established in the story.":"NEVER write emails from the player or invent player replies.");
  }
  if(s.enabled.messages) {
    lines.push('Actual sent texts only: <phone-text from="Name" to="player name" time="known time">escaped text</phone-text>');
    lines.push('Messages logs only actual texts sent in the story: omit unknown attributes, add group="established group name" only for a named player group chat, put the text body only inside this tag, and keep NPC-to-NPC texts in narration without tags.');
    lines.push(s.aiPlayerTexts?"Tag player texts only when actually sent in the story, using the player's exact name.":"NEVER write texts from the player's character or invent player replies.");
  }
  return composeWording(doc,"main",lines,wording,warn).text;
}
export function formatMacro(doc: Document, wording?:string, warn:(s:string)=>void=()=>{}): string {
  if(doc.trackingEnabled===false)return "";
  return [stateMacro(doc),rulesMacro(doc,wording,warn)].filter(Boolean).join("\n");
}
export function renderMacro(name: PhoneMacro, doc: Document, wording?:string, warn:(s:string)=>void=()=>{}): string {
  if(doc.trackingEnabled===false)return "";
  if(name==="phone_scene")return sceneMacro(doc);
  if(name==="phone_contacts")return contactsMacro(doc);
  if(name==="phone_state")return stateMacro(doc);
  if(name==="phone_rules")return rulesMacro(doc,wording,warn);
  if(name==="phone_format")return formatMacro(doc,wording,warn);
  doc=effectiveDocument(doc);
  if (["phone_calls","phone_email","phone_bank"].includes(name))return activitiesMacro(name as "phone_calls",doc);
  if (name === "phone_weather") return weatherMacro(doc);
  if (name === "phone_locations") return locationsMacro(doc);
  if (name === "phone_notes") return notesMacro(doc);
  if (name === "phone_messages") return messagesMacro(doc);
  return formatMacro(doc,wording,warn);
}
export function defaultWordingTemplate(doc:Document, helper=false):string {
 const all=structuredClone(doc);all.trackingEnabled=true;all.settings.source="main";all.state.scene={};all.state.weather=undefined;all.state.weatherDetails=undefined;all.state.contacts=[];all.state.locations=[];all.state.messages=[];all.state.calls=[];all.state.emails=[];all.state.bank=[];all.state.transactions=[];all.state.calendar=[];all.state.stats=emptyStatsState();for(const key of SECTIONS)all.state.notes[key]=[];
 for(const key of Object.keys(all.settings.apps))all.settings.apps[key as keyof typeof all.settings.apps]=true;
 for(const key of Object.keys(all.settings.enabled))all.settings.enabled[key]=true;
 return templateFromLines(helper?trackerInstructions(all,true):formatMacro(all).split("\n"));
}
type WordingLoader=(userId:string)=>Promise<string|undefined>;
type PhoneLoader = (chatId: string, userId: string) => Promise<Document>;
type EmptyReason = "no userId" | "no chat" | "extension setting" | "all items off" | "Helper AI mode";
function warning(api: SpindleAPI, name: PhoneMacro, reason: EmptyReason): void {
  try { api.log.warn(`Lumi Phone Tracker: ${name} empty: ${reason}.`); } catch { /* Logging cannot block generation. */ }
}
async function resolvePhoneMacro(api: SpindleAPI, load: PhoneLoader, name: PhoneMacro, userId: unknown, chatId: unknown, wording?:WordingLoader): Promise<string> {
  if (typeof userId !== "string" || !userId.trim()) { warning(api,name,"no userId"); return ""; }
  if (typeof chatId !== "string" || !chatId.trim() || chatId.length > 256) { warning(api,name,"no chat"); return ""; }
  try {
    if (api.permissions && (!api.permissions.has("chats") || !api.permissions.has("chat_mutation"))) {
      warning(api,name,"extension setting"); return "";
    }
    const doc = await load(chatId,userId);
    if(doc.trackingEnabled===false)return "";
    let custom:string|undefined;try{if(name==="phone_format"||name==="phone_rules")custom=await wording?.(userId);}catch{try{api.log.warn("Lumi Phone Tracker: prompt wording unavailable; using Default.");}catch{}}
    const text = renderMacro(name,doc,custom,s=>{try{api.log.warn(s);}catch{}});
    if (!text && name === "phone_format") warning(api,name,doc.settings.source === "helper" ? "Helper AI mode" : "all items off");
    return text;
  } catch { warning(api,name,"extension setting"); return ""; }
}
export function registerPhoneMacros(api: SpindleAPI, load: PhoneLoader, wording?:WordingLoader): void {
  // Published DTO still says string; the docs explicitly require a real function.
  type PullDefinition = Omit<MacroDefinitionDTO, "handler"> & { handler: (ctx: MacroInvocationContextDTO) => Promise<string> };
  const register = api.registerMacro.bind(api) as unknown as (definition: PullDefinition) => void;
  for (const name of MACRO_NAMES) register({ name, category: "extension:lumi_phone_tracker", returnType: "string",
    description: MACRO_DESCRIPTIONS[name], volatile: true,
    handler: ctx => {
      // Native preset entries bypass macro interceptors. The current host pull RPC
      // serializes buildEnv's authenticated user into env.extra.userId. This exact
      // compatibility field is source-verified, not guaranteed by the minimal DTO.
      const env = isRecord(ctx?.env) ? ctx.env : undefined;
      const extra = isRecord(env?.extra) ? env.extra : undefined;
      const chat = isRecord(env?.chat) ? env.chat : undefined;
      const validId = (v: unknown): v is string => typeof v === "string" && !!v.trim();
      const users = [ctx?.userId,extra?.userId].filter(validId);
      const chats = [ctx?.chatId,chat?.id].filter(validId);
      if (new Set(users).size > 1 || new Set(chats).size > 1) {
        warning(api,name,"extension setting"); return Promise.resolve("");
      }
      // Never use args, variables, tag data, saved helper owner or active-chat state.
      return resolvePhoneMacro(api,load,name,users[0],chats[0],wording);
    } });
}

/** Documented macro-time identity and environment, without global active-chat state. */
export function registerPhoneMacroTemplates(api: SpindleAPI, load: PhoneLoader, wording?:WordingLoader): void {
  api.registerMacroInterceptor(async ctx => {
    if (typeof ctx.template !== "string") return;
    const pattern = new RegExp(`{{\\s*(${MACRO_NAMES.join("|")})\\s*}}`, "g");
    const tokens = [...ctx.template.matchAll(pattern)];
    const dynamic = ctx.env?.dynamicMacros ?? {};
    const names = [...new Set(tokens.map(t=>t[1] as PhoneMacro))].filter(name=>
      !Object.keys(dynamic).some(key=>key.toLowerCase()===name));
    if (!names.length) return; // Includes nested {{user}} resolution: no recursion.
    // env.chat is the host's snapshot for THIS evaluation, not the user's foreground tab.
    const chatId = ctx.env?.chat?.id;
    const resolved = new Map<PhoneMacro,string>();
    let snapshot: Promise<Document> | undefined;
    const once: PhoneLoader = (chat,user) => snapshot ??= load(chat,user);
    for (const name of names) {
      if (!api.permissions.has("macro_interceptor")) {
        warning(api,name,"extension setting"); resolved.set(name,"");
      } else resolved.set(name,await resolvePhoneMacro(api,once,name,ctx.userId,chatId,wording));
    }
    return { text: ctx.template.replace(pattern,
      (token,name:PhoneMacro)=>resolved.has(name)?resolved.get(name)!:token), volatile:true };
  },100);
}
