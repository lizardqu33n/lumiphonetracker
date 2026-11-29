import {outerMemory} from "./outer-memory";
import {APP_IMAGES} from "../src/app-icons";
import {ACTION_IMAGES} from "../src/action-images";
import {FIELD_ICONS} from "../src/field-icons";
import {UI_ICONS} from "../src/ui-icons";
import {LAUNCHER_ICON} from "../src/launcher-icon";
import cropReport from "../docs/ICON-CROPS.json";
import {EMOJI_IMAGES} from "../src/emoji-assets";
import {WEATHER_ICONS} from "../src/weather-icons";
import {CONTACT_ICONS} from "../src/contact-icons";
import optimizedAssetReport from "../docs/ASSET-OPTIMIZATION.json";
import {phoneSnapshot} from "../src/ui-snapshot";
import {SetupChoiceStore} from "../src/setup-choices";
import {SetupWizard,SetupError} from "../src/setup-wizard";
import {PersonalStore,emptyPersonal,builtInPresets,selectedWording} from "../src/personal-settings";
import {defaultWordingTemplate,formatMacro} from "../src/phone-macros";
import {emptyDocument} from "../src/model";
import {helperInput} from "../src/helper";
/** Isolated browser-test fixtures only. This file is never imported by the extension. */
import { setup } from "../src/frontend";
import { PhoneStore } from "../src/phone-store";
import { PreferenceStore, defaultPreferences } from "../src/preferences";
import type { StoryRow } from "../src/engine";
import { isRecord } from "../src/shared";
import { MessageReads, emptyReads } from "../src/message-reads";
import { replyTag } from "../src/messages";
import { HelperAI, type HelperIO } from "../src/helper";

const docs = new Map<string, string>(); const histories = new Map<string, StoryRow[]>();
let portraitSources:unknown={characters:[]};
let prefs: unknown = defaultPreferences(); let activeChat: string | null = "a"; let updateDelay = 0; let syncDelay=0;let syncCount=0;
let onBackend: (p: unknown) => void = () => {}; const events = new Map<string, Set<(p: unknown) => void>>();
const tagHandlers: { options: unknown; callback: (p: unknown) => void }[] = [];
let cleanup: (() => void) | undefined; let tagCalls = 0; let granted = ["chats", "chat_mutation", "interceptor", "ui_panels"];
let failAppearanceSave = false; let failWidget = false;
const readFiles = new Map<string, unknown>();
let composerState = { mounted: true, chatId: "a" as string | null, text: "" }; let focusCount = 0; let sendCalls = 0;
const readStore = new MessageReads({ read: async (u,c) => structuredClone(readFiles.get(`${u}/${c}`) ?? emptyReads()), write: async (u,c,v) => { readFiles.set(`${u}/${c}`, structuredClone(v)); } });
// The browser simulator has no native Bun hashing API. Exact canonical strings preserve
// equality for these small fixtures; Bun backend tests exercise the real SHA-256 path.
const store = new PhoneStore({ fingerprint:value=>JSON.stringify(value,(_k,v)=>isRecord(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b))):v), authorize: async (chat, user) => user === `owner-${chat}`,
  read: async chat => docs.get(chat) ?? JSON.stringify(emptyDocument(chat)), write: async (chat, data) => { docs.set(chat, data); },
  history: async chat => structuredClone(histories.get(chat) ?? []), player: async () => "Player" });
