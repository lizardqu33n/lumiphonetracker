import { WEATHER_EXTRAS, WEATHER_SWITCHES, type WeatherDetail } from "./weather-fields";
import type {ContactInfo} from "./contact-info";
import { isRecord } from "./shared";

export const SCENE_KEYS = ["location", "time", "date", "present", "season"] as const;
export const CONTACT_KEYS = ["roles", "physical", "mood", "position", "attire", "thoughts"] as const;
export const EXTRA_CONTACT_KEYS = ["age", "pronouns", "species", "appearance", "birthday", "hometown"] as const;
export const ALL_CONTACT_KEYS = [...CONTACT_KEYS, ...EXTRA_CONTACT_KEYS] as const;
export const SECTIONS = ["people", "items", "rules", "plots", "misc"] as const;
export const SWITCHES = [...SCENE_KEYS.map(k => `scene.${k}`), ...CONTACT_KEYS.map(k => `contacts.${k}`),
  ...SECTIONS.map(k => `notes.${k}`), "locations", ...Object.values(WEATHER_SWITCHES), "weather.time", "weather.date", "messages","calls","email","bank.balance","bank.transactions","calendar","stats"] as const;
export type SceneKey = typeof SCENE_KEYS[number];
export type ContactKey = typeof CONTACT_KEYS[number];
export type ExtraContactKey = typeof EXTRA_CONTACT_KEYS[number];
export type AnyContactKey = typeof ALL_CONTACT_KEYS[number];
export type Section = typeof SECTIONS[number];
export type Value = string | string[] | { name: string; wider: string[] } | { worn: string[]; removed: string[] };
export interface Origin { id: string; index: number; variant: string }
export interface Cell { value: Value; by: "ai" | "user"; at: Origin; inferred: boolean }
export interface Change { value: Value; evidence?: string; inferred?: boolean }
export interface ContactPatch { name: string; fields: Partial<Record<AnyContactKey, Change>> }
export interface PlacePatch { name: string; description?: string; relation?: string; evidence?: string }
export interface NotePatch { name: string; detail?: string; context?: string; resolved?: boolean; evidence?: string }
export interface CallData {name:string;direction:"in"|"out"|"missed";time?:string;count?:number;source?:string;evidence?:string}
export interface BankData {name:string;balance:string;time?:string;evidence?:string}
export interface TransactionData {description:string;amount:string;time?:string}
export interface EmailData {from:string;to?:string;subject:string;body:string;time?:string}
export type ActivityEntry<T> = T & {id:string;at:Origin;by:"ai"|"user";legacyIds?:string[]};
export interface Patch {
  calendar?:import("./calendar").CalendarPatch[];
  stats?:import("./stats").StatPatch[];
  calls?:CallData[];bank?:BankData[];transactions?:TransactionData[];
  scene: Partial<Record<SceneKey, Change>>; weather?: Change; weatherDetails?: Partial<Record<WeatherDetail, Change>>;
  contacts: ContactPatch[]; locations: PlacePatch[]; notes: Partial<Record<Section, NotePatch[]>>;
}
export interface TextData { from: string; text: string; time?: string; to?: string; group?:string }
export interface SavedMessage extends TextData { authoredByUser?:boolean; originalFrom?:string;originalTo?:string; id: string; direction: "incoming" | "outgoing"; at: Origin; date?:string }
export interface Contact { info?:ContactInfo;matchHint?:string;name: string; player: boolean; fields: Partial<Record<AnyContactKey, Cell>>; lastSeen?: string; editedByUser?: boolean; addedBySetup?:boolean }
export interface Place { name: string; description: string; relation: string; at: Origin; by: "ai" | "user"; updated: boolean }
export interface Note { name: string; detail: string; context: string; resolved: boolean; sendToAI: boolean;
  at: Origin; by: "ai" | "user"; addedByUser: boolean; updated: boolean }
