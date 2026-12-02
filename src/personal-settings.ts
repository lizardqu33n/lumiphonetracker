import { WEATHER_EXTRAS } from "./weather-fields";
import { ALL_APPS, SWITCHES, defaults, readSettings, type Settings } from "./model";
import { isRecord } from "./shared";
import { STATS_MAX_FIELDS, STATS_DEFAULT_MIN, STATS_DEFAULT_MAX, STATS_DEFAULT_START, type StatKind } from "./stats";
export const SYNTAX_TOKEN = "[[phone_syntax]]";
export type WordingTarget = "main" | "helper";
export type PresetSettings = Pick<Settings,"apps"|"enabled"|"notesPerSection"|"logLines"|"keepTrackers"|"keepTexts"> & Partial<Pick<Settings,"aiPlayerTexts"|"allowAIUserEdits">>;
export interface SettingsPreset { id:string; name:string; settings:PresetSettings }
export interface PromptWording { id:string; name:string; text:string }
export interface StatsPresetField { label:string; kind:StatKind; min?:number; max?:number; start?:number; sendToAI?:boolean }
export interface StatsPreset { id:string; name:string; fields:StatsPresetField[] }
export interface PersonalSettings { autoStartNewChats:boolean;autoStartSince:number;revision:number; presets:SettingsPreset[]; statsPresets:StatsPreset[]; wordings:Record<WordingTarget,PromptWording[]>; selected:Record<WordingTarget,string> }
export const emptyPersonal=():PersonalSettings=>({autoStartNewChats:false,autoStartSince:0,revision:0,presets:[],statsPresets:[],wordings:{main:[],helper:[]},selected:{main:"default",helper:"default"}});
function validateStatsPresetFields(value:unknown):StatsPresetField[] {
 if(!Array.isArray(value)||!value.length||value.length>STATS_MAX_FIELDS)throw Error("Add at least one stat field first.");
 const seen=new Set<string>();
 const out:StatsPresetField[]=[];
 for(const raw of value){
  if(!isRecord(raw)||(raw.kind!=="number"&&raw.kind!=="text"))throw Error("Invalid stat field.");
  const label=typeof raw.label==="string"?raw.label.trim().replace(/\s+/g," "):"";
  if(!label||label.length>24||/[\r\n<>|:]/.test(label))throw Error("Invalid stat field label.");
  const key=label.toLowerCase();
  if(seen.has(key))continue;
  seen.add(key);
  const sendToAI=typeof raw.sendToAI==="boolean"?raw.sendToAI:undefined;
  if(raw.kind==="number"){
   const min=typeof raw.min==="number"&&Number.isFinite(raw.min)?Math.trunc(raw.min):STATS_DEFAULT_MIN;
   const max=typeof raw.max==="number"&&Number.isFinite(raw.max)?Math.trunc(raw.max):STATS_DEFAULT_MAX;
   if(min>max)throw Error("Stat min cannot exceed max.");
   const start=typeof raw.start==="number"&&Number.isFinite(raw.start)?Math.trunc(raw.start):Math.max(min,Math.min(max,STATS_DEFAULT_START));
   if(start<min||start>max)throw Error("Stat start must be between min and max.");
   out.push({label,kind:"number",min,max,start,...(sendToAI!==undefined?{sendToAI}:{})});
  }else out.push({label,kind:"text",...(sendToAI!==undefined?{sendToAI}:{})});
 }
 if(!out.length)throw Error("Add at least one stat field first.");
 return out;
}
export const presetSnapshot=(s:Settings):PresetSettings=>({apps:{...s.apps},enabled:{...s.enabled},notesPerSection:s.notesPerSection,logLines:s.logLines,keepTrackers:s.keepTrackers,keepTexts:s.keepTexts,aiPlayerTexts:s.aiPlayerTexts,allowAIUserEdits:s.allowAIUserEdits});
export function validatePreset(value:unknown):PresetSettings {
 const required=["apps","enabled","notesPerSection","logLines","keepTrackers","keepTexts"],optional=["aiPlayerTexts","allowAIUserEdits"];
 if(!isRecord(value)||required.some(k=>!Object.hasOwn(value,k))||Object.keys(value).some(k=>![...required,...optional].includes(k))||optional.some(k=>Object.hasOwn(value,k)&&typeof value[k]!=="boolean"))throw Error("Invalid preset");
 const apps=value.apps,enabled=value.enabled;
 if(!isRecord(apps)||ALL_APPS.some(k=>typeof apps[k]!=="boolean"&&!((k==="Calendar"||k==="Stats")&&apps[k]===undefined))||!isRecord(enabled)||SWITCHES.some(k=>typeof enabled[k]!=="boolean"&&!(enabled[k]===undefined&&([...WEATHER_EXTRAS,"weather.temperature","calendar","stats"] as readonly string[]).includes(k))))throw Error("Invalid preset");
 const settings=presetSnapshot(readSettings(value));
 // Legacy profiles never recorded these permissions. Keep their previous apply behavior.
 for(const key of ["aiPlayerTexts","allowAIUserEdits"] as const)if(!Object.hasOwn(value,key))delete settings[key];
 return settings;
}
export function builtInPresets():SettingsPreset[] {
 const minimal=defaults();for(const app of ALL_APPS)minimal.apps[app]=["Scene","Weather","Messages"].includes(app);
 return [{id:"default",name:"Default",settings:presetSnapshot(defaults())},{id:"minimal",name:"Minimal",settings:presetSnapshot(minimal)}];
}
function name(value:unknown):string {if(typeof value!=="string"||!value.trim()||value.trim().length>40||/[\r\n<>]/.test(value))throw Error("Use a name of 1 to 40 characters.");return value.trim();}
function target(value:unknown):WordingTarget {if(value!=="main"&&value!=="helper")throw Error("Invalid wording");return value;}
export const validWording=(value:unknown):value is string=>typeof value==="string"&&!!value.trim()&&value.length<=4000;
export function readPersonal(value:unknown,warn:(s:string)=>void=()=>{}):PersonalSettings {
 const out=emptyPersonal();if(!isRecord(value))return out;
 out.autoStartNewChats=value.autoStartNewChats===true;out.autoStartSince=typeof value.autoStartSince==="number"&&Number.isFinite(value.autoStartSince)?Math.max(0,value.autoStartSince):0;
 out.revision=Number.isSafeInteger(value.revision)&&Number(value.revision)>=0?Number(value.revision):0;
 if(Array.isArray(value.presets))for(const p of value.presets.slice(0,20))try {if(!isRecord(p)||typeof p.id!=="string"||["default","minimal"].includes(p.id)||out.presets.some(x=>x.id===p.id))throw Error();out.presets.push({id:p.id,name:name(p.name),settings:validatePreset(p.settings)});}catch{warn("Lumi Phone Tracker: invalid saved preset ignored.");}
 if(Array.isArray(value.statsPresets))for(const sp of value.statsPresets.slice(0,20))try {if(!isRecord(sp)||typeof sp.id!=="string"||["dnd","romance","survival"].includes(sp.id)||out.statsPresets.some(x=>x.id===sp.id))throw Error();out.statsPresets.push({id:sp.id,name:name(sp.name),fields:validateStatsPresetFields(sp.fields)});}catch{warn("Lumi Phone Tracker: invalid saved stats preset ignored.");}
 for(const t of ["main","helper"] as const) {
  if(isRecord(value.wordings)&&Array.isArray(value.wordings[t]))for(const w of value.wordings[t].slice(0,10)) {
   if(!isRecord(w)||typeof w.id!=="string"||w.id==="default"||out.wordings[t].some(x=>x.id===w.id))continue;
   try {out.wordings[t].push({id:w.id,name:name(w.name),text:validWording(w.text)?w.text:""});}catch{continue;}
  }
  const selected=isRecord(value.selected)?value.selected[t]:undefined;
  if(typeof selected==="string"&&out.wordings[t].some(w=>w.id===selected))out.selected[t]=selected;
  if(out.selected[t]!=="default"&&!validWording(out.wordings[t].find(w=>w.id===out.selected[t])?.text)){out.selected[t]="default";warn("Lumi Phone Tracker: invalid prompt wording; using Default.");}
 }
 return out;
}
export function selectedWording(p:PersonalSettings,t:WordingTarget):string|undefined {return p.wordings[t].find(w=>w.id===p.selected[t])?.text;}
// Non-security ids for presets/wordings. Backend injects crypto.randomUUID; this keeps the shared frontend bundle free of direct UUID calls.
let idSeq=0;const fallbackId=():string=>"p-"+Date.now().toString(36)+"-"+(++idSeq).toString(36)+"-"+Math.random().toString(36).slice(2,10);
export class PersonalStore {
 private queues=new Map<string,Promise<unknown>>();
 private io:{read(userId:string):Promise<unknown>;write(userId:string,value:PersonalSettings):Promise<void>;warn(text:string):void;uuid:()=>string};
 constructor(io:{read(userId:string):Promise<unknown>;write(userId:string,value:PersonalSettings):Promise<void>;warn(text:string):void;uuid?:()=>string}){this.io={...io,uuid:io.uuid??fallbackId};}
 private serial<T>(user:string,action:()=>Promise<T>):Promise<T>{if(!user.trim())return Promise.reject(Error("Missing user"));const task=(this.queues.get(user)??Promise.resolve()).catch(()=>{}).then(action);this.queues.set(user,task);const done=()=>{if(this.queues.get(user)===task)this.queues.delete(user);};void task.then(done,done);return task;}
 read(user:string):Promise<PersonalSettings>{return this.serial(user,async()=>readPersonal(await this.io.read(user),this.io.warn));}
 update(user:string,revision:number,change:unknown,snapshot?:Settings):Promise<PersonalSettings>{return this.serial(user,async()=>{
  const p=readPersonal(await this.io.read(user),this.io.warn);if(p.revision!==revision&&!(isRecord(change)&&change.kind==="wording_select"&&change.id==="default"))throw Error("Your saved choices changed. Reopen this section.");
  if(!isRecord(change))throw Error("Invalid change");
  if(change.kind==="preset_save") {if(!snapshot)throw Error("Open a chat first.");if(p.presets.length>=20)throw Error("You can save up to 20 presets.");const title=name(change.name);if([...builtInPresets(),...p.presets].some(x=>x.name.toLowerCase()===title.toLowerCase()))throw Error("Choose a different name.");p.presets.push({id:this.io.uuid(),name:title,settings:presetSnapshot(snapshot)});}
  else if(change.kind==="auto_start"){if(typeof change.value!=="boolean")throw Error("Invalid change");if(change.value&&!p.autoStartNewChats)p.autoStartSince=Math.floor(Date.now()/1000);p.autoStartNewChats=change.value;}
  else if(change.kind==="preset_update"){if(!snapshot)throw Error("Open a chat first.");const item=p.presets.find(x=>x.id===change.id);if(!item)throw Error("Built-in presets are read-only.");item.settings=presetSnapshot(snapshot);}
  else if(change.kind==="preset_rename"||change.kind==="preset_delete") {const i=p.presets.findIndex(x=>x.id===change.id);if(i<0)throw Error("Built-in presets are read-only.");if(change.kind==="preset_delete")p.presets.splice(i,1);else{const title=name(change.name);if([...builtInPresets(),...p.presets].some(x=>x.id!==change.id&&x.name.toLowerCase()===title.toLowerCase()))throw Error("Choose a different name.");p.presets[i].name=title;}}
  else if(change.kind==="wording_select") {const t=target(change.target);if(change.id!=="default"&&!p.wordings[t].some(w=>w.id===change.id))throw Error("Wording not found.");p.selected[t]=String(change.id);}
  else if(change.kind==="wording_save") {const t=target(change.target);if(!validWording(change.text)){this.io.warn("Lumi Phone Tracker: invalid prompt wording; using Default.");p.selected[t]="default";}else{const title=name(change.name);const old=p.wordings[t].find(w=>w.id===change.id);if(change.id==="default")throw Error("Default wording is read-only. Copy it first.");if(p.wordings[t].some(w=>w.id!==change.id&&w.name.toLowerCase()===title.toLowerCase())||title.toLowerCase()==="default")throw Error("Choose a different name.");if(old){old.name=title;old.text=change.text;}else{if(p.wordings.main.length+p.wordings.helper.length>=10)throw Error("You can save up to 10 custom wordings.");const w={id:this.io.uuid(),name:title,text:change.text};p.wordings[t].push(w);p.selected[t]=w.id;}}}
  else if(change.kind==="wording_delete"){const t=target(change.target),i=p.wordings[t].findIndex(w=>w.id===change.id);if(i<0)throw Error("Default wording is read-only.");p.wordings[t].splice(i,1);if(p.selected[t]===change.id)p.selected[t]="default";}
  else if(change.kind==="stats_preset_save"){if(p.statsPresets.length>=20)throw Error("You can save up to 20 stats presets.");const title=name(change.name);if(["d&d-style","visual novel / romance","survival"].includes(title.toLowerCase())||p.statsPresets.some(x=>x.name.toLowerCase()===title.toLowerCase()))throw Error("Choose a different name.");p.statsPresets.push({id:this.io.uuid(),name:title,fields:validateStatsPresetFields(change.fields)});}
  else if(change.kind==="stats_preset_update"){const item=p.statsPresets.find(x=>x.id===change.id);if(!item)throw Error("Built-in starters are read-only.");item.fields=validateStatsPresetFields(change.fields);}
  else if(change.kind==="stats_preset_rename"||change.kind==="stats_preset_delete"){const i=p.statsPresets.findIndex(x=>x.id===change.id);if(i<0)throw Error("Built-in starters are read-only.");if(change.kind==="stats_preset_delete")p.statsPresets.splice(i,1);else{const title=name(change.name);if(["d&d-style","visual novel / romance","survival"].includes(title.toLowerCase())||p.statsPresets.some(x=>x.id!==change.id&&x.name.toLowerCase()===title.toLowerCase()))throw Error("Choose a different name.");p.statsPresets[i].name=title;}}
  else throw Error("Invalid change");
  p.revision++;await this.io.write(user,p);return p;
 });}
}