const preferenceStore = new PreferenceStore({ read: async () => prefs, write: async (_u, value) => { prefs = structuredClone(value); } });
let helperProfiles=[{id:"small",name:"Saved small connection",model:"Small test model",is_default:true}];let helperDelay=0;let helperOutput='{"weather":"Clear skies"}';const helperCalls:Parameters<HelperIO["generate"]>[0][]=[];
const helper=new HelperAI(store,{allowed:()=>granted.includes("generation"),connections:async()=>helperProfiles,generate:async input=>{helperCalls.push(input);await new Promise(resolve=>setTimeout(resolve,helperDelay));if(helperFailure)throw Error(helperFailure);return {content:helperOutput,finish_reason:"stop"};},modelFailure:(_,chatId,message)=>onBackend({type:"phone_model_failure",chatId,message}),changed:(_,chatId)=>onBackend({type:"phone_helper_changed",chatId}),warn:()=>{}});
let personalData:unknown=emptyPersonal();const personalStore=new PersonalStore({read:async()=>structuredClone(personalData),write:async(_u,v)=>{personalData=structuredClone(v);},warn:()=>{}});
let setupCalls=0;let setupOutput:string|null=null;let setupFinish="stop";let setupFailure="";let helperFailure="";
let setupFact="Zoe is a guide. Her phone is 555666.";
const setupApi={permissions:{has:(p:string)=>granted.includes(p)},chats:{get:async(id:string,_u:string)=>({id,character_id:"card"})},characters:{get:async()=>({name:"Ada",description:setupFact,personality:"",scenario:"",world_book_ids:[]})},personas:{getActive:async()=>({name:"Player",description:"Player is a traveler.",attached_world_book_id:null})},world_books:{getGlobal:async()=>[],entries:{list:async()=>({data:[],total:0})}},connections:{list:async()=>helperProfiles},tokens:{countMessages:async()=>({total_tokens:123,approximate:true})},generate:{raw:async(input:any)=>{if(!input.userId||!input.model)throw Error("Provider rejected request: model is required");setupCalls++;if(setupFailure)throw Error(setupFailure);return {finish_reason:setupFinish,content:setupOutput??JSON.stringify({contacts:[{name:"Zoe",phone:"555666",roles:["guide"],quote:setupFact}]})};}}} as any;
const setupWizard=new SetupWizard(setupApi,store);
const wizardChoices=new Map<string,unknown>();
const choiceStore=new SetupChoiceStore({authorize:async(u,c)=>u===`owner-${c}`,read:async(u,c)=>wizardChoices.get(`${u}/${c}`)??[],write:async(u,c,v)=>{wizardChoices.set(`${u}/${c}`,v);}});
const requestCounts=new Map<string,number>();
const sendToBackend = (payload: unknown) => {
  if (!isRecord(payload)) return;
  requestCounts.set(String(payload.type),(requestCounts.get(String(payload.type))??0)+1);
  if(payload.type==="phone_sync")syncCount++;
  const id = payload.requestId; const chat = payload.chatId===null?"":String(payload.chatId ?? activeChat ?? ""); const reply = onBackend;
  const run = async () => {
    try {
      if(payload.type==="phone_setup_choices"||payload.type==="phone_setup_choices_save"){const choices=await choiceStore.access(`owner-${chat}`,chat,payload.type==="phone_setup_choices_save",payload.choices);reply({type:"phone_setup_result",requestId:id,chatId:chat,result:{choices}});return;}
      if(["phone_setup_prepare","phone_setup_run","phone_setup_save"].includes(String(payload.type))){let result;if(payload.type==="phone_setup_prepare")result=await setupWizard.prepare(`owner-${chat}`,chat,payload.choices);else if(payload.type==="phone_setup_run")result=await setupWizard.run(`owner-${chat}`,chat,String(payload.id));else{if(payload.confirm!==true)throw Error("Confirm first");result={snapshot:phoneSnapshot(await setupWizard.save(`owner-${chat}`,chat,String(payload.id),payload.decisions))};}reply({type:"phone_setup_result",requestId:id,chatId:chat,result});return;}
      if(payload.type==="phone_personal") {
        let personal=await personalStore.read("user");let snapshot;
        const doc=chat?await store.preview(chat,`owner-${chat}`):null,change=payload.change;
        if(isRecord(change)&&change.kind==="preset_apply") {if(!doc||change.confirm!==true)throw Error();const preset=[...builtInPresets(),...personal.presets].find(p=>p.id===change.id);if(!preset)throw Error();snapshot=await store.update(`owner-${chat}`,chat,Number(payload.chatRevision),{settings:preset.settings});}
        else if(change!==undefined&&(!isRecord(change)||change.kind!=="preview"))personal=await personalStore.update("user",Number(payload.revision),change,doc?.settings);
        let preview;if(isRecord(change)&&change.kind==="preview"){if(!doc)throw Error();const target=change.target==="helper"?"helper":"main",text=change.text===undefined?selectedWording(personal,target):String(change.text);let note="";const warn=()=>{note="Generated syntax appended or Default used.";};const output=target==="main"?formatMacro(doc,text,warn):String(helperInput(await store.helperPreview(`owner-${chat}`,chat),text,warn).messages[0].content);preview={text:output,characters:output.length,tokenEstimate:Math.ceil(output.length/4),warning:note};}
        const base=doc??emptyDocument("");reply({type:"phone_personal_result",requestId:id,chatId:chat||null,personal,templates:{main:defaultWordingTemplate(base),helper:defaultWordingTemplate(base,true)},snapshot:snapshot?phoneSnapshot(snapshot,`owner-${snapshot.chatId}`):undefined,preview});return;
      }
      if(payload.type==="phone_portraits"){reply({type:"phone_portraits_result",requestId:payload.requestId,chatId:payload.chatId,sources:portraitSources});return;}
  if (payload.type === "phone_preferences" || payload.type === "phone_preferences_update") {
        if (payload.type === "phone_preferences_update" && failAppearanceSave) {
          reply({ type: "phone_preferences_error", requestId: id, message: "Appearance could not be saved." }); return;
        }
        const preferences = payload.type === "phone_preferences" ? await preferenceStore.read("user") : await preferenceStore.update("user", payload.change);
        const delay = payload.type === "phone_preferences" && new URL(location.href).searchParams.has("stale-appearance") ? 400 : 0;
        setTimeout(() => reply({ type: "phone_preferences_result", requestId: id, preferences }), delay); return;
      }
      if (!chat) { reply({ type: "phone_snapshot", requestId: id, chatId: null }); return; }
      if(payload.type==="phone_connections"){await store.settingsPreview(`owner-${chat}`,chat);const info={available:granted.includes("generation"),choices:helperProfiles.map(c=>({id:c.id,label:[c.name,c.model].join(" - ")})),note:""};reply({type:"phone_connections_result",requestId:id,chatId:chat,info});return;}
      if(payload.type==="phone_refresh"||payload.type==="phone_helper_now"){const doc=await store.sync(`owner-${chat}`,chat);const result={ok:doc.trackingEnabled!==false};reply({type:payload.type==="phone_refresh"?"phone_refresh_result":"phone_helper_now_result",requestId:id,chatId:chat,result});return;}
      if (payload.type === "phone_mark_read") {
        const snapshot = await store.sync(`owner-${chat}`,chat);
        const reads = await readStore.mark("user", chat, String(payload.key), payload.observed as { id: string; receipt: string }[], snapshot.state.messages,snapshot.state);
        reply({ type: "phone_reads_result", requestId: id, chatId: chat, reads }); return;
      }
      let snapshot = payload.type === "phone_update" ? await store.update(`owner-${chat}`, chat, Number(payload.revision), { undo:payload.undo,trackingEnabled:payload.trackingEnabled, edit: payload.edit, settings: payload.settings, dismissNotice: payload.dismissNotice,portrait:payload.portrait,contactInfo:payload.contactInfo,fieldControl:payload.fieldControl,mergeContacts:payload.mergeContacts }) : await store.openView(chat,`owner-${chat}`);
      if(payload.type==="phone_update"&&payload.trackingEnabled===true)snapshot=await store.sync(`owner-${chat}`,chat);
      reply({ type: "phone_snapshot", requestId: id, chatId: chat, chatName:chat==="a"?"Lantern story":"Other story", snapshot:phoneSnapshot(snapshot,`owner-${snapshot.chatId}`), reads: await readStore.read("user",chat),helperBusy:false });
    } catch (e) { reply({ type: String(payload.type).startsWith("phone_setup_")?"phone_setup_error": payload.type === "phone_personal" ? "phone_personal_error" : payload.type === "phone_mark_read" ? "phone_reads_error" : "phone_error", requestId: id, chatId:chat, message: e instanceof Error ? e.message : "Failed" }); }
  };
  setTimeout(() => { void run(); }, payload.type === "phone_update"||(payload.type==="phone_personal"&&isRecord(payload.change)&&payload.change.kind==="preset_apply") ? updateDelay : payload.type==="phone_sync"?syncDelay:0);
};
let uuidCalls=0;
const ctx = {
  uuid:{v4:()=>"00000000-0000-4000-8000-"+(++uuidCalls).toString(16).padStart(12,"0")},
  components:{mountSwitch:(target:HTMLElement,options:{checked:boolean;disabled:boolean;ariaLabel:string;onChange:(v:boolean)=>void})=>{
    const input=document.createElement("input");input.type="checkbox";input.checked=options.checked;input.disabled=options.disabled;input.setAttribute("role","switch");input.setAttribute("aria-label",options.ariaLabel);input.addEventListener("change",()=>options.onChange(input.checked));target.append(input);return {destroy:()=>input.remove(),update:()=>{},getValue:()=>input.checked};
  }},
  host: { capabilities: { "composer-v1": 1,"frontend-uuid-v1":1 } },
  composer: {
    getState: () => ({ ...composerState }),
    insertText: (text: string, options: { at: string }) => { if (!composerState.mounted || options.at !== "end") throw new Error("Wrong composer operation"); composerState.text += text; },
    focus: () => { focusCount++; },
    send: () => { sendCalls++; throw new Error("The extension must never send"); },
  },
  dom: { addStyle: (css: string) => { const style = document.createElement("style"); style.textContent = css; document.head.append(style); return () => style.remove(); } },
  messages: { registerTagInterceptor: (options: unknown, callback: (p: unknown) => void) => { const item = { options, callback }; tagHandlers.push(item); tagCalls++; return () => { const i = tagHandlers.indexOf(item); if (i >= 0) tagHandlers.splice(i, 1); }; } },
  ui: {
    registerDrawerTab: (options:{headerTitle?:string}) => {
      const drawer=document.createElement("div");drawer.className="harness-drawer";const header=document.createElement("div");header.className="harness-drawer-header";header.textContent=options.headerTitle??"Phone";
      const root=document.createElement("div");root.className="harness-drawer-root";drawer.append(header,root);document.body.append(drawer);
      const activations = new Set<() => void>();
      return { root, destroy: () => drawer.remove(), onActivate: (fn: () => void) => { activations.add(fn); return () => activations.delete(fn); }, activate: () => activations.forEach(fn => fn()) };
    },
    createFloatWidget: (options: { width: number; height: number }) => {
      if (failWidget) throw new Error("Simulated placement failure");
      const query = new URL(location.href).searchParams;
      const delayed = query.has("delayed-root"); let mounted = !delayed; let destroyed = false;
      const placement = document.createElement("div"); placement.className = "harness-widget";
      if (!delayed) document.body.append(placement);
      const autoRoot = new URL(location.href).searchParams.has("auto-root");
      const root = autoRoot ? document.createElement("div") : placement;
      if (autoRoot) { root.className = "harness-widget-root"; placement.append(root); }
      let x = 24; let y = 110;
      let requestedWidth = options.width; let requestedHeight = options.height;
      const bounds = () => { placement.style.width = `${mounted ? requestedWidth : 0}px`; placement.style.height = `${mounted ? requestedHeight : 0}px`; };
      bounds(); placement.style.left = `${x}px`; placement.style.top = `${y}px`;
      if (delayed) setTimeout(() => { if (!destroyed) { mounted = true; document.body.append(placement); bounds(); } }, 160);
      return { root, widgetId: "harness-phone", setSize: (w: number, h: number) => { requestedWidth = w; requestedHeight = h; bounds(); },
        moveTo: (nx: number, ny: number) => { x = nx; y = ny; placement.style.left = `${x}px`; placement.style.top = `${y}px`; }, getPosition: () => ({ x, y }), destroy: () => { destroyed = true; placement.remove(); } };
    },
  },
  permissions: { getGranted: async () => granted },
  getActiveChat: () => ({ chatId: activeChat, characterId: null }),
  sendToBackend, onBackendMessage: (fn: typeof onBackend) => { onBackend = fn; return () => { if (onBackend === fn) onBackend = () => {}; }; },
  events: { on: (event: string, fn: (p: unknown) => void) => { const set = events.get(event) ?? new Set(); set.add(fn); events.set(event, set); return () => set.delete(fn); } },
};
const block = (data: Record<string, unknown>) => `<phone-state>\n${Object.entries(data).map(([k, v]) => `${k}=${JSON.stringify(v)}`).join("\n")}\n</phone-state>`;
const fixtureRow = (chat: string): StoryRow => ({ id: `${chat}-0`, chat_id: chat, index_in_chat: 1, swipe_id: 0, role: "assistant",
  content: "Ada and Player wait at the Lantern Cafe in Northport. Bea stays at the Station. The Bridge is closed. Ada promises a meeting at dusk. Ivo is only mentioned, offscreen." + block({
    location: { name: chat === "a" ? "Lantern Cafe" : "Other chat", wider: ["Northport", "Lakes Province"] }, time: "Late afternoon", date: "Monday",
    present: ["Ada", "Player"], weather: "Soft rain outside",
    contacts: [{ name: "Ada", roles: ["Guide", "Friend"], physical: "A bandaged right hand", mood: "Calm", position: "Facing the door, beside the table", attire: { worn: ["Blue wool coat", "Brown leather boots"], removed: [] } },
      { name: "Bea", roles: ["Station keeper"], physical: "Unhurt" }, { name: "Ivo", mood: "Calm" }],
    locations: [{ name: "Lantern Cafe", description: "A warm room beside the station.", relation: "Across from the Station" }, { name: "Station", description: "Bea is waiting here." }],
    people: [{ name: "Bea", detail: "Station keeper", context: "Returns for the departure" }], items: [{ name: "Map", detail: "Held by Ada", context: "Shows the safe path" }],
    rules: [{ name: "Bridge", detail: "Do not cross", context: "The keeper's order" }], plots: [{ name: "Meeting", detail: "Ada and Player", context: "At dusk" }],
  }) });