export interface State {
  calendar:import("./calendar").CalendarEvent[];
  stats:import("./stats").StatsState;
  userVersions?:Record<string,{value:unknown;at:Origin}>;
  calls:ActivityEntry<CallData>[];bank:ActivityEntry<BankData>[];transactions:ActivityEntry<TransactionData>[];emails:(ActivityEntry<EmailData>&{direction:"incoming"|"outgoing"})[];
  scene: Partial<Record<SceneKey, Cell>>; weather?: Cell; weatherDetails?: Partial<Record<WeatherDetail, Cell>>; contacts: Contact[]; locations: Place[];
  notes: Record<Section, Note[]>; messages: SavedMessage[]; notices: string[];
}
export const CORE_APPS = ["Scene","Weather","Locations","Notes","Contacts","Messages"] as const;
export const OPTIONAL_APPS=["Calls","Email","Bank","Calendar","Stats"] as const;
export const ALL_APPS=[...CORE_APPS,...OPTIONAL_APPS] as const;
export type CoreApp=typeof ALL_APPS[number];
export const APP_FIELDS:Record<CoreApp,string[]>={Scene:SCENE_KEYS.map(k=>`scene.${k}`),Weather:[...Object.values(WEATHER_SWITCHES),"weather.time","weather.date"],Locations:["locations"],Notes:SECTIONS.map(k=>`notes.${k}`),Contacts:CONTACT_KEYS.map(k=>`contacts.${k}`),Messages:["messages"],Calls:["calls"],Email:["email"],Bank:["bank.balance","bank.transactions"],Calendar:["calendar"],Stats:["stats"]};
export interface Settings {
  weatherUnit:"F"|"C";
  apps:Record<CoreApp,boolean>;
  allowAIUserEdits:boolean;fakeAddresses:boolean;fakeDomain:string;
  enabled: Record<string, boolean>; aiPlayerTexts: boolean; inferMissing: boolean;
  keepTexts: number; keepTrackers: number; notesPerSection: number; logLines: number;
  source: "main" | "helper";
  connection_id: string | null; helperMessages: number;
}
export interface HelperEntry { id: string; at: Origin; sources: { id: string; signature: string }[]; values: Record<string, unknown>; prose: string }
export interface ManualEdit {
  source?:"setup"|"merge"|"lock";editedFields?:string[];
  playerAtEdit?:boolean;
  playerWritingAllowed?:boolean;
  id: string; after: string | null; index: number;
  target: "scene" | "weather" | "contact" | "location" | "note" | "call" | "email" | "bank" | "transaction" | "calendar" | "stat";
  name?: string; rename?: string; field?: string; section?: Section; value?: unknown; remove?: boolean;
}
export interface Accepted { bankProof?:BankData[];at: Origin; patch: Patch; emails?:EmailData[]; texts: TextData[]; role: "user" | "assistant"; name?: string; prose: string }
export interface Document {
  manualUndo?:import("./manual-undo").UndoRecord;
  checkpoint?:{version:1;id:string;index:number;signature:string;lastUser?:import("./engine").StoryRow};
  trackingEnabled?:boolean; // Missing on existing chats means enabled; fresh stores opt in explicitly.
  fieldLocks?:Record<string,boolean>;contactSendToAI?:Record<string,boolean>;userEditAdmissions?:string[];
  contactMerges?:Record<string,{from:string;into:string;after:string|null;index:number}>;
  mergeArchive?:unknown[];
  contactInfo?:Record<string,ContactInfo>;
  portraits?:Record<string,string>;
  callAdmissions?:string[];calendarAdmissions?:string[];
  personalReads?:{seen:Record<string,string>;available?:boolean};
  schema: 2; chatId: string; revision: number; settings: Settings; edits: ManualEdit[];
  accepted: Accepted[]; state: State; playerNames: string[]; legacy?: unknown;
  rejected: string[];
  notices: string[];
  inferences: string[];
  currentPlayer?: string;
  helperOwner?: string;
  helperEntries: HelperEntry[];
  helperAttempts: string[];
}
export const normalize = (name: string) => name.replaceAll("\u2800", " ").normalize("NFKC").trim().toLocaleLowerCase("en-US").split(" ").filter(Boolean).join(" ");
export function defaults(): Settings {
  return { weatherUnit:"F",allowAIUserEdits:false,fakeAddresses:false,fakeDomain:"lumi.verse",apps:Object.fromEntries(ALL_APPS.map(a=>[a,(CORE_APPS as readonly string[]).includes(a)])) as Record<CoreApp,boolean>, enabled: Object.fromEntries(SWITCHES.map(k => [k, k !== "contacts.thoughts" && !(WEATHER_EXTRAS as readonly string[]).includes(k)])), aiPlayerTexts: false,
    inferMissing: false, keepTexts: 3, keepTrackers: 0, notesPerSection: 10, logLines: 20, source: "main", connection_id: null, helperMessages: 3 };
}
export function readSettings(input: unknown): Settings {
  if (!isRecord(input)) throw new Error("Invalid settings");
  const out = defaults();
  for (const key of Object.keys(input)) {
    if (!(key in out)) throw new Error("Unknown setting");
    if(key==="apps") {
      if(!isRecord(input.apps))throw new Error("Invalid apps");
      for(const [app,on]of Object.entries(input.apps)){if(!ALL_APPS.includes(app as CoreApp)||typeof on!=="boolean")throw new Error("Invalid app");out.apps[app as CoreApp]=on;}
    } else if (key === "enabled") {
      if (!isRecord(input.enabled)) throw new Error("Invalid switches");
      for (const [name, value] of Object.entries(input.enabled)) {
        if (!SWITCHES.includes(name as never) || typeof value !== "boolean") throw new Error("Invalid switch");
        out.enabled[name] = value;
      }
    } else if (["aiPlayerTexts", "inferMissing","allowAIUserEdits","fakeAddresses"].includes(key)) {
      if (typeof input[key] !== "boolean") throw new Error("Invalid switch");
      Object.assign(out, { [key]: input[key] });
    } else if(key==="weatherUnit"){
      if(input.weatherUnit!=="F"&&input.weatherUnit!=="C")throw Error("Choose F or C.");out.weatherUnit=input.weatherUnit;
    } else if(key==="fakeDomain"){
      if(typeof input.fakeDomain!=="string"||input.fakeDomain.length>150||!/^([a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z](?:[a-z0-9-]*[a-z0-9])?$/i.test(input.fakeDomain))throw Error("Use a domain such as lumi.verse, without @ or a web address.");out.fakeDomain=input.fakeDomain.toLowerCase();
    } else if (key === "connection_id") {
      if (input.connection_id !== null && (typeof input.connection_id !== "string" || !input.connection_id || input.connection_id.length > 256)) throw new Error("Invalid connection");
      out.connection_id = input.connection_id;
    } else if (key === "source") {
      if (input.source !== "main" && input.source !== "helper") throw new Error("Invalid source");
      out.source = input.source;
    } else {
      const n = input[key];
      if (typeof n !== "number" || !Number.isSafeInteger(n) || n < (key === "keepTrackers" ? 0 : key === "notesPerSection" ? 3 : 1) ||
        (key === "notesPerSection" && n > 30) || (key === "helperMessages" && n > 10)) throw new Error("Invalid number");
      Object.assign(out, { [key]: n });
    }
  }
  if(input.apps===undefined)for(const app of CORE_APPS)out.apps[app]=app==="Weather"&&typeof out.enabled.weather==="boolean"&&isRecord(input.enabled)&&input.enabled["weather.temperature"]===undefined?out.enabled.weather:APP_FIELDS[app].some(k=>out.enabled[k]);
  return out;
}
export function effectiveDocument<T extends {settings:Settings}>(doc:T):T {
  const enabled={...doc.settings.enabled};for(const app of ALL_APPS)if(!doc.settings.apps[app])for(const key of APP_FIELDS[app])enabled[key]=false;
  return {...doc,settings:{...doc.settings,enabled}};
}
export const emptyPatch = (): Patch => ({ scene: {}, contacts: [], locations: [], notes: {} });
export const emptyState = (): State => ({ calendar:[],stats:{fields:[],characters:[]},calls:[],bank:[],transactions:[],emails:[],scene: {}, contacts: [], locations: [], notes: { people: [], items: [], rules: [], plots: [], misc: [] }, messages: [], notices: [] });
export const emptyDocument = (chatId: string): Document => ({ contactInfo:{},schema: 2, chatId, revision: 0,
  settings: defaults(), edits: [], accepted: [], state: emptyState(), playerNames: [], rejected: [], notices: [], inferences: [], helperEntries: [], helperAttempts: [] });