export interface PersonalReply {personal:PersonalSettings;templates:Record<WordingTarget,string>;preview?:{text:string;characters:number;tokenEstimate:number;warning:string};snapshot?:import("./ui-snapshot").PhoneSnapshot}

export function profileChanges(current:Settings,profile:PresetSettings):string[]{
 const changes:string[]=[];
 for(const app of ALL_APPS)if(current.apps[app]!==profile.apps[app])changes.push(`${profile.apps[app]?"Adds":"Hides"} ${app}`);
 const labels:Record<string,string>={present:"Who is present",physical:"Physical status",position:"Position",roles:"Roles",attire:"Attire",thoughts:"Inner thoughts",items:"Key items",people:"People",misc:"Misc",keepTrackers:"Tracker retention",keepTexts:"Recent texts",notesPerSection:"Notes per section",logLines:"AI log lines"};
 for(const key of SWITCHES)if(current.enabled[key]!==profile.enabled[key]){const [app,field]=key.split(".");changes.push(`${profile.enabled[key]?"Enables":"Disables"} ${labels[field??app]??((field??app).charAt(0).toUpperCase()+(field??app).slice(1))}${field?` (${app.charAt(0).toUpperCase()+app.slice(1)})`:""}`);}
 for(const key of ["notesPerSection","logLines","keepTrackers","keepTexts"] as const)if(current[key]!==profile[key])changes.push(`${labels[key]}: ${profile[key]}`);
 if(profile.aiPlayerTexts!==undefined&&current.aiPlayerTexts!==profile.aiPlayerTexts)changes.push(profile.aiPlayerTexts?"Allows AI-written texts, calls and emails for your character":"Stops AI writing for your character");
 if(profile.allowAIUserEdits!==undefined&&current.allowAIUserEdits!==profile.allowAIUserEdits)changes.push(profile.allowAIUserEdits?"Allows AI changes to fields you edited":"Protects your edited fields");
 return changes;
}