const fixturePast = (chat:string):StoryRow=>({id:`${chat}-past`,chat_id:chat,index_in_chat:0,swipe_id:0,role:"assistant",
  content:"Bea and Player meet at the Station. Lantern Cafe is their next meeting place.<phone-state>\nloc: Station\npresent: Bea; Player\nc: Bea | roles=Station keeper | phys=Unhurt\np: Lantern Cafe | Meeting place | East of Station\n</phone-state>"});
function start() { cleanup = setup(ctx as never); }
const api = {
  outerMemory,
  croppedArt(){return {report:cropReport,groups:{"app-icons.ts":APP_IMAGES,"action-images.ts":ACTION_IMAGES,"field-icons.ts":FIELD_ICONS,"ui-icons.ts":UI_ICONS,"contact-icons.ts":CONTACT_ICONS,"weather-icons.ts":WEATHER_ICONS,"emoji-assets.ts":EMOJI_IMAGES,"launcher-icon.ts":{launcher:LAUNCHER_ICON}}};},

  optimizedArt(){return {report:optimizedAssetReport,groups:{"emoji-assets.ts":EMOJI_IMAGES,"weather-icons.ts":WEATHER_ICONS,"contact-icons.ts":CONTACT_ICONS}};},

  async peerContactPhone(name:string,phone:string){const chat=activeChat!;const d=await store.savedView(chat,`owner-${chat}`);await store.update(`owner-${chat}`,chat,d.revision,{contactInfo:{name,phone}});onBackend({type:"phone_tracker_changed",chatId:chat});},

  async seed(kind: "empty" | "story" = "story") {
    cleanup?.();requestCounts.clear(); helper.cancelAll(); docs.clear(); histories.clear(); events.clear(); readFiles.clear(); prefs = defaultPreferences(); activeChat = "a"; granted = ["chats", "chat_mutation", "interceptor", "ui_panels","generation"]; updateDelay = 0;
    wizardChoices.clear();setupCalls=0;setupOutput=null;setupFinish="stop";setupFailure="";helperFailure="";setupFact="Zoe is a guide. Her phone is 555666.";helperCalls.length=0;helperDelay=0;helperOutput='{"weather":"Clear skies"}';helperProfiles=[{id:"small",name:"Saved small connection",model:"Small test model",is_default:true}];
    composerState = { mounted:true, chatId:"a", text:"" }; focusCount = 0; sendCalls = 0; ctx.host.capabilities["composer-v1"] = 1;
    failAppearanceSave = false; failWidget = false;
    if (new URL(location.href).searchParams.has("stale-appearance")) prefs = { ...defaultPreferences(), css: ".lpt-root { display: none !important; }" };
    if (kind === "story") { histories.set("a", [fixturePast("a"),fixtureRow("a")]); histories.set("b", [fixturePast("b"),fixtureRow("b")]); }
    start();
  },
  reload() { cleanup?.(); start(); },
  switchChat(chat: string | null) { activeChat = chat; composerState = { mounted: !!chat, chatId:chat, text:"" }; events.get("CHAT_SWITCHED")?.forEach(fn => fn({ chatId: chat })); },
  incoming(from: string, text: string, time?: string) {
    const chat = activeChat!; const rows = histories.get(chat) ?? [];
    rows.push({ id:`${chat}-${rows.length}`, chat_id:chat, index_in_chat:rows.length, role:"assistant", swipe_id:0, content:`A text arrives.<phone-text from="${from}"${time ? ` time="${time}"` : ""}>${text}</phone-text>` });
    histories.set(chat,rows); events.get("MESSAGE_SENT")?.forEach(fn => fn({ chatId:chat }));
  },
  sendComposer() {
    const chat = activeChat!; const rows = histories.get(chat) ?? [];
    rows.push({ id:`${chat}-${rows.length}`, chat_id:chat, index_in_chat:rows.length, role:"user", name:"Player", swipe_id:0, content:composerState.text });
    histories.set(chat,rows);void store.receiveSaved(`owner-${chat}`,chat,rows.at(-1)!).then(()=>onBackend({type:"phone_tracker_changed",chatId:chat})); composerState.text = ""; events.get("MESSAGE_SENT")?.forEach(fn => fn({ chatId:chat }));
  },
  composer: () => ({ ...composerState, focusCount, sendCalls }),
  setComposer(state: Partial<typeof composerState>) { composerState = { ...composerState, ...state }; },
  composerSupported(value: boolean) { ctx.host.capabilities["composer-v1"] = value ? 1 : 0; },
  syncTestDelay(ms:number){syncDelay=ms;syncCount=0;},
  syncTestCount(){return syncCount;},
  backendCounts(){return Object.fromEntries(requestCounts);},
  passiveNotice(kind:string,chat=activeChat){if(kind==="backend")onBackend({type:"phone_tracker_changed",chatId:chat});else events.get(kind)?.forEach(fn=>fn({chatId:chat}));},
  stop(){cleanup?.();cleanup=undefined;},
  uuidCalls(){return uuidCalls;},
  generationListenerCounts(){return ["GENERATION_STARTED","GENERATION_ENDED","GENERATION_STOPPED"].map(name=>events.get(name)?.size??0);},
  generationEvent(name:string,id:string,error?:string){for(const fn of events.get(name)??[])fn({chatId:activeChat,generationId:id,error});},
  setupScenario(fact:string,output:string){setupFact=fact;setupOutput=output;},
  async addContact(name:string){let d=await store.sync(`owner-${activeChat}`,activeChat!);await store.update(`owner-${activeChat}`,activeChat!,d.revision,{edit:{target:"contact",name,value:{}}});onBackend({type:"phone_helper_changed",chatId:activeChat});},
  setupFinish(value:string){setupFinish=value;},
  setupFailure(value:string){setupFailure=value;},
  helperFailure(value:string){helperFailure=value;},
  setupCalls:()=>setupCalls,
  setupAllow(value:boolean){for(const p of ["characters","personas","world_books"])if(value&&!granted.includes(p))granted.push(p);else if(!value)granted=granted.filter(x=>x!==p);},
  helperCalls:()=>helperCalls.length,
  helperDelay(ms:number){helperDelay=ms;},
  helperOutput(value:string){helperOutput=value;},
  removeHelperConnection(){helperProfiles=[];},
  helperStart(id:string){helper.started(activeChat!,id);onBackend({type:"phone_helper_changed",chatId:activeChat});},
  helperEnd(id:string,content:string){const chat=activeChat!;const rows=histories.get(chat)??[];const row:StoryRow={id:`${chat}-${rows.length}`,chat_id:chat,index_in_chat:rows.length,role:"assistant",swipe_id:0,content};rows.push(row);histories.set(chat,rows);helper.ended(`owner-${chat}`,{chatId:chat,generationId:id,messageId:row.id,content});onBackend({type:"phone_helper_changed",chatId:chat});},
  updateDelay(ms: number) { updateDelay = ms; },
  getPreferences: () => structuredClone(prefs),
  failAppearanceSave(value: boolean) { failAppearanceSave = value; },
  failWidget(value: boolean) { failWidget = value; },
  setCSS(css: string) { prefs = { ...defaultPreferences(), css }; },
  activityStory(content:string,role:"assistant"|"user"="assistant",name?:string){const chat=activeChat!,rows=histories.get(chat)??[];rows.push({id:`${chat}-${rows.length}`,chat_id:chat,index_in_chat:rows.length,role,swipe_id:0,content,...(name?{name}:{})});histories.set(chat,rows);void store.receiveSaved(`owner-${chat}`,chat,rows.at(-1)!).then(()=>onBackend({type:"phone_tracker_changed",chatId:chat}));events.get("MESSAGE_SENT")?.forEach(fn=>fn({chatId:chat}));},
  portraitSources(value:unknown){portraitSources=value;},
  getDocument: (chat = "a") => JSON.parse(docs.get(chat) ?? "null"),
  emitTag(tag: string, streaming: boolean, user: boolean) { for (const item of tagHandlers) if ((item.options as { tagName: string }).tagName === tag) item.callback({ chatId: activeChat, messageId: `${activeChat}-0`, isUser: user, isStreaming: streaming }); },
  tagHandlers: () => tagHandlers.map(h => h.options), tagCalls: () => tagCalls,
};
(window as unknown as { harness: typeof api }).harness = api;
void api.seed();
