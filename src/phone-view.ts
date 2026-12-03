import {storyClock,sceneText} from "./story-clock";
import {phoneCounts} from "./phone-counts";
import {CALENDAR_CAP,CALENDAR_FIELDS,alarmStatus,type CalendarEvent} from "./calendar";
import {DND_STARTER_SPEC,STATS_STARTERS,STATS_DEFAULT_MAX,STATS_DEFAULT_MIN,STATS_DEFAULT_START,STATS_MAX_CHARACTERS,STATS_MAX_FIELDS,STATS_MAX_LABEL_LENGTH,STATS_MAX_SENT_FIELDS,activeSentCount,estimateStatsTokens,type StatField} from "./stats";
import {readPersonal,type PersonalReply,type StatsPreset} from "./personal-settings";
import {appNumber,nextTile,keyboardEditor,type ArrowKey} from "./phone-keyboard";
import {ReplyFeedback,replyCharacters,REPLY_TARGET} from "./reply-feedback";
import type {PhoneSnapshot as PhoneDocument} from "./ui-snapshot";
import { HOME_IMAGE } from "./home-icon";
import { ACTION_IMAGES } from "./action-images";
import { WEATHER_CONDITIONS, WEATHER_SWITCHES, WEATHER_ALERT_ENDED, displayCondition, temperatureParts, type WeatherDetail } from "./weather-fields";
import { WEATHER_ICONS } from "./weather-icons";
import {showCopyableError} from "./copy-error";
import {fieldKey,restorable,fieldValue,type FieldRef} from "./field-protection";
import { FIELD_ICONS } from "./field-icons";
import {CONTACT_ICONS} from "./contact-icons";
import {CONTACT_CONTINUITY_ITEM_CAP,emptyContactInfo,contactInfoFor,contactDuplicates,contactMatch,itemSentToAI,sendToAIKey} from "./contact-info";
import {renderEmojiText,attachEmojiPicker} from "./emoji";
import {preparePortrait,portraitBytes,portraitSource,portraitKey,initialTone,emptyPortraitSources,PORTRAIT_INPUT_LIMIT,type PortraitSources} from "./portraits";
import type { Cell, Contact, ManualEdit, Note, Section } from "./model";
import { EXTRA_CONTACT_KEYS, effectiveDocument, CONTACT_KEYS, SCENE_KEYS, SECTIONS, normalize } from "./model";
import { APP_IMAGES } from "./app-icons";
import { activityReceipt,activityUnread } from "./activity";
import { APPS, defaultPreferences, type App, type Preferences } from "./preferences";
import { prepareCustomCSS } from "./custom-css";
import { LAUNCHER_ICON } from "./launcher-icon";
import { UI_ICONS } from "./ui-icons";
import { HOME_ICONS, type IconNode } from "./icons";
import { conversations, emptyReads, isUnread, receipt, threadKey, type Conversation, type ReadState } from "./messages";
import { BADGE_MAX_VISIBLE, partitionBadges, splitBadgeItems, type BadgeField } from "./contact-badges";
import { cleanStoredText, cleanStoredValue, isRecord, normalSpaces } from "./shared";

export interface ViewActions {
  uuid():string;
  update(change: { undo?:boolean;trackingEnabled?:boolean; edit?: Partial<ManualEdit>; settings?: unknown; dismissNotice?: string;portrait?:{name:string;data:string|null};contactInfo?:unknown;contactSendToAI?:unknown;fieldControl?:unknown;mergeContacts?:unknown }, revision: number): Promise<PhoneDocument>;
  preferences(change: { css?: string; dismiss?: App|"Home"|"Draft hint" }): Promise<Preferences>;
  markRead(chatId: string, key: string, observed: { id: string; receipt: string }[]): Promise<ReadState>;
  draft(chatId: string, to: string, text: string,group?:string): { manual: boolean; tag: string };
  portraits?():void;
  portraitOptions?():Promise<Array<{id:string;label:string;kind:"character"|"gallery"|"persona"}>>;
  pickPortrait?(imageId:string):Promise<string>;
  personal?(change?:unknown,revision?:number):Promise<PersonalReply>;
  size(width: number, height: number, open: boolean): void;
}
export const DESCRIPTIONS: Record<App, string> = {
  Scene: "Where the story is happening right now.", Weather: "Only the weather the story has established.",
  Calendar:"Story events and alarms, using Scene date and time.",
  Stats:"Custom numeric and text stat sheets for up to 4 tracked characters.",
  Calls:"Calls established in the story.", Email:"Emails actually sent in the story.", Bank:"Only balances and transactions the story states.",
  Locations: "Places that matter in this story.", Notes: "People, items, rules, and plans worth remembering.",
  Contacts: "What the story has established about each character.", Messages: "Texts actually sent in the story.",
};
const FIELD_NAMES: Record<string, string> = { location: "Location", time: "Time", date: "Date", season: "Season", present: "Here now",
  roles: "Roles", physical: "Physical status", mood: "Mood", position: "Position", attire: "Attire", thoughts: "Inner thoughts", age: "Age", pronouns: "Pronouns", species: "Species", appearance: "Appearance", birthday: "Birthday", hometown: "Hometown" };
const SECTION_NAMES: Record<Section, string> = { people: "People to remember", items: "Key items", rules: "Rules", plots: "Pending plots", misc: "Misc" };
const SECTION_FIELDS: Record<Section, [string, string, string]> = {
  people: ["Name", "Role or affiliation", "Why they will return / last known status"],
  items: ["Item", "Holder or location", "Story function"], rules: ["Subject", "Explicit rule", "Source or context"],
  plots: ["What is pending", "Who is involved", "Trigger or deadline"], misc: ["Label", "Value or note", ""],
};
const CONTROL_PATHS: Record<string, string[]> = {
  Phone: ["M7 2h10v20H7Z", "M10 18h4"], Back: ["m14 5-7 7 7 7"], Close: ["m6 6 12 12M18 6 6 18"],
};
function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag); node.className = cls; if (text !== undefined) renderEmojiText(node,normalSpaces(text)); return node;
}
export function appImage(name:string):HTMLImageElement {const img=el("img","lpt-app-image");img.src=APP_IMAGES[name]??"";img.alt="";img.setAttribute("aria-hidden","true");img.draggable=false;return img;}
export function icon(name: string): SVGSVGElement {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "lpt-icon"); svg.setAttribute("viewBox", "0 0 24 24"); svg.setAttribute("aria-hidden", "true");
  const nodes: readonly IconNode[] = HOME_ICONS[name] ?? (CONTROL_PATHS[name] ?? CONTROL_PATHS.Phone).map(d => ["path", { d }] as const);
  for (const [tag, attrs] of nodes) {
    const shape = document.createElementNS("http://www.w3.org/2000/svg", tag);
    shape.setAttribute("class", "lpt-icon-path");
    for (const [key, value] of Object.entries(attrs)) shape.setAttribute(key, value);
    svg.append(shape);
  }
  return svg;
}
function actionImage(name: keyof typeof ACTION_IMAGES): HTMLImageElement {
  const image = el("img", "lpt-action-image");
  image.src = ACTION_IMAGES[name]; image.alt = ""; image.draggable = false;
  image.setAttribute("aria-hidden", "true"); return image;
}
function button(label: string, cls: string, fn: () => void): HTMLButtonElement {
  const action = label === "Back" ? "back" : label === "Edit" ? "edit" :
    ["Delete", "Remove"].includes(label) ? "remove" :
    label !== "Add to draft" && !cls.includes("lpt-weather-") && /^(?:\+ )?Add\b/.test(label) ? "add" : undefined;
  const b = el("button", cls, action ? "" : label);
  if (action) {
    b.append(actionImage(action)); b.classList.add("lpt-image-action");
    b.setAttribute("aria-label", label); b.title = label;
  }
  b.type = "button"; b.addEventListener("click", fn); return b;
}
function fieldActionButton(action: keyof typeof FIELD_ICONS, label: string, onClick: () => void): HTMLButtonElement {
  const control = button("", `lpt-button lpt-field-${action === "restore" ? "restore" : "lock"}`, onClick);
  control.setAttribute("aria-label", label);
  control.title = label;
  const image = el("img", "lpt-field-action-icon");
  image.src = FIELD_ICONS[action];
  image.alt = "";
  image.draggable = false;
  control.append(image);
  return control;
}
const lines = (text: string) => text.split("\n").map(s => s.trim()).filter(Boolean);
const valueText = (cell?: Cell): string => {
  return cell ? cleanStoredValue(cell.value, "ui") : "";
};
const marked = (cell?: Cell) => cell?.by === "user" ? "edited by you" : cell?.inferred ? "inferred" : "";
interface FormField { key: string; label: string; value: string; multiline?: boolean; required?: boolean; max?: number; check?: boolean; number?:boolean; options?:[string,string][] }

/** Ordinary DOM renderer mounted inside the phone's isolated shadow tree. */
export class PhoneView {
  readonly root = el("div", "lpt-root");
  readonly launcher = button("", "lpt-launcher", () => this.open());
  private outer = el("span", "lpt-outer-screen");
  private outerTime = el("span", "lpt-outer-time");
  private outerMessages = el("span", "lpt-outer-messages lpt-outer-row");
  private outerCalls = el("span", "lpt-outer-calls lpt-outer-row");
  private outerMessageLabel = el("span", "lpt-outer-label");
  private outerCallLabel = el("span", "lpt-outer-label");
  private frame = el("section", "lpt-frame");
  private content = el("main", "lpt-content");
  private softkeys = el("footer", "lpt-softkeys");
  private topBar=el("div","lpt-top-bar");
  private trackSlot=el("div","lpt-track-slot");
  private storyStrip=el("div","lpt-story-strip");
  private closeBtn=button("","lpt-close lpt-softkey-btn lpt-softkey-exit",()=>this.close());
  private heading = el("h1", "lpt-heading");
  private back = button("", "lpt-back", () => { if(this.app==="Locations"&&this.locationOrigin){this.locationOrigin=null;this.navigate("Scene");}else this.navigate("Home"); });
  private modelError="";
  private error = el("p", "lpt-error");
  private status = el("p", "lpt-status");
  private doc: PhoneDocument | null = null;
  private prefs = defaultPreferences();
  private app: App | "Home" = "Home";
  private openState = false;
  private renderDirty=true;
  private positions=new Map<string,number>();
  private lastApps=new Map<string,App|"Home">();
  private rememberPosition():void{const key=this.content.dataset.viewKey;if(key&&this.openState&&!this.frame.hidden){this.positions.delete(key);this.positions.set(key,this.content.scrollTop);while(this.positions.size>256)this.positions.delete(this.positions.keys().next().value!);}if(this.doc){this.lastApps.delete(this.doc.chatId);this.lastApps.set(this.doc.chatId,this.app);while(this.lastApps.size>32)this.lastApps.delete(this.lastApps.keys().next().value!);}}
  private displayKey="";
  private editing = false;
  private busy = false;
  private observer: ResizeObserver;
  private portraitSources=emptyPortraitSources();
  private portraitEpoch=0;
  private pendingThreadScroll=false;
  private viewportFit=()=>this.measure();
  private selectedContact:string|null=null;
  private openNoteSections = new Set<Section>();
  private openStatChars = new Set<string>();
  private statsPresets: StatsPreset[] = [];
  private statsPresetRev = 0;
  private statsPresetsLoaded = false;
  private statsPresetChoice = "dnd";
  private statsPresetName = "";
  private statsPresetStatus = "";
  private statsPresetBusy = false;
  private openStatsPresets = false;
  private openStatFields = false;
  private dismissedUndoRev: number | null = null;
  private statSeq = 0;
  private contactOrigin:App="Contacts";
  private selectedLocation:string|null=null;
  private locationOrigin:"Scene"|null=null;
  private contactScroll=0;
  private selectedText: string | null = null;
  private probe = el("div", "lpt-size-probe");
  private reads = emptyReads();
  private pendingReads = new Set<string>();
  private chatEpoch = 0;
  private replySelections=new Map<string,{start:number;end:number}>();
  private replyFeedback=new ReplyFeedback();
  private replyDrafts = new Map<string, string>();
  private manualDrafts = new Map<string, string>();
  private textNotice = el("p", "lpt-text-notice");
  private noticeTimer: ReturnType<typeof setTimeout> | undefined;
  constructor(private mount: ShadowRoot | HTMLElement, private customStyle: HTMLStyleElement, private actions: ViewActions) {
    this.launcher.setAttribute("aria-label", "Open phone");
    const launcherImage=el("img","lpt-launcher-image");
    launcherImage.src=LAUNCHER_ICON;launcherImage.alt="";launcherImage.setAttribute("aria-hidden","true");launcherImage.draggable=false;
    this.outer.setAttribute("aria-hidden","true");this.outer.hidden=true;
    for(const [row,name,label] of [[this.outerMessages,"Messages",this.outerMessageLabel],[this.outerCalls,"Calls",this.outerCallLabel]] as const){const image=appImage(name);image.classList.add("lpt-outer-icon");row.append(image,label);}
    this.outer.append(this.outerTime,this.outerMessages,this.outerCalls);
    this.launcher.append(launcherImage,this.outer);this.launcher.title="Open phone";
    this.back.setAttribute("aria-label", "Back to Home"); this.back.append(actionImage("back")); this.back.title="Back to Home";
    this.closeBtn.setAttribute("aria-label", "Close phone"); this.closeBtn.append(actionImage("close")); this.closeBtn.title="Close phone";
    const header = el("header", "lpt-header"); header.append(this.back, this.heading);
    const speaker = el("div", "lpt-speaker"); speaker.setAttribute("aria-hidden", "true");
    const topSpacer = el("div", "lpt-top-spacer"); topSpacer.setAttribute("aria-hidden", "true");
    this.topBar.append(this.trackSlot, this.storyStrip, topSpacer);
    this.textNotice.setAttribute("role", "status"); this.textNotice.setAttribute("aria-live", "polite"); this.textNotice.hidden = true;
    this.frame.setAttribute("aria-label", "Lumi Phone Tracker"); this.frame.append(speaker, this.topBar, header, this.textNotice, this.content, this.softkeys);
    this.probe.setAttribute("aria-hidden", "true"); this.root.append(this.launcher, this.frame, this.probe); mount.append(this.root);
    this.root.addEventListener("keydown", e => { if (e.key === "Escape") { e.stopPropagation(); this.close(); } });
    this.root.addEventListener("keydown",e=>this.menuKey(e));
    this.observer = new ResizeObserver(() => this.measure()); this.observer.observe(this.root); this.observer.observe(this.probe); this.observer.observe(this.launcher);
    window.visualViewport?.addEventListener("resize",this.viewportFit);
    this.render(); this.setOpen(false);
  }
  receive(doc: PhoneDocument | null, reads?: ReadState): void {
    // Shared state and portraits are revisioned; player projection is per requesting user.
    // Read receipts have their own revision and must still update on this fast path.
    if(doc&&this.doc&&doc.chatId===this.doc.chatId&&doc.revision===this.doc.revision&&doc.currentPlayer===this.doc.currentPlayer){
      this.doc=doc;if(reads&&reads.revision>this.reads.revision)this.receiveReads(reads);return;
    }
    const key=JSON.stringify([doc?.chatId,doc?.trackingEnabled,doc?.settings,doc?.state,doc?.fieldLocks,doc?.contactSendToAI,doc?.contactInfo,doc?.portraits,doc?.currentPlayer,doc?.playerNames,doc?.undo]);
    const displayChanged=key!==this.displayKey;this.displayKey=key;
    const changedChat = doc?.chatId !== this.doc?.chatId;
    if(!displayChanged){this.doc=doc;if(reads&&reads.revision>this.reads.revision)this.receiveReads(reads);return;}

    const oldActivities=new Set([...(this.doc?.state.calls??[]),...(this.doc?.state.emails??[])].map(e=>activityReceipt(e)));
    const previous = new Set(this.doc?.state.messages.filter(m => m.direction === "incoming").map(m => JSON.stringify([m.id, receipt(m)])) ?? []);
    const arrived = doc?.trackingEnabled!==false && !changedChat && this.doc && doc?.settings.apps.Messages&&doc.settings.enabled.messages ? doc.state.messages.filter(m => m.direction === "incoming" && !previous.has(JSON.stringify([m.id, receipt(m)]))) : [];
    if(changedChat)this.rememberPosition();
    if(changedChat||!doc||doc.trackingEnabled===false||!doc.settings.apps.Messages||!doc.settings.enabled.messages)this.replyFeedback.reset();else for(const sent of this.replyFeedback.observe(doc)){if(normalSpaces((this.replyDrafts.get(sent.thread)??"").trim())===sent.text){this.replyDrafts.delete(sent.thread);this.replySelections.delete(sent.thread);}if(sent.tag&&this.manualDrafts.get(sent.thread)===sent.tag)this.manualDrafts.delete(sent.thread);}
    this.doc = doc;
    if(doc?.trackingEnabled===false)this.app="Home";
    if(this.app!=="Home"&&!doc?.settings.apps[this.app])this.app="Home";
    if (changedChat) {
      this.modelError="";
      this.portraitValidation.clear();this.selectedContact=null;this.contactOrigin="Contacts";this.selectedLocation=null;this.locationOrigin=null;this.contactScroll=0;this.portraitEpoch++;this.portraitSources=emptyPortraitSources();this.chatEpoch++; this.pendingReads.clear(); this.reads = reads ?? emptyReads(); this.replyDrafts.clear();this.replySelections.clear(); this.manualDrafts.clear();
      this.clearTextNotice(); this.editing = false; this.app = doc?this.lastApps.get(doc.chatId)??"Home":"Home";if(this.app!=="Home"&&(!doc?.settings.apps[this.app]||doc.trackingEnabled===false))this.app="Home"; this.selectedText = null;


    } else if (reads && reads.revision >= this.reads.revision) this.reads = reads;
    if (doc?.trackingEnabled===false||!doc?.settings.apps.Messages||!doc.settings.enabled.messages) this.clearTextNotice();
    else if (arrived.length) this.showTextNotice(arrived.length === 1 ? `New text from ${arrived[0].from}` : `${arrived.length} new texts`);
    if(displayChanged){this.renderDirty=true;if(this.openState&&(!this.editing||changedChat))this.render();else this.refreshBadges();}else if(reads)this.refreshBadges();
    if(!changedChat&&doc&&doc.trackingEnabled!==false){const arrived=[...doc.state.calls.filter(c=>c.direction==="missed"&&doc.settings.apps.Calls&&doc.settings.enabled.calls),...doc.state.emails.filter(e=>e.direction==="incoming"&&doc.settings.apps.Email&&doc.settings.enabled.email)].filter(e=>!oldActivities.has(activityReceipt(e))&&activityUnread(e,this.reads.seen));if(arrived.length)this.showTextNotice(arrived.length===1?("subject" in arrived[0]?`New email from ${arrived[0].from}`:`Missed call from ${arrived[0].name}`):`${arrived.length} new calls or emails`);}
    this.markVisibleConversation();this.markVisibleActivity();
  }
  receiveReads(reads: ReadState): void { if (reads.revision >= this.reads.revision) { this.reads = reads; this.refreshBadges(); } }
  receivePreferences(prefs: Preferences): void { if (prefs.revision >= this.prefs.revision) {this.prefs=prefs;if(prefs.dismissed.includes("Draft hint"))this.root.querySelector(".lpt-draft-hint")?.remove();if(prefs.dismissed.includes(this.app))this.root.querySelector(this.app==="Home"?".lpt-home-hint":".lpt-description")?.remove();} }
  async receivePortraitSources(raw:unknown):Promise<void>{
    const epoch=++this.portraitEpoch,chat=this.chatEpoch;const sources=emptyPortraitSources();
    const prepare=async(v:unknown)=>{if(!isRecord(v)||typeof v.name!=="string"||v.name.length>100)return;try{const bytes=portraitBytes(v.data,PORTRAIT_INPUT_LIMIT);return {name:v.name,data:await preparePortrait(new Blob([bytes],{type:typeof v.data==="string"?v.data.slice(5,v.data.indexOf(";")):""}))};}catch{return;}};
    if(isRecord(raw)){if(Array.isArray(raw.characters))for(const c of raw.characters.slice(0,30)){const result=await prepare(c);if(result)sources.characters.push(result);}const persona=await prepare(raw.persona);if(persona)sources.persona=persona;}
    if(chat!==this.chatEpoch||epoch!==this.portraitEpoch)return;this.portraitSources=sources;this.renderDirty=true;if(this.openState&&!this.editing)this.render();
  }
  private portraitValidation=new Map<string,string>();
  private portrait(name:string,player=false,group=false,custom?:Record<string,string>):HTMLElement{
    const node=el("span",`lpt-portrait lpt-portrait-tone-${initialTone(name)}`);node.setAttribute("role","img");node.setAttribute("aria-label",`Portrait for ${name}`);
    const initial=el("span","lpt-portrait-initial",Array.from(name.trim())[0]?.toLocaleUpperCase()??"?");node.append(initial);
    const source=group?undefined:portraitSource(name,custom??this.doc?.portraits??{},this.portraitSources,player);
    if(source)try{if(this.portraitValidation.get(name)!==source){portraitBytes(source);if(this.portraitValidation.size>=32)this.portraitValidation.clear();this.portraitValidation.set(name,source);}const img=el("img","lpt-portrait-image");img.alt="";img.setAttribute("aria-hidden","true");img.draggable=false;img.addEventListener("load",()=>{initial.hidden=true;});img.addEventListener("error",()=>{img.remove();initial.hidden=false;});img.src=source;node.append(img);}catch{}
    return node;
  }
  setModelError(message:string):void {if(this.modelError!==message){this.modelError=message;this.renderDirty=true;if(this.openState)this.render();}}
  setError(message: string): void { renderEmojiText(this.error,message); }
  setStatus(message: string): void { renderEmojiText(this.status,message); }
  fit(): void { this.measure(); }
  applyCSS(text: string): string {
    const css = prepareCustomCSS(text); this.customStyle.textContent = css;
    requestAnimationFrame(() => this.measure()); return css;
  }
  resetCSS(): void {
    this.customStyle.textContent = ""; this.prefs = { ...this.prefs, css: "" };
    this.setOpen(true); requestAnimationFrame(() => this.measure());
  }
  private focusMenu():void{
    const target=this.app==="Home"?this.content.querySelector<HTMLElement>(".lpt-app-button"):this.back.hidden?this.content.querySelector<HTMLElement>(".lpt-thread-back")??this.softkeys.querySelector<HTMLElement>(".lpt-softkey-back"):this.back;
    (target??this.frame.querySelector<HTMLElement>(".lpt-close"))?.focus({preventScroll:true});
  }
  private menuKey(event:KeyboardEvent):void{
    if(!this.openState||this.editing||event.defaultPrevented||event.isComposing||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||!this.doc||this.doc.trackingEnabled===false||keyboardEditor(event.composedPath()))return;
    const index=appNumber(event),apps=APPS.filter(a=>this.doc?.settings.apps[a]);
    if(index!==null&&apps[index]){event.preventDefault();event.stopPropagation();this.navigate(apps[index]);this.focusMenu();return;}
    if(this.app!=="Home"||!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(event.key))return;
    const buttons=Array.from(this.content.querySelectorAll<HTMLButtonElement>(".lpt-home .lpt-app-button")).filter(b=>!b.disabled&&b.getClientRects().length&&getComputedStyle(b).visibility!=="hidden");
    const active=event.composedPath().find(n=>n instanceof HTMLElement&&n.matches(".lpt-app-button"));
    const next=nextTile(buttons.map(b=>b.getBoundingClientRect()),buttons.indexOf(active as HTMLButtonElement),event.key as ArrowKey);
    if(next<0)return;event.preventDefault();event.stopPropagation();buttons[next].focus({preventScroll:true});buttons[next].classList.add("is-key-focused");buttons[next].scrollIntoView({block:"nearest",inline:"nearest"});
  }
  open(app?: App): void { if (app) this.navigate(app); this.setOpen(true);this.focusMenu(); }

  close(): void { this.rememberPosition();this.setOpen(false); this.launcher.focus(); }
  destroy(): void { window.visualViewport?.removeEventListener("resize",this.viewportFit);this.portraitEpoch++;clearTimeout(this.noticeTimer); this.chatEpoch++;this.replyFeedback.reset(); this.observer.disconnect(); this.portraitValidation.clear();this.root.remove(); }
  private setOpen(open: boolean): void {
    this.openState = open;if(open&&this.renderDirty)this.render();if(open&&(this.app==="Contacts"||this.app==="Messages"))this.actions.portraits?.(); this.root.dataset.open = String(open); this.frame.hidden = !open; this.launcher.hidden = open;
    if (open) this.frame.insertBefore(this.textNotice, this.content); else this.root.insertBefore(this.textNotice, this.frame);
    this.measure(); this.markVisibleConversation();this.markVisibleActivity();
  }
  private measure(): void {
    const node = this.openState ? this.probe : this.launcher;
    const computed = getComputedStyle(node);
    const width = node.offsetWidth || Number.parseFloat(computed.width);
    const height = node.offsetHeight || Number.parseFloat(computed.height);
    if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return;
    this.actions.size(Math.max(48, Math.ceil(width)), Math.max(48, Math.ceil(height)), this.openState);
  }
  private navigate(app: App | "Home"): void { const focused=this.mount instanceof ShadowRoot?this.mount.activeElement:document.activeElement,hadFocus=!!focused&&this.root.contains(focused);this.rememberPosition(); if(app==="Home"){this.selectedContact=null;this.locationOrigin=null;} this.app = app!=="Home"&&!this.doc?.settings.apps[app]?"Home":app; this.editing = false; this.render();if(hadFocus)this.focusMenu();if(app==="Contacts"||app==="Messages")this.actions.portraits?.(); this.markVisibleActivity(); }
  private render(): void {
    const viewKey=JSON.stringify([this.doc?.chatId,this.app,this.selectedContact,this.selectedText]);if(this.content.dataset.viewKey===viewKey)this.rememberPosition();const restoreTop=this.positions.get(viewKey)??0;this.content.dataset.viewKey=viewKey;
    this.renderDirty=false;
    if(this.app==="Contacts"&&this.selectedContact===null&&this.content.querySelector(".lpt-contact-row"))this.contactScroll=this.content.scrollTop;
    if(this.app==="Messages"&&this.selectedText!==null&&(!this.enabled("messages")||!this.doc||( !this.doc.state.messages.some(m=>threadKey(m)===this.selectedText)&&!this.doc.state.contacts.some(c=>normalize(c.name)===this.selectedText))))this.selectedText=null;
    const previousReply=this.content.querySelector<HTMLTextAreaElement>(".lpt-reply-input"),previousThread=previousReply?.closest<HTMLElement>(".lpt-thread")?.dataset.conversation;
    if(previousReply&&previousThread!==undefined&&this.app==="Messages")this.replySelections.set(previousThread,{start:previousReply.selectionStart,end:previousReply.selectionEnd});
    const focused = this.mount instanceof ShadowRoot ? this.mount.activeElement : document.activeElement;
    const replyFocus = focused instanceof HTMLTextAreaElement && focused.classList.contains("lpt-reply-input") ? {
      key: focused.closest<HTMLElement>(".lpt-thread")?.dataset.conversation, start: focused.selectionStart, end: focused.selectionEnd,
    } : null;
    const previousList=this.content.querySelector<HTMLElement>(".lpt-text-list");const oldScroll=previousList?{key:previousList.closest<HTMLElement>(".lpt-thread")?.dataset.conversation,top:previousList.scrollTop,bottom:this.pendingThreadScroll||previousList.scrollHeight-previousList.clientHeight-previousList.scrollTop<30}:null;
    this.content.dataset.thread=String(this.app==="Messages"&&this.selectedText!==null);
    this.content.replaceChildren(); this.error.textContent = ""; this.status.textContent = "";
    this.heading.textContent = this.app === "Home" ? "" : this.app;
    this.heading.hidden=this.app==="Home";
    const sceneClock=this.doc?storyClock(this.doc):{time:"",date:""};
    renderEmojiText(this.storyStrip,sceneClock.time);this.storyStrip.hidden=!sceneClock.time;
    const header=this.frame.querySelector<HTMLElement>(".lpt-header")!;
    header.hidden = this.app === "Home";
    this.trackSlot.replaceChildren();
    this.back.hidden = true;
    this.frame.dataset.editing = String(this.editing);
    const setSoftkeys = (left?: HTMLElement | null, right?: HTMLElement | null) => {
      this.softkeys.replaceChildren();
      const l = el("div", "lpt-softkey-slot is-left"); if (left) l.append(left);
      const c = el("div", "lpt-softkey-slot is-center"); c.append(this.closeBtn);
      const r = el("div", "lpt-softkey-slot is-right"); if (right) r.append(right);
      this.softkeys.append(l, c, r);
    };
    const softBtn = (label: string, cls: string, fn: () => void) => { const b = el("button", cls, label); b.type = "button"; b.addEventListener("click", fn); return b; };
    if (this.app === "Home") {
      setSoftkeys(null, null);
      if(this.doc&&this.doc.trackingEnabled===false){const offCard=el("div","lpt-card lpt-chat-off-card");offCard.append(el("p","lpt-chat-off lpt-help","Tracking is off for this chat. Saved data is kept."),(()=>{const tb=button("","lpt-button lpt-chat-toggle lpt-power-btn",()=>{void this.change({trackingEnabled:true});});const pi=actionImage("powerOn");pi.className="lpt-power-icon";tb.append(pi,el("span","","Turn on for this chat"));return tb;})());this.content.append(offCard);this.refreshBadges();this.measure();return;}
      const home = el("div", "lpt-home");home.setAttribute("role","group");home.setAttribute("aria-label","Apps. Use number keys to open apps, or arrow keys and Enter.");
      for (const [index,app] of APPS.filter(a=>this.doc?.settings.apps[a]).entries()) {
        const b = button("", "lpt-app-button", () => this.navigate(app)); b.dataset.app = app;
        const image = el("span", "lpt-app-icon"); image.append(appImage(app));
        const label=el("span","lpt-app-label",app);if(index<9){const key=el("span","lpt-app-key",String(index+1));key.setAttribute("aria-hidden","true");label.prepend(key);b.dataset.key=String(index+1);b.setAttribute("aria-keyshortcuts",String(index+1));b.title=`${app} (key ${index+1})`;}b.addEventListener("focus",()=>b.classList.toggle("is-key-focused",b.matches(":focus-visible")));b.addEventListener("blur",()=>b.classList.remove("is-key-focused"));b.append(image,label);
        if (app === "Messages") image.append(this.unreadBadge("*"));if(app==="Calls")image.append(this.unreadBadge("@calls"));if(app==="Email")image.append(this.unreadBadge("@email"));if(app==="Calendar")image.append(this.unreadBadge("@calendar")); home.append(b);
      }
      this.content.append(home);
      if(this.doc&&!home.children.length)this.empty("No apps added. Add apps from the sidebar's Phone tab.");
      if(this.doc&&!this.prefs.dismissed.includes("Home")) {
        const hint=el("div","lpt-description lpt-home-hint");hint.append(el("p","lpt-description-text","Change what the phone tracks in the sidebar's Phone tab."));
        const hide=button("×","lpt-dismiss",()=>{void this.actions.preferences({dismiss:"Home"}).then(p=>{this.receivePreferences(p);hint.remove();}).catch(()=>this.setError("Could not hide the hint."));});hide.setAttribute("aria-label","Hide Home hint");hint.append(hide);this.content.append(hint);
      }
      if (!this.doc) this.content.append(el("p", "lpt-empty", "Open a chat to start keeping track of your story."));
    } else {
      if (!this.prefs.dismissed.includes(this.app)&&!(this.app==="Messages"&&this.selectedText!==null)&&!(this.app==="Contacts"&&this.selectedContact!==null)) this.description(this.app);
      if (!this.doc && true) this.empty("Open a chat first. Each chat keeps its own story information.");
      else if (this.app === "Scene") this.scene();
      else if (this.app === "Weather") this.weather();
      else if (this.app === "Contacts") this.contacts();
      else if (this.app === "Locations") this.locations();
      else if (this.app === "Notes") this.notes();
      else if(this.app==="Calendar")this.calendar();
      else if(this.app==="Stats")this.stats();
      else if (this.app === "Messages") this.messages();
      else if(["Calls","Email","Bank"].includes(this.app))this.activities(this.app as "Calls"|"Email"|"Bank");
      const backSoft = softBtn("", "lpt-softkey-btn lpt-softkey-back", () => {
        if (this.app === "Contacts" && this.selectedContact !== null) { const backTo = this.contactOrigin; this.selectedContact = null; this.editing = false; if (backTo !== "Contacts") this.navigate(backTo); else this.render(); }
        else if (this.app === "Messages" && this.selectedText !== null) { this.selectedText = null; this.editing = false; this.render(); }
        else if(this.app==="Locations"&&this.locationOrigin){this.locationOrigin=null;this.navigate("Scene");}
        else this.navigate("Home");
      });
      const backLabel = this.app === "Contacts" && this.selectedContact !== null ? `Back to ${this.contactOrigin}` : this.app === "Messages" && this.selectedText !== null ? "Back to Messages" : this.app === "Locations" && this.locationOrigin ? "Back to Scene" : "Back to Home";
      backSoft.append(actionImage("back")); backSoft.setAttribute("aria-label", backLabel); backSoft.title = backLabel;
      const homeSoft = softBtn("", "lpt-softkey-btn lpt-softkey-home", () => this.navigate("Home"));
      homeSoft.setAttribute("aria-label", "Go to Home"); homeSoft.title = "Home";
      const house = el("img", "lpt-home-image"); house.src = HOME_IMAGE; house.alt = ""; house.draggable = false; house.setAttribute("aria-hidden", "true"); homeSoft.append(house);
      setSoftkeys(backSoft, homeSoft);
    }
    if(this.modelError){const notice=el("div","lpt-notice lpt-model-error");notice.setAttribute("role","status");showCopyableError(notice,this.modelError);this.content.append(notice);}
    if (this.doc) for (const text of this.doc.state.notices) {
      const notice = el("div", "lpt-notice");
      notice.append(el("span", "lpt-notice-text", text), button("Dismiss", "lpt-dismiss", () => { void this.change({ dismissNotice: text }); }));
      this.content.append(notice);
    }
    this.frame.querySelector(".lpt-undo")?.remove();
    if(this.doc?.undo&&this.doc.undo.revision===this.doc.revision&&this.dismissedUndoRev!==this.doc.revision){const rev=this.doc.revision;const undo=el("div","lpt-undo");const dismiss=button("\u00d7","lpt-undo-dismiss",()=>{this.dismissedUndoRev=rev;undo.remove();});dismiss.setAttribute("aria-label","Dismiss undo");dismiss.title="Dismiss";const undoBtn=button("","lpt-button lpt-undo-button lpt-icon-action",()=>{void this.change({undo:true});});undoBtn.setAttribute("aria-label","Undo");undoBtn.title="Undo";undoBtn.append(actionImage("undo"));undo.append(dismiss,el("span","lpt-help",this.doc.undo.label),undoBtn);this.frame.insertBefore(undo,this.content);}
    this.error.setAttribute("role", "alert"); this.status.setAttribute("aria-live", "polite"); this.content.append(this.error, this.status);
    this.refreshBadges();
    if (replyFocus) {
      const card = Array.from(this.content.querySelectorAll<HTMLElement>(".lpt-thread")).find(c => c.dataset.conversation === replyFocus.key);
      const input = card?.querySelector<HTMLTextAreaElement>(".lpt-reply-input");
      if (input) { input.focus(); input.setSelectionRange(replyFocus.start, replyFocus.end); }
    }
    if(this.openState&&!this.frame.hidden&&focused instanceof HTMLElement&&focused.matches(".lpt-app-button")&&this.app==="Home"){const tile=Array.from(this.content.querySelectorAll<HTMLButtonElement>(".lpt-app-button")).find(b=>b.dataset.app===focused.dataset.app);if(tile)tile.focus({preventScroll:true});else this.focusMenu();}
    this.pendingThreadScroll=this.app==="Messages"&&this.selectedText!==null&&(!oldScroll||oldScroll.key!==this.selectedText||oldScroll.bottom);
    requestAnimationFrame(() => {if(this.content.dataset.viewKey===viewKey)this.content.scrollTop=restoreTop;const list=this.content.querySelector<HTMLElement>(".lpt-text-list");if(list)list.scrollTop=oldScroll?.key===this.selectedText&&!oldScroll.bottom?oldScroll.top:list.scrollHeight;this.pendingThreadScroll=false;this.measure();});
  }
  private description(app: App): void {
    const row = el("div", "lpt-description");
    const dismiss = button("×", "lpt-dismiss", () => {
      row.remove(); void this.actions.preferences({ dismiss: app }).then(p => { this.receivePreferences(p); }).catch(() => this.setError("That explanation could not be hidden for next time."));
    });
    dismiss.setAttribute("aria-label", `Hide ${app} explanation`); row.append(el("p", "lpt-description-text", DESCRIPTIONS[app]), dismiss); this.content.append(row);
  }
  private empty(text: string, parent: HTMLElement = this.content): void { parent.append(el("p", "lpt-empty", text)); }
  private enabled(key: string): boolean { return !!this.doc&&effectiveDocument(this.doc).settings.enabled[key]===true; }
  private async change(change: Parameters<ViewActions["update"]>[0], revision = this.doc?.revision ?? -1): Promise<"saved" | "conflict" | "error"> {
    if (!this.doc || this.busy) return "error";
    this.busy = true; this.setStatus("Saving…");
    const controls = this.root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLButtonElement | HTMLSelectElement>(".lpt-setting input, .lpt-helper-source, .lpt-helper-connection, .lpt-form input, .lpt-form textarea, .lpt-form select, .lpt-form button, .lpt-add, .lpt-field, .lpt-delete");
    controls.forEach(control => { control.disabled = true; });
    try {
      const doc = await this.actions.update(change, revision); this.editing = false; this.receive(doc);if(this.renderDirty&&this.openState)this.render();
      this.setStatus(change.undo?"Last change undone.":change.mergeContacts?"Contacts merged.":change.edit?`${({scene:"Scene",weather:"Weather",contact:"Contact",location:"Location",note:"Note",call:"Call",email:"Email",bank:"Account",transaction:"Transaction",calendar:"Event"} as Record<string,string>)[change.edit.target??""]??"Tracker"} ${change.edit.remove?"deleted":"updated"}.`:change.contactInfo||change.contactSendToAI||change.portrait?"Contact updated.":change.fieldControl?"Field protection updated.":change.settings?"Settings saved.":"Tracker updated.");
      return "saved";
    } catch (e) {
      this.setStatus("");
      const message = e instanceof Error ? e.message : "Could not save. Your changes are still here.";
      const conflict = (isRecord(e) && e.conflict === true) || /^The (tracker|story) changed\./.test(message);
      this.setError(conflict && this.editing ? "The tracker updated while you were editing. Your input is still here—review it and press Save to latest, or Cancel to discard." : message);
      return conflict ? "conflict" : "error";
    }
    finally { this.busy = false; controls.forEach(control => { control.disabled = false; }); }
  }
  private form(parent: HTMLElement, fields: FormField[], save: (values: Record<string, string | boolean>) => Parameters<ViewActions["update"]>[0]): void {
    if (this.editing||!parent.isConnected) return;
    const originEpoch=this.chatEpoch,originChat=this.doc?.chatId;
    this.editing = true; this.frame.dataset.editing = "true"; const baseRevision = this.doc?.revision ?? -1; let conflicted = false;
    const form = el("form", "lpt-form"); const controls = new Map<string, HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>();
    for (const f of fields) {
      const label = el("label", "lpt-label", f.label);
      const input = f.options?el("select","lpt-input"):f.multiline ? el("textarea", "lpt-textarea") : el("input", f.check ? "lpt-toggle" : "lpt-input");
      if(input instanceof HTMLSelectElement)for(const [value,title]of f.options??[]){const o=el("option","lpt-option",title);o.value=value;input.append(o);}
      if (input instanceof HTMLInputElement) input.type = f.check ? "checkbox" : f.number?"number":"text";
      if(input instanceof HTMLInputElement && f.number){input.min="1";input.max="20";input.step="1";}
      if (f.check && input instanceof HTMLInputElement) input.checked = f.value === "true";
      else input.value = f.value;
      input.required = f.required === true;if(!(input instanceof HTMLSelectElement))input.maxLength=f.max??500;
      input.name = f.key; controls.set(f.key, input); label.append(input); form.append(label);
    }
    const actions = el("div", "lpt-actions"); const submit = el("button", "lpt-save", "Save"); submit.type = "submit";
    actions.append(submit, button("Cancel", "lpt-cancel", () => { this.editing = false; this.render(); })); form.append(actions);
    form.addEventListener("submit", e => {
      e.preventDefault();
      if(originEpoch!==this.chatEpoch||originChat!==this.doc?.chatId||!form.isConnected)return;
      const values: Record<string, string | boolean> = {};
      for (const [key, input] of controls) values[key] = input instanceof HTMLInputElement && input.type === "checkbox" ? input.checked : input.value.trim();
      const targetRevision = conflicted ? (this.doc?.revision ?? baseRevision) : baseRevision;
      try{void this.change(save(values), targetRevision).then(outcome=>{if(outcome==="conflict"&&originEpoch===this.chatEpoch&&form.isConnected){conflicted=true;submit.textContent="Save to latest";}});}catch(error){this.setError(error instanceof Error?error.message:"Check the form.");}
    });
    parent.append(form); controls.values().next().value?.focus();
  }
  private field(parent: HTMLElement, key: string, cell: Cell | undefined, target: "scene" | "weather" | "contact", contact?: Contact): void {
    const name = FIELD_NAMES[key] ?? "Weather";
    const openEdit = () => {
      const value = cell?.value;
      const fields: FormField[] = key === "location" ? [
        { key: "value", label: "Exact location", value: valueText(cell), required: true, max: 100 },
        { key: "wider", label: "Wider places, one per line (only if known)", value: value && typeof value === "object" && "wider" in value ? value.wider.join("\n") : "", multiline: true },
      ] : key === "attire" ? [
        { key: "worn", label: "Currently worn — one item per line", value: value && typeof value === "object" && "worn" in value ? value.worn.join("\n") : "", multiline: true, max: 4000 },
        { key: "removed", label: "Recently removed — one item per line", value: value && typeof value === "object" && "removed" in value ? value.removed.join("\n") : "", multiline: true, max: 4000 },
      ] : [{ key: "value", label: `${name}${["present", "roles"].includes(key) ? " — one name or role per line" : ""}`, value: valueText(cell), multiline: ["present", "roles", "position", "physical"].includes(key), max: ["present", "roles"].includes(key) ? 4000 : 500 }];
      this.form(parent, fields, values => {
        const value = key === "location" ? { name: values.value, wider: lines(String(values.wider)) } : key === "attire" ? { worn: lines(String(values.worn)), removed: lines(String(values.removed)) } : ["present", "roles"].includes(key) ? lines(String(values.value)) : values.value;
        return { edit: { target, ...(contact ? { name: contact.name, value: { [key]: value } } : { field: key, value }) } };
      });
    };
    const b: HTMLElement = key === "present" ? el("div", "lpt-field lpt-present-field") : button("", `lpt-field${key === "location" ? " lpt-location" : key === "time" ? " lpt-scene-time" : key === "date" ? " lpt-scene-date" : ""}`, openEdit);
    if (key === "present") {
      const editTrigger = el("button", "lpt-field-label lpt-present-edit", name);
      editTrigger.type = "button"; editTrigger.setAttribute("aria-label", `Edit ${name}`); editTrigger.title = `Edit ${name}`;
      editTrigger.addEventListener("click", openEdit);
      b.append(editTrigger);
    } else {
      b.setAttribute("aria-label", `Edit ${name}${contact ? ` for ${contact.name}` : ""}`);
      b.append(el("span", "lpt-field-label", name));
    }
    if (key === "present" && Array.isArray(cell?.value)) {
      const list = el("ul", "lpt-present-list"); for (const person of cell.value) {
        const matched = this.doc?.settings.apps.Contacts ? this.doc.state.contacts.find(c => normalize(c.name) === normalize(person)) : undefined;
        if (matched) {
          const li = el("li", "lpt-present-item");
          const link = el("button", "lpt-present-name lpt-present-link", person); link.type = "button"; link.title = `Open ${matched.name} in Contacts`;
          link.addEventListener("click", () => this.openContact(matched.name, "Scene"));
          li.append(link); list.append(li);
        } else list.append(el("li", "lpt-present-name", person));
      }
      if (cell.value.length) b.append(list); else { const emptyBtn = el("button", "lpt-field-value lpt-present-empty", "No one listed. Tap to add."); emptyBtn.type = "button"; emptyBtn.addEventListener("click", openEdit); b.append(emptyBtn); }
    } else {
      let text = valueText(cell) || "—";
      if (key === "roles" && Array.isArray(cell?.value)) text = cell.value.join(" / ") || "No roles listed.";
      b.append(el("span", "lpt-field-value", text));
      const v = cell?.value;
      if (key === "location" && v && typeof v === "object" && "wider" in v && v.wider.length) b.append(el("span", "lpt-wider", v.wider.join(" · ")));
      if (key === "attire" && v && typeof v === "object" && "removed" in v) b.append(el("span", "lpt-wider", `Removed: ${v.removed.join(" / ") || "none listed"}`));
    }
    if (marked(cell)) b.append(el("span", "lpt-marker", marked(cell)));const unit=el("div","lpt-field-unit");unit.append(b);
    if (key === "location" && this.enabled("locations") && cell?.value && typeof cell.value === "object" && "name" in cell.value) {
      const place = this.doc?.state.locations.find(p => normalize(p.name) === normalize((cell.value as { name: string }).name)) ??
        (cell.value as { wider?: string[] }).wider?.map(w => this.doc?.state.locations.find(p => normalize(p.name) === normalize(w))).find(Boolean);
      if (place) {
        const go = el("button", "lpt-cross-link", "View place"); go.type = "button"; go.title = `Open ${place.name} in Locations`;
        go.addEventListener("click", () => { this.selectedLocation = normalize(place.name); this.locationOrigin="Scene"; this.navigate("Locations"); });
        unit.append(go);
      }
    }
    parent.append(unit);this.fieldControls(unit,{target,field:key,...(contact?{name:contact.name}:{})},name);
  }
  private fieldControls(parent:HTMLElement,ref:FieldRef,label:string):void {
    const row=el("div","lpt-field-controls"),locked=this.doc?.fieldLocks?.[fieldKey(ref)]===true,epoch=this.chatEpoch;
    if (!parent.classList.contains("lpt-field-unit") && !parent.classList.contains("lpt-weather-control-row") && !parent.classList.contains("lpt-contact-info-row") && !parent.classList.contains("lpt-note-part") && !parent.classList.contains("lpt-stats-row")) row.append(el("span","lpt-field-control-label",ref.target === "note" ? label.replace(/^Note /, "") : label));
    const action = locked ? "unlock" : "lock";
    const control = fieldActionButton(action, `${locked ? "Unlock" : "Lock"} ${label}`, () => {
      if (epoch === this.chatEpoch && row.isConnected) void this.change({fieldControl:{...ref, action}});
    });
    control.setAttribute("aria-pressed", String(locked));
    row.classList.toggle("is-locked", locked);
    row.append(control);
    if (restorable(this.doc!, ref)) {
      row.append(fieldActionButton("restore", `Restore my version of ${label}`, () => {
        if (epoch === this.chatEpoch && row.isConnected) void this.change({fieldControl:{...ref, action:"restore"}});
      }));
    }
    parent.append(row);
  }
  private mergeContactUI(parent:HTMLElement,c:Contact):void {
    if(this.doc!.state.contacts.length<2)return;const epoch=this.chatEpoch,open=button("","lpt-button lpt-merge-open lpt-icon-action",()=>{
      const box=el("div","lpt-merge-confirm"),label=el("label","lpt-merge-label","Keep this contact:"),select=el("select","lpt-input lpt-merge-target");select.setAttribute("aria-label","Contact to keep");const placeholder=el("option","lpt-merge-option","Choose a contact");placeholder.value="";select.append(placeholder);
      for(const other of this.doc!.state.contacts)if(other!==c){const option=el("option","lpt-merge-option",other.name);option.value=other.name;select.append(option);}label.append(select);box.append(label,el("p","lpt-help lpt-merge-help","Keeps that contact's values and fills empty fields. Original records stay in saved merge history."));
      const confirm=button("Confirm merge","lpt-button lpt-merge-save",()=>{if(epoch===this.chatEpoch&&box.isConnected){this.selectedContact=normalize(select.value);void this.change({mergeContacts:{from:c.name,into:select.value,confirm:true}});}});confirm.disabled=true;select.addEventListener("change",()=>{confirm.disabled=!select.value;});box.append(confirm,button("Cancel","lpt-button lpt-merge-cancel",()=>box.remove()));parent.append(box);
    });open.setAttribute("aria-label","Merge contacts");open.title="Merge contacts";open.append(actionImage("merge"));parent.append(open);
  }
  private scene(): void {
    const section = el("section", "lpt-scene");
    if(this.enabled("scene.location"))this.field(section,"location",this.doc!.state.scene.location,"scene");
    const when=el("div","lpt-scene-when");for(const key of ["time","date"] as const)if(this.enabled(`scene.${key}`))this.field(when,key,this.doc!.state.scene[key],"scene");if(when.children.length)section.append(when);
    if(this.enabled("scene.present"))this.field(section,"present",this.doc!.state.scene.present,"scene");
    if(this.enabled("scene.season"))this.field(section,"season",this.doc!.state.scene.season,"scene");
    if (!section.children.length) this.empty("Scene fields are off. Turn them on in the sidebar's Phone tab.", section);
    this.content.append(section);
  }
  private weather(): void {
    const doc=this.doc!;
    const section=el("section","lpt-weather");
    this.content.append(section);
    const conditionOn=this.enabled("weather");
    const condition=conditionOn&&typeof doc.state.weather?.value==="string"&&doc.state.weather.value.trim()?displayCondition(doc.state.weather.value):undefined;
    const card=el("div",`lpt-card lpt-weather-card${condition?` is-${condition.kind.replaceAll("_","-")}`:""}`);
    let hasValue=!!condition;
    const hero=el("div","lpt-weather-hero");
    const chips=el("div","lpt-weather-chips");
    const controls=el("details","lpt-weather-controls");
    controls.append(el("summary","lpt-weather-controls-title","Locks and restore"));
    const lock=(field:string,label:string)=>{
      const row=el("div","lpt-weather-control-row");
      row.append(el("span","lpt-weather-control-label",label));
      this.fieldControls(row,{target:"weather",field},label);
      controls.append(row);
    };
    if(conditionOn){
      const edit=button("","lpt-weather-condition",()=>{
        const options:[[string,string],...Array<[string,string]>]=[["","Choose a condition"],...Object.entries(WEATHER_CONDITIONS)];
        this.form(section,[{key:"condition",label:"Condition",value:condition?.kind??"",options,required:true},{key:"other",label:"Other condition",value:condition?.kind==="other"?condition.label:"",max:100}],values=>{
          const value=values.condition==="other"?`other | ${String(values.other)}`:String(values.condition).replaceAll("_"," ");
          if(values.condition==="other"&&!values.other)throw Error("Write the other condition.");
          return {edit:{target:"weather",field:"weather",value}};
        });
        const select=section.querySelector<HTMLSelectElement>('select[name="condition"]');
        const other=section.querySelector<HTMLInputElement>('input[name="other"]');
        if(select&&other){const update=()=>{other.closest("label")!.hidden=select.value!=="other";};select.addEventListener("change",update);update();}
      });
      edit.setAttribute("aria-label","Edit condition");
      if(condition){
        const icon=el("img","lpt-weather-icon");
        icon.src=WEATHER_ICONS[condition.kind==="other"?"cloudy":condition.kind];
        icon.alt="";
        icon.draggable=false;
        const label=el("span","lpt-weather-condition-label",condition.label);
        renderEmojiText(label,condition.label);
        edit.append(icon,label);
      }else edit.append(el("span","lpt-weather-condition-label","Condition not established"));
      const marker=marked(doc.state.weather);
      if(marker)card.append(el("span","lpt-marker lpt-weather-corner-badge",marker));
      hero.append(edit);
      lock("weather","Condition");
    }
    const fields:[WeatherDetail,string,string][]=[
      ["temperature","Temperature","lpt-weather-temperature"],
      ["weather_description","Description","lpt-weather-description"],
      ["weather_alert","Alert","lpt-weather-alert"],
    ];
    const missingDetails: Array<[WeatherDetail, string]> = [];
    for(const [field,label,cls]of fields){
      if(!this.enabled(WEATHER_SWITCHES[field]))continue;
      const cell=doc.state.weatherDetails?.[field];
      const value=typeof cell?.value==="string"?cell.value:"";
      const active=field!=="weather_alert"||value!==WEATHER_ALERT_ENDED;
      const shown=active?value:"";
      const temp=field==="temperature"?temperatureParts(shown):undefined;
      const caption=temp?`${temp.number}°${doc.settings.weatherUnit}`:shown;
      if(caption){
        hasValue=true;
        const edit=button(caption,cls,()=>{
          this.form(section,[{key:"value",label:field==="weather_alert"?"Alert (blank clears it)":label,value:shown,max:field==="temperature"?24:160,required:field!=="weather_alert"}],values=>({edit:{target:"weather",field,value:field==="weather_alert"&&!values.value?WEATHER_ALERT_ENDED:values.value}}));
        });
        edit.setAttribute("aria-label",`Edit ${label.toLowerCase()}`);
        if(field==="weather_alert"){edit.classList.add("is-alert");card.classList.add("is-alert");chips.append(edit);}
        else hero.append(edit);
      }else{
        missingDetails.push([field,label]);
      }
      lock(field,label);
    }
    if(missingDetails.length){
      const addDetail=button("","lpt-add lpt-weather-add-btn lpt-icon-action",()=>{
        if(missingDetails.length===1){
          const [field,label]=missingDetails[0];
          this.form(section,[{key:"value",label:field==="weather_alert"?"Alert":label,value:"",max:field==="temperature"?24:160,required:true}],values=>({edit:{target:"weather",field,value:String(values.value)}}));
        }else{
          const options:[[string,string],...Array<[string,string]>]=[["","Choose detail"],...missingDetails.map(([f,l])=>[f,l] as [string,string])];
          this.form(section,[{key:"field",label:"Weather detail",value:missingDetails[0][0],options,required:true},{key:"value",label:"Value",value:"",max:160,required:true}],values=>{
            const f=String(values.field) as WeatherDetail;
            if(!f)throw Error("Choose a weather detail.");
            return {edit:{target:"weather",field:f,value:String(values.value)}};
          });
        }
      });
      addDetail.setAttribute("aria-label","Add weather details");
      addDetail.title="Add weather details";
      addDetail.append(actionImage("add"));
      card.append(addDetail);
    }
    for(const [field,flag]of [["time","weather.time"],["date","weather.date"],["season","scene.season"]] as const){
      if(!this.enabled(flag)||!this.enabled(`scene.${field}`))continue;
      const value=sceneText(doc,field);
      if(typeof value==="string"&&value.trim()){hasValue=true;chips.append(el("span",`lpt-weather-chip lpt-weather-${field}`,value));}
    }
    card.classList.toggle("is-empty",!hasValue);
    if(hero.children.length)card.append(hero);
    if(chips.children.length)card.append(chips);
    if(card.children.length)section.append(card);
    if(controls.children.length>1)section.append(controls);
    if(!section.children.length)this.empty("No weather to show yet. Choose fields in the sidebar's Phone tab.",section);
  }
  private deleteAction(parent: HTMLElement, edit: Partial<ManualEdit>): void {
    const origin=this.chatEpoch;
    const b = button("Delete", "lpt-delete", () => {
      if(origin!==this.chatEpoch||!parent.isConnected)return;
      const row = el("div", "lpt-actions"); row.append(el("span", "lpt-help", "Delete this entry?"),
        button("Delete", "lpt-delete", () => { if(origin===this.chatEpoch)void this.change({ edit: { ...edit, remove: true } }); }),
        button("Cancel", "lpt-cancel", () => row.replaceWith(b))); b.replaceWith(row);
    }); parent.append(b);
  }
  private contactIcon(key:keyof typeof CONTACT_ICONS):HTMLImageElement {if(key==="addDetail")return actionImage("add");const img=el("img","lpt-contact-action-icon");img.src=CONTACT_ICONS[key];img.alt="";img.setAttribute("aria-hidden","true");img.draggable=false;return img;}
  private openContact(name:string,origin:App="Contacts"):void {if(origin==="Contacts")this.contactScroll=this.content.scrollTop;this.selectedContact=normalize(name);this.contactOrigin=origin;this.navigate("Contacts");}
  private contacts(): void {
    const section=el("section","lpt-contacts");this.content.append(section);
    const c=this.doc!.state.contacts.find(c=>normalize(c.name)===this.selectedContact);
    if(c){this.contactPage(section,c);return;}this.selectedContact=null;
    const heading=el("header","lpt-contact-list-header");const add=button("","lpt-add lpt-contact-add lpt-icon-action",()=>this.contactForm(section));add.setAttribute("aria-label","Add contact");add.title="Add contact";add.append(this.contactIcon("addDetail"));heading.append(add);section.append(heading);
    const playerContact=this.doc!.state.contacts.find(x=>x.player);
    if(playerContact){
      const pInfo=contactInfoFor(this.doc!,playerContact);
      const heroBtn=button("",`lpt-card lpt-contact lpt-contact-you-hero ${pInfo.kind==="Main"?"is-main":"is-npc"}`,()=>this.openContact(playerContact.name));
      heroBtn.append(el("span","lpt-marker","You"),this.portrait(playerContact.name,true),el("span","lpt-card-title",playerContact.name),el("span","lpt-contact-kind-badge",pInfo.kind));
      section.append(heroBtn);
    }
    const sorted=this.doc!.state.contacts.filter(x=>!x.player).sort((a,b)=>a.name.localeCompare(b.name,undefined,{sensitivity:"base"}));let letter="";
    for(const c of sorted){
      const next=Array.from(c.name.trim())[0]?.toLocaleUpperCase()??"#";
      if(next!==letter){letter=next;section.append(el("h3","lpt-contact-letter",letter));}
      const info=contactInfoFor(this.doc!,c);
      const row=button("",`lpt-card lpt-contact lpt-contact-row ${info.kind==="Main"?"is-main":"is-npc"}`,()=>this.openContact(c.name));
      row.append(this.portrait(c.name,c.player));
      const words=el("span","lpt-contact-copy");
      const titleRow=el("span","lpt-contact-title-row");
      titleRow.append(el("span","lpt-card-title",c.name),el("span","lpt-contact-kind-badge",info.kind));
      words.append(titleRow);
      const roles=c.fields.roles?.value;
      const roleText=Array.isArray(roles)&&this.enabled("contacts.roles")?roles.map(r=>cleanStoredText(r)).filter(Boolean).join(" / "):"";
      if(roleText)words.append(el("span","lpt-card-subtitle",roleText));
      row.append(words);
      section.append(row);
    }
    if(!sorted.length&&!playerContact){section.classList.add("is-empty");this.empty("No contacts yet. Add a contact or let the story establish one.",section);}
    requestAnimationFrame(()=>{if(this.app==="Contacts"&&this.selectedContact===null)this.content.scrollTop=this.contactScroll;});
  }
  private badgeList(field: BadgeField, items: string[], inferred = false): HTMLElement {
    const wrap = el("span", `lpt-badge-list lpt-badge-list-${field}`);
    let expanded = false;
    const draw = (refocus = false) => {
      wrap.replaceChildren();
      const { visible, hiddenCount } = partitionBadges(items, expanded);
      for (const item of visible) {
        const badge = el("span", `lpt-badge lpt-badge-${field}`);
        badge.append(document.createTextNode(item));
        wrap.append(badge);
      }
      if (hiddenCount > 0 || (expanded && items.length > BADGE_MAX_VISIBLE)) {
        const toggle = el("button", "lpt-badge-more", expanded ? "Show less" : `+${hiddenCount}`);
        toggle.type = "button";
        toggle.setAttribute("aria-expanded", String(expanded));
        toggle.setAttribute("aria-label", expanded ? `Show fewer ${field} items` : `Show ${hiddenCount} more ${field} items`);
        toggle.addEventListener("click", () => { expanded = !expanded; draw(true); });
        wrap.append(toggle);
      }
      if (inferred) wrap.append(el("span", "lpt-marker lpt-inferred-badge", "inferred"));
      if (refocus) wrap.querySelector<HTMLButtonElement>(".lpt-badge-more")?.focus();
    };
    draw();
    return wrap;
  }
  private contactPage(parent:HTMLElement,c:Contact):void {
    const info=contactInfoFor(this.doc!,c),page=el("section",`lpt-card lpt-contact-page is-open ${info.kind==="Main"?"is-main":"is-npc"}`);parent.append(page);
    const nav=el("header","lpt-contact-nav");if(c.player)nav.append(el("span","lpt-marker lpt-contact-you","You"));nav.append(button("Edit","lpt-button lpt-contact-edit",()=>this.contactForm(page,c)));page.append(nav);
    const hero=el("div","lpt-contact-hero");const heroTitle=el("div","lpt-contact-hero-title");heroTitle.append(el("h2","lpt-contact-name lpt-card-title",c.name),el("span","lpt-contact-kind-badge",info.kind));hero.append(this.portrait(c.name,c.player),heroTitle);const chips=el("div","lpt-contact-chips");if(this.enabled("contacts.roles")&&c.fields.roles){const roleItems=splitBadgeItems("roles",Array.isArray(c.fields.roles.value)?c.fields.roles.value:typeof c.fields.roles.value==="string"?c.fields.roles.value:[]);if(roleItems.length)chips.append(this.badgeList("roles",roleItems,c.fields.roles.inferred));}if(chips.children.length)hero.append(chips);if(c.editedByUser)hero.append(el("span","lpt-marker","Edited by you"));else if(c.addedBySetup)hero.append(el("span","lpt-marker lpt-setup-origin","Added by setup wizard"));
    if(this.doc!.settings.apps.Notes&&this.doc!.state.notes.people.some(n=>!n.resolved&&normalize(contactMatch(this.doc!,n.name)??n.name)===normalize(c.name))){const inNotes=el("button","lpt-cross-link","In Notes");inNotes.type="button";inNotes.title="View in Notes";inNotes.addEventListener("click",()=>this.navigate("Notes"));hero.append(inNotes);}
    page.append(hero);
    if(c.matchHint)page.append(el("p","lpt-contact-match-hint",c.matchHint));if(contactDuplicates(this.doc!.contactInfo??{}))page.append(el("p","lpt-contact-duplicate-warning","Duplicate phone number or email address. Matching will not choose between them."));
    const line=(label:string,value:string,action?:()=>void,image?:keyof typeof CONTACT_ICONS)=>{if(!value)return;const field=label==="Phone"?"phone":label==="Email"?"email":label==="Relationship type"?"relationship":"detail";const row=el("div",`lpt-contact-info-row lpt-contact-${field}-row`);row.append(el("span","lpt-contact-info-label",label),el("span","lpt-contact-info-value",value));if(info.fakeFields?.includes(field))row.append(el("span","lpt-marker lpt-made-up","made up"));if(action){const actionName=label==="Phone"?"Message":"Email";const b=button("","lpt-button lpt-contact-link lpt-icon-action",action);b.setAttribute("aria-label",actionName);b.title=actionName;if(image)b.append(this.contactIcon(image));row.append(b);}page.append(row);};
    if(this.doc!.settings.apps.Messages)line("Phone",info.phone,()=>{this.selectedContact=null;this.selectedText=normalize(c.name);this.navigate("Messages");this.markVisibleConversation();},"message");
    if(this.doc!.settings.apps.Email)line("Email",info.email,()=>{this.selectedContact=null;this.navigate("Email");},"email");
    line("Relationship type",info.relationship);for(const d of info.details)line(d.label,d.value);
    const extra=el("div","lpt-contact-extra");for(const key of CONTACT_KEYS)if(key!=="roles"&&this.enabled(`contacts.${key}`)&&c.fields[key]&&(!c.player||["physical","position","attire"].includes(key))){const cell=c.fields[key]!;const row=el("div","lpt-contact-info-row");const valEl=el("span","lpt-contact-info-value");if(key==="attire"&&typeof cell.value==="object"&&"worn" in cell.value){const wornItems=splitBadgeItems("worn",cell.value.worn),removedItems=splitBadgeItems("removed",cell.value.removed);const groups=el("div","lpt-attire-groups");const wornGroup=el("div","lpt-attire-group is-worn");wornGroup.append(el("span","lpt-attire-group-label","Worn"));if(wornItems.length)wornGroup.append(this.badgeList("worn",wornItems));else wornGroup.append(el("span","lpt-attire-empty","None listed"));groups.append(wornGroup);if(removedItems.length){const remGroup=el("div","lpt-attire-group is-removed");remGroup.append(el("span","lpt-attire-group-label","Removed"),this.badgeList("removed",removedItems,cell.inferred));groups.append(remGroup);}else if(cell.inferred){wornGroup.append(el("span","lpt-marker lpt-inferred-badge","inferred"));}valEl.append(groups);}else if(key==="physical"||key==="mood"){const items=splitBadgeItems(key,typeof cell.value==="string"?cell.value:Array.isArray(cell.value)?cell.value:"");if(items.length)valEl.append(this.badgeList(key,items,cell.inferred));else {valEl.append(document.createTextNode(valueText(cell)));if(cell.inferred)valEl.append(" ",el("span","lpt-marker lpt-inferred-badge","inferred"));}}else{valEl.append(document.createTextNode(valueText(cell)));if(cell.inferred)valEl.append(" ",el("span","lpt-marker lpt-inferred-badge","inferred"));}row.append(el("span","lpt-contact-info-label",FIELD_NAMES[key]),valEl);this.fieldControls(row,{target:"contact",name:c.name,field:key},FIELD_NAMES[key]);extra.append(row);}for(const key of EXTRA_CONTACT_KEYS)if(c.fields[key]){const cell=c.fields[key]!;const row=el("div","lpt-contact-info-row lpt-contact-extra-row");const valEl=el("span","lpt-contact-info-value");if(key==="appearance"){const items=splitBadgeItems("appearance",Array.isArray(cell.value)?cell.value:typeof cell.value==="string"?cell.value:"");if(items.length)valEl.append(this.badgeList("appearance",items,cell.inferred));else {valEl.append(document.createTextNode(valueText(cell)));if(cell.inferred)valEl.append(" ",el("span","lpt-marker lpt-inferred-badge","inferred"));}}else{valEl.append(document.createTextNode(valueText(cell)));if(cell.inferred)valEl.append(" ",el("span","lpt-marker lpt-inferred-badge","inferred"));}row.append(el("span","lpt-contact-info-label",FIELD_NAMES[key]),valEl);this.fieldControls(row,{target:"contact",name:c.name,field:key},FIELD_NAMES[key]);extra.append(row);}page.append(extra);const contactActions=el("div","lpt-contact-actions");page.append(contactActions);this.mergeContactUI(contactActions,c);
    if(this.doc!.settings.apps.Messages&&!info.phone){const b=button("","lpt-button lpt-contact-link",()=>{this.selectedContact=null;this.selectedText=normalize(c.name);this.navigate("Messages");this.markVisibleConversation();});b.setAttribute("aria-label","Message");b.title="Message";b.prepend(this.contactIcon("message"));contactActions.append(b);}
  }
  private contactForm(parent:HTMLElement,contact?:Contact):void {
    if(this.editing)return;
    if(!contact&&this.doc!.state.contacts.length>=30){this.setError("Contacts is full (30/30). Delete a contact to make room.");return;}
    let pendingPortrait:string|null|undefined;
    const info=contact?contactInfoFor(this.doc!,contact):emptyContactInfo("");let kindTouched=false;let currentKind:"Main"|"NPC"=info.kind;
    const dummyContact:Contact=contact??{name:"",player:false,fields:{},info};
    const defaultSend=(kind:"extra"|"detail",key:string,idx=0):boolean=>{
      if(contact&&this.doc?.contactSendToAI){const explicit=this.doc.contactSendToAI[sendToAIKey(contact.name,kind,key)];if(typeof explicit==="boolean")return explicit;}
      if(contact?.player||currentKind==="Main")return false;
      return kind==="extra"?true:idx<3;
    };
    const extraFlags=new Map<string,boolean>();const initialExtraFlags=new Map<string,boolean>();
    for(const k of EXTRA_CONTACT_KEYS){const on=defaultSend("extra",k);extraFlags.set(k,on);initialExtraFlags.set(k,on);}
    const details=info.details.map((d,idx)=>({...d,sendToAI:defaultSend("detail",d.label,idx),initialSend:defaultSend("detail",d.label,idx)}));
    const initialDetails=JSON.stringify(info.details.map(d=>({label:d.label.trim(),value:d.value.trim()})));
    const hasWorn=Boolean(contact?.fields.attire&&typeof contact.fields.attire.value==="object"&&"worn" in contact.fields.attire.value&&(contact.fields.attire.value.worn.length||contact.fields.attire.value.removed.length));
    const allOptional:{key:string;label:string;group:"builtin"|"extra";multiline?:boolean;max?:number;initial:string;initial2?:string}[]=[
      ...(this.doc!.settings.apps.Messages?[{key:"phone",label:"Phone",group:"builtin" as const,max:100,initial:info.phone}]:[]),
      ...(this.doc!.settings.apps.Email?[{key:"email",label:"Email",group:"builtin" as const,max:150,initial:info.email}]:[]),
      {key:"relationship",label:"Relationship type",group:"builtin" as const,max:100,initial:info.relationship},
      ...CONTACT_KEYS.filter(k=>k!=="attire"&&(!contact?.player||["physical","position"].includes(k))).map(k=>({key:k,label:FIELD_NAMES[k],group:"builtin" as const,multiline:k==="roles",max:500,initial:valueText(contact?.fields[k])})),
      {key:"attire",label:"Outfit",group:"builtin" as const,multiline:true,initial:contact?.fields.attire&&typeof contact.fields.attire.value==="object"&&"worn" in contact.fields.attire.value?contact.fields.attire.value.worn.map(w=>cleanStoredText(w)).filter(Boolean).join("\n"):"",initial2:contact?.fields.attire&&typeof contact.fields.attire.value==="object"&&"removed" in contact.fields.attire.value?contact.fields.attire.value.removed.map(w=>cleanStoredText(w)).filter(Boolean).join("\n"):""},
      ...EXTRA_CONTACT_KEYS.map(k=>({key:k,label:FIELD_NAMES[k],group:"extra" as const,multiline:k==="appearance",max:k==="age"?3:500,initial:valueText(contact?.fields[k])})),
    ];
    const activeKeys=new Set<string>(allOptional.filter(f=>f.key==="attire"?hasWorn:Boolean(f.initial.trim())).map(f=>f.key));
    const draftValues=new Map<string,string>();
    for(const f of allOptional){if(f.key==="attire"){draftValues.set("worn",f.initial);draftValues.set("removed",f.initial2??"");}else draftValues.set(f.key,f.initial);}
    const baseFields:FormField[]=[{key:"name",label:"Name",value:contact?.name??"",required:true,max:100},{key:"kind",label:"Tag",value:info.kind,options:[["Main","Main"],["NPC","NPC"]]}];
    this.form(parent,baseFields,v=>{
      if(details.some(d=>!!d.label.trim()!==!!d.value.trim()))throw Error("Give each detail a label and a value, or remove it.");
      const name=String(v.name),value:Record<string,unknown>={};
      for(const key of [...CONTACT_KEYS,...EXTRA_CONTACT_KEYS]){
        if(key==="attire")continue;
        if(contact?.player&&!["physical","position",...(EXTRA_CONTACT_KEYS as readonly string[])].includes(key))continue;
        const rawVal=activeKeys.has(key)?(draftValues.get(key)??"").trim():"";
        const prev=valueText(contact?.fields[key]);
        if(!rawVal&&contact?.fields[key])value[key]=null;
        else if(rawVal&&rawVal!==prev){
          if(key==="age"){if(!/^\d{1,3}$/.test(rawVal))throw Error("Age must be a whole number from 0 to 999.");value[key]=String(Number(rawVal));}
          else if(key==="roles"||key==="appearance")value[key]=rawVal.split(/\n|;\s*/).map(s=>s.trim()).filter(Boolean);
          else value[key]=rawVal;
        }
      }
      const attire=contact?.fields.attire?.value,oldWorn=attire&&typeof attire==="object"&&"worn" in attire?attire.worn:[],oldRemoved=attire&&typeof attire==="object"&&"removed" in attire?attire.removed:[];
      const worn=activeKeys.has("attire")?lines(draftValues.get("worn")??""):[],removed=activeKeys.has("attire")?lines(draftValues.get("removed")??""):[];
      if(!worn.length&&!removed.length&&contact?.fields.attire)value.attire=null;
      else if((worn.length||removed.length)&&JSON.stringify([worn,removed])!==JSON.stringify([oldWorn,oldRemoved]))value.attire={worn,removed};
      const cleanedDetails=details.filter(d=>d.label.trim()&&d.value.trim()).map(d=>({label:d.label.trim(),value:d.value.trim()}));
      const nextPhone=activeKeys.has("phone")?(draftValues.get("phone")??""):"";
      const nextEmail=activeKeys.has("email")?(draftValues.get("email")??""):"";
      const nextRel=activeKeys.has("relationship")?(draftValues.get("relationship")??""):"";
      const infoPatch:Record<string,unknown>={
        ...(this.doc!.settings.apps.Messages&&(!contact||nextPhone!==info.phone)?{phone:nextPhone}:{}),
        ...(this.doc!.settings.apps.Email&&(!contact||nextEmail!==info.email)?{email:nextEmail}:{}),
        ...(!contact||nextRel!==info.relationship?{relationship:nextRel}:{}),
        ...(!contact||JSON.stringify(cleanedDetails)!==initialDetails?{details:cleanedDetails}:{}),
        ...(kindTouched?{kind:String(v.kind)}:{}),
      };
      const flagPatch:Record<string,boolean>={};
      for(const k of EXTRA_CONTACT_KEYS){const cur=extraFlags.get(k)??false;if(activeKeys.has(k)&&(cur!==initialExtraFlags.get(k)||!contact))flagPatch[`extra:${k}`]=cur;}
      for(const d of details){const lbl=d.label.trim();if(lbl&&d.value.trim()&&(d.sendToAI!==d.initialSend||!contact))flagPatch[`detail:${lbl}`]=d.sendToAI;}
      const hasEdit=!contact||name!==contact.name||Object.keys(value).length>0;
      this.selectedContact=normalize(name);
      return {
        ...(hasEdit?{edit:{target:"contact" as const,name:contact?.name??name,...(contact&&name!==contact.name?{rename:name}:{}),value}}:{}),
        ...(!contact||Object.keys(infoPatch).length?{contactInfo:{name,...infoPatch}}:{}),
        ...(Object.keys(flagPatch).length?{contactSendToAI:{name,flags:flagPatch}}:{}),
        ...(contact&&pendingPortrait!==undefined?{portrait:{name:contact.name,data:pendingPortrait}}:{}),
      };
    });
    const editForm=parent.querySelector<HTMLFormElement>(".lpt-form");if(!editForm)return;this.content.scrollTop=0;
    for(const input of Array.from(editForm.querySelectorAll<HTMLInputElement|HTMLSelectElement>("[name]"))){input.classList.add("lpt-contact-input",`lpt-contact-input-${input.name}`);input.closest("label")?.classList.add("lpt-contact-edit-field",`lpt-contact-edit-${input.name}`);}
    const srDesc=el("span","lpt-sr-only","Include this in what the AI sees.");srDesc.id="lpt-send-ai-desc";editForm.prepend(srDesc);
    const tokenNote=el("p","lpt-send-ai-note lpt-help");tokenNote.hidden=true;
    const updateTokenNote=()=>{
      if(contact?.player||currentKind==="Main"){tokenNote.hidden=true;return;}
      const items:string[]=[];
      for(const k of EXTRA_CONTACT_KEYS){if(!activeKeys.has(k)||!extraFlags.get(k))continue;const v=(draftValues.get(k)??"").trim().slice(0,80);if(v)items.push(`${k}=${v}`);}
      for(const d of details){if(!d.sendToAI)continue;const l=d.label.trim(),v=d.value.trim().slice(0,80);if(l&&v)items.push(`${l}=${v}`);}
      const capped=items.slice(0,CONTACT_CONTINUITY_ITEM_CAP);
      if(!capped.length){tokenNote.hidden=true;return;}
      const chars=capped.join("; ").length;const est=Math.max(1,Math.ceil(chars/4));
      tokenNote.textContent=`Send to AI adds about ${est} tokens`;tokenNote.hidden=false;
    };
    const makeSendToggle=(checked:boolean,onChange:(v:boolean)=>void):HTMLLabelElement=>{
      const lab=el("label","lpt-send-ai-toggle");
      const cb=el("input","lpt-send-ai-check lpt-sr-only");cb.type="checkbox";cb.checked=checked;cb.setAttribute("aria-describedby","lpt-send-ai-desc");
      const pIcon=actionImage(checked?"powerOn":"powerOff");pIcon.className="lpt-power-icon";
      cb.addEventListener("change",()=>{pIcon.src=cb.checked?ACTION_IMAGES.powerOn:ACTION_IMAGES.powerOff;onChange(cb.checked);updateTokenNote();});
      lab.append(cb,pIcon,el("span","lpt-send-ai-label","Send to AI"));
      return lab;
    };
    editForm.querySelector<HTMLSelectElement>('[name="kind"]')?.addEventListener("change",e=>{kindTouched=true;currentKind=(e.target as HTMLSelectElement).value==="Main"?"Main":"NPC";updateTokenNote();});
    const actionsRow=editForm.querySelector(".lpt-actions");
    const dynamicBox=el("div","lpt-contact-dynamic-fields");
    const detailBox=el("div","lpt-contact-detail-editor");
    const addWrap=el("div","lpt-add-field-wrap");
    const addBtn=el("button","lpt-button lpt-contact-detail-add lpt-icon-action");addBtn.type="button";addBtn.setAttribute("aria-label","Add field");addBtn.title="Add field";addBtn.setAttribute("aria-expanded","false");addBtn.append(this.contactIcon("addDetail"));
    const addMenu=el("div","lpt-add-field-menu");addMenu.hidden=true;addMenu.setAttribute("role","menu");
    addWrap.append(addBtn,addMenu);
    const closeMenu=()=>{addMenu.hidden=true;addBtn.setAttribute("aria-expanded","false");};
    const detailRow=(d:{label:string;value:string;sendToAI:boolean;initialSend:boolean},focus=false)=>{const row=el("div","lpt-contact-detail-edit-row"),label=el("input","lpt-input lpt-contact-detail-label"),value=el("input","lpt-input lpt-contact-detail-value");label.value=d.label;value.value=d.value;label.maxLength=40;value.maxLength=200;label.setAttribute("aria-label","Detail label");value.setAttribute("aria-label","Detail value");label.placeholder="Label";value.placeholder="Value";label.addEventListener("input",()=>{d.label=label.value;updateTokenNote();});value.addEventListener("input",()=>{d.value=value.value;updateTokenNote();});const sendToggle=makeSendToggle(d.sendToAI,v=>{d.sendToAI=v;});row.append(label,value,sendToggle,button("Remove","lpt-button lpt-contact-detail-remove",()=>{details.splice(details.indexOf(d),1);row.remove();updateTokenNote();}));detailBox.append(row);if(focus)label.focus();};
    for(const d of details)detailRow(d);
    const renderDynamic=(focusKey?:string)=>{
      dynamicBox.replaceChildren();
      for(const f of allOptional){
        if(!activeKeys.has(f.key))continue;
        const wrap=el("div",`lpt-contact-edit-field lpt-contact-edit-${f.key}`);
        const head=el("div","lpt-contact-field-head");head.append(el("span","lpt-contact-field-title",f.label));
        const headControls=el("div","lpt-contact-field-controls");
        if(f.group==="extra")headControls.append(makeSendToggle(extraFlags.get(f.key)??false,v=>{extraFlags.set(f.key,v);}));
        const rm=button("Remove","lpt-button lpt-contact-field-remove",()=>{activeKeys.delete(f.key);if(f.key==="attire"){draftValues.set("worn","");draftValues.set("removed","");}else draftValues.set(f.key,"");renderDynamic();renderMenu();updateTokenNote();});
        rm.setAttribute("aria-label",`Remove ${f.label}`);headControls.append(rm);head.append(headControls);wrap.append(head);
        if(f.key==="attire"){
          const wLab=el("label","lpt-label","Worn items (one per line)"),wIn=el("textarea","lpt-textarea lpt-contact-input lpt-contact-input-worn");wIn.value=draftValues.get("worn")??"";wIn.addEventListener("input",()=>draftValues.set("worn",wIn.value));wLab.append(wIn);
          const rLab=el("label","lpt-label","Removed items (one per line)"),rIn=el("textarea","lpt-textarea lpt-contact-input lpt-contact-input-removed");rIn.value=draftValues.get("removed")??"";rIn.addEventListener("input",()=>draftValues.set("removed",rIn.value));rLab.append(rIn);
          wrap.append(wLab,rLab);if(focusKey==="attire")requestAnimationFrame(()=>wIn.focus());
        }else{
          const inp=f.multiline?el("textarea",`lpt-textarea lpt-contact-input lpt-contact-input-${f.key}`):el("input",`lpt-input lpt-contact-input lpt-contact-input-${f.key}`);
          if(f.key==="age"&&inp instanceof HTMLInputElement){inp.inputMode="numeric";inp.placeholder="0–999";}
          if(f.max)inp.maxLength=f.max;
          inp.setAttribute("aria-label",f.label);inp.value=draftValues.get(f.key)??"";
          inp.addEventListener("input",()=>{draftValues.set(f.key,inp.value);updateTokenNote();});
          wrap.append(inp);if(focusKey===f.key)requestAnimationFrame(()=>inp.focus());
        }
        dynamicBox.append(wrap);
      }
    };
    const renderMenu=()=>{
      addMenu.replaceChildren();
      const builtins=allOptional.filter(f=>f.group==="builtin"&&!activeKeys.has(f.key));
      const extras=allOptional.filter(f=>f.group==="extra"&&!activeKeys.has(f.key));
      const pushOpt=(label:string,onPick:()=>void,cls="")=>{const b=el("button",`lpt-add-field-option${cls?` ${cls}`:""}`,label);b.type="button";b.setAttribute("role","menuitem");b.addEventListener("click",()=>{closeMenu();onPick();});addMenu.append(b);};
      for(const f of builtins)pushOpt(f.label,()=>{activeKeys.add(f.key);renderDynamic(f.key);renderMenu();});
      if(builtins.length&&extras.length)addMenu.append(el("div","lpt-add-field-divider"));
      for(const f of extras)pushOpt(f.label,()=>{activeKeys.add(f.key);renderDynamic(f.key);renderMenu();updateTokenNote();});
      if(builtins.length||extras.length)addMenu.append(el("div","lpt-add-field-divider"));
      pushOpt("Add custom field…",()=>{if(details.length>=12){this.setError("Keep up to 12 details per contact.");return;}const defOn=!contact?.player&&currentKind!=="Main"&&details.length<3;const d={label:"",value:"",sendToAI:defOn,initialSend:defOn};details.push(d);detailRow(d,true);updateTokenNote();},"is-custom");
    };
    addBtn.addEventListener("click",()=>{const next=addMenu.hidden;renderMenu();addMenu.hidden=!next;addBtn.setAttribute("aria-expanded",String(next));if(next)addMenu.querySelector<HTMLButtonElement>(".lpt-add-field-option")?.focus();});
    renderDynamic();renderMenu();updateTokenNote();
    const toolsRow=el("div","lpt-contact-form-tools");
    toolsRow.append(addWrap);
    if(contact){const delWrap=el("div","lpt-contact-delete-wrap");this.deleteAction(delWrap,{target:"contact",name:contact.name});toolsRow.append(delWrap);}
    if(actionsRow){editForm.insertBefore(dynamicBox,actionsRow);editForm.insertBefore(detailBox,actionsRow);editForm.insertBefore(tokenNote,actionsRow);editForm.insertBefore(toolsRow,actionsRow);}else editForm.append(dynamicBox,detailBox,tokenNote,toolsRow);
    if(!contact)return;
    const form=parent.querySelector<HTMLFormElement>(".lpt-form");if(!form)return;
    const epoch=this.chatEpoch,name=contact.name,key=portraitKey(name);
    const controls=el("div","lpt-portrait-controls"),file=el("input","lpt-portrait-file");
    file.type="file";file.accept="image/png,image/jpeg,image/webp";file.hidden=true;file.setAttribute("aria-label","Choose portrait");
    let preview=this.portrait(name,contact.player);
    const notice=el("small","lpt-portrait-status");notice.setAttribute("aria-live","polite");
    const refreshPreview=()=>{const custom={...this.doc?.portraits};if(pendingPortrait===null)delete custom[key];else if(pendingPortrait)custom[key]=pendingPortrait;const next=this.portrait(name,contact.player,false,custom);preview.replaceWith(next);preview=next;};
    const remove=button("Remove","lpt-button lpt-remove-portrait",()=>{if(epoch!==this.chatEpoch)return;pendingPortrait=null;refreshPreview();remove.disabled=true;notice.textContent="Save to remove the custom portrait.";});
    remove.disabled=!this.doc?.portraits?.[key];
    const choose=button("Change portrait","lpt-button lpt-change-portrait",()=>file.click());
    file.addEventListener("change",()=>{
      const image=file.files?.[0];if(!image)return;choose.disabled=true;
      void preparePortrait(image).then(data=>{if(epoch!==this.chatEpoch||!form.isConnected)return;pendingPortrait=data;refreshPreview();remove.disabled=false;notice.textContent="Portrait ready. Save to apply.";})
        .catch(e=>{if(epoch===this.chatEpoch)this.setError(e instanceof Error?e.message:"Portrait could not be prepared.");})
        .finally(()=>{choose.disabled=false;file.value="";});
    });
    controls.append(preview,choose,file,remove);
    if (this.actions.portraitOptions && this.actions.pickPortrait) {
      const picker = el("select", "lpt-input lpt-portrait-picker");
      picker.setAttribute("aria-label", "Link Lumiverse image");
      const loadingOpt = el("option", "", "Loading Lumiverse images…");
      loadingOpt.value = "";
      picker.append(loadingOpt);
      picker.disabled = true;
      controls.append(picker);
      void this.actions.portraitOptions().then(opts => {
        if (epoch !== this.chatEpoch || !form.isConnected) return;
        picker.replaceChildren();
        const ph = el("option", "", opts.length ? "Link Lumiverse image…" : "No Lumiverse images available");
        ph.value = "";
        picker.append(ph);
        for (const opt of opts) {
          const o = el("option", "", opt.label);
          o.value = opt.id;
          picker.append(o);
        }
        picker.disabled = !opts.length;
      }).catch(() => {
        if (epoch !== this.chatEpoch || !form.isConnected) return;
        picker.replaceChildren();
        const ph = el("option", "", "Lumiverse images unavailable");
        ph.value = "";
        picker.append(ph);
        picker.disabled = true;
      });
      picker.addEventListener("change", () => {
        const imageId = picker.value;
        if (!imageId || !this.actions.pickPortrait) return;
        picker.disabled = true;
        choose.disabled = true;
        notice.textContent = "Loading Lumiverse image…";
        void this.actions.pickPortrait(imageId).then(async rawData => {
          const bytes = portraitBytes(rawData, PORTRAIT_INPUT_LIMIT);
          const mime = rawData.slice(5, rawData.indexOf(";"));
          const prepared = await preparePortrait(new Blob([bytes], { type: mime }));
          if (epoch !== this.chatEpoch || !form.isConnected) return;
          pendingPortrait = prepared;
          refreshPreview();
          remove.disabled = false;
          notice.textContent = "Linked image ready. Save to apply.";
        }).catch(e => {
          if (epoch === this.chatEpoch) {
            notice.textContent = "";
            this.setError(e instanceof Error ? e.message : "Could not load that Lumiverse image.");
          }
        }).finally(() => {
          if (epoch === this.chatEpoch && form.isConnected) {
            picker.disabled = false;
            choose.disabled = false;
            picker.value = "";
          }
        });
      });
    }
    controls.append(notice);const act=form.querySelector(".lpt-actions");if(act)form.insertBefore(controls,act);else form.append(controls);
  }
  private locations(): void {
    const section = el("section", "lpt-locations"); this.content.append(section);
    if (!this.enabled("locations")) { this.empty("Locations is off. Turn it on in the sidebar's Phone tab.", section); return; }
    section.append(button("+ Add place", "lpt-add", () => this.locationForm(section)));
    const current = this.doc!.state.scene.location?.value; const currentName = current && typeof current === "object" && "name" in current ? current.name : "";
    const places = this.doc!.state.locations;
    for (const place of places) {
      const card = el("details", "lpt-card lpt-place"); const isSelected = this.selectedLocation === normalize(place.name); if (isSelected) { card.open = true; this.selectedLocation = null; }
      const isCurrent = this.enabled("scene.location") && normalize(place.name) === normalize(currentName);
      const summary = el("summary", "lpt-summary"); summary.append(el("span", "lpt-card-title", place.name));
      if (isCurrent) summary.append(el("span", "lpt-marker", "Current"));
      if (place.by === "user") summary.append(el("span", "lpt-marker", "edited by you"));
      const body = el("div", "lpt-card-body"); body.append(el("p", "lpt-place-description", place.description || "No description established yet."));
      if (place.relation) body.append(el("p", "lpt-help", place.relation));
      const actions = el("div", "lpt-actions");
      if (isCurrent && this.doc!.settings.apps.Scene) { const toScene = el("button", "lpt-cross-link", "View in Scene"); toScene.type = "button"; toScene.addEventListener("click", () => this.navigate("Scene")); actions.append(toScene); }
      actions.append(button("Edit", "lpt-button", () => this.locationForm(body, place)));
      for(const field of ["description","relation"])this.fieldControls(body,{target:"location",name:place.name,field},`Place ${field}`);this.deleteAction(actions, { target: "location", name: place.name }); body.append(actions); card.append(summary, body); section.append(card);
    }
    if (!places.length) this.empty("No places yet. This fills in when the story establishes a meaningful place.", section);
  }
  private locationForm(parent: HTMLElement, place?: PhoneDocument["state"]["locations"][number]): void {
    if (!place && this.doc!.state.locations.length >= 30) { this.setError("Locations is full (30/30). Delete a place to make room."); return; }
    this.form(parent, [
      { key: "name", label: "Place name", value: place?.name ?? "", required: true, max: 100 },
      { key: "description", label: "Short description", value: place?.description ?? "", multiline: true },
      { key: "relation", label: "How it relates to another place (optional)", value: place?.relation ?? "" },
    ], v => {
      const latest = place ? this.doc?.state.locations.find(p => normalize(p.name) === normalize(place.name)) : undefined;
      const description = place && v.description === place.description ? (latest?.description ?? v.description) : v.description;
      const relation = place && v.relation === place.relation ? (latest?.relation ?? v.relation) : v.relation;
      return { edit: { target: "location", name: place?.name ?? String(v.name), ...(place && v.name !== place.name ? { rename: String(v.name) } : {}), value: { description, relation } } };
    });
  }
  private notes(): void {
    const section = el("section", "lpt-notes"); this.content.append(section); let shown = false;
    for (const key of SECTIONS) {
      if (!this.enabled(`notes.${key}`)) continue; shown = true;
      const group = el("details", "lpt-section lpt-note-section"); group.dataset.section = key; group.open = this.openNoteSections.has(key); group.addEventListener("toggle", () => { if (!group.isConnected) return; if (group.open) this.openNoteSections.add(key); else this.openNoteSections.delete(key); });
      const summary = el("summary", "lpt-summary lpt-section-header");
      const count = this.doc!.state.notes[key].filter(n => !n.resolved).length;
      summary.append(el("span", "lpt-section-title", SECTION_NAMES[key]), el("span", "lpt-counter", `${count}/${this.doc!.settings.notesPerSection}`));
      const body = el("div", "lpt-section-body"); group.append(summary, body);
      const notes = this.doc!.state.notes[key];
      for (const note of notes.filter(n => !n.resolved)) this.noteCard(body, key, note);
      if (!notes.filter(n => !n.resolved).length) this.empty(`No ${SECTION_NAMES[key].toLocaleLowerCase()} yet. Add one, or let the story establish it.`, body);
      const addRow = el("div", "lpt-section-add-row");
      const add = button("+ Add", "lpt-add", () => { group.open = true; this.openNoteSections.add(key); this.noteForm(body, key); });
      addRow.append(add); body.append(addRow);
      const resolved = notes.filter(n => n.resolved);
      if (resolved.length) {
        const old = el("details", "lpt-resolved"); old.append(el("summary", "lpt-summary", `Resolved (${resolved.length})`));
        for (const note of resolved) this.noteCard(old, key, note); body.append(old);
      }
      section.append(group);
    }
    if (!shown) this.empty("All Notes sections are off. Turn one on in the sidebar's Phone tab.", section);
  }
  private noteCard(parent: HTMLElement, key: Section, note: Note): void {
    const card = el("details", "lpt-card lpt-note"); const summary = el("summary", "lpt-summary");
    summary.append(el("span", "lpt-note-line", note.name));
    if (note.addedByUser) summary.append(el("span", "lpt-marker", "added by you"));
    if (note.by === "user" && (!note.addedByUser || note.updated)) summary.append(el("span", "lpt-marker", "edited by you"));
    if (note.updated) { const badge = el("span", "lpt-marker lpt-note-updated"); badge.title = "Updated"; badge.setAttribute("aria-label", "Updated"); const img = el("img", "lpt-updated-icon"); img.src = UI_ICONS.refresh; img.alt = ""; img.draggable = false; img.setAttribute("aria-hidden", "true"); badge.append(img); summary.append(badge); }
    const body = el("div", "lpt-card-body");
    const full=el("div","lpt-note-full");
    for(const field of ["detail","context"] as const) {
      const part=el("section","lpt-note-part");
      part.append(el("span","lpt-note-part-label",field==="detail"?"Detail":"Context"),
        el("p","lpt-note-part-value",note[field]===note.name?"":note[field]));
      this.fieldControls(part,{target:"note",section:key,name:note.name,field},`Note ${field}`);
      full.append(part);
    }
    body.append(full);
    const actions = el("div", "lpt-actions");
    if (key === "people" && this.doc!.settings.apps.Contacts) {
      const matchedName = contactMatch(this.doc!, note.name) ?? note.name;
      const matchedContact = this.doc!.state.contacts.find(c => normalize(c.name) === normalize(matchedName));
      if (matchedContact) {
        const extraEntries = EXTRA_CONTACT_KEYS.filter(k => matchedContact.fields[k]);
        if (extraEntries.length) {
          const extrasBox = el("div", "lpt-note-contact-extras");
          for (const k of extraEntries) {
            const cell = matchedContact.fields[k]!; const row = el("div", "lpt-note-extra-row");
            row.append(el("span", "lpt-note-part-label", FIELD_NAMES[k]));
            const valEl = el("span", "lpt-note-extra-value");
            if (k === "appearance") { const items = splitBadgeItems("appearance", Array.isArray(cell.value) ? cell.value : typeof cell.value === "string" ? cell.value : ""); valEl.append(items.length ? this.badgeList("appearance", items, cell.inferred) : document.createTextNode(valueText(cell))); }
            else { valEl.append(document.createTextNode(valueText(cell))); if (cell.inferred) valEl.append(" ", el("span", "lpt-marker lpt-inferred-badge", "inferred")); }
            row.append(valEl); extrasBox.append(row);
          }
          body.append(extrasBox);
        }
        const toCon = el("button", "lpt-cross-link", "View contact"); toCon.type = "button"; toCon.addEventListener("click", () => this.openContact(matchedContact.name, "Notes")); actions.append(toCon);
      }
    }
    actions.append(button("Edit", "lpt-button", () => this.noteForm(body, key, note)));
    for(const field of (key==="plots"?["resolved"]:[]))this.fieldControls(body,{target:"note",section:key,name:note.name,field},`Note ${field}`);this.deleteAction(actions, { target: "note", section: key, name: note.name }); body.append(actions); card.append(summary, body); parent.append(card);
  }
  private noteForm(parent: HTMLElement, key: Section, note?: Note): void {
    if (!note && this.doc!.state.notes[key].filter(n => !n.resolved).length >= this.doc!.settings.notesPerSection) { this.setError("This section is full. Delete a note to make room."); return; }
    const labels = SECTION_FIELDS[key]; const fields: FormField[] = [
      { key: "name", label: labels[0], value: note?.name ?? "", required: true, max: 100 },
      { key: "detail", label: labels[1], value: note?.detail ?? "", multiline: true, max: 240 },
    ];
    if (labels[2]) fields.push({ key: "context", label: labels[2], value: note?.context ?? "", max: 240 });
    if (key === "plots") fields.push({ key: "resolved", label: "Resolved", value: String(note?.resolved ?? false), check: true });
    if (key === "misc") fields.push({ key: "sendToAI", label: "Send to AI", value: String(note?.sendToAI ?? false), check: true });
    this.form(parent, fields, v => ({ edit: { target: "note", section: key, name: note?.name ?? String(v.name),
      ...(note && v.name !== note.name ? { rename: String(v.name) } : {}), value: {
        ...(!note || v.detail !== note.detail ? { detail: v.detail } : {}),
        ...(!note || (v.context ?? "") !== note.context ? { context: v.context ?? "" } : {}),
        ...(key === "plots" && (!note || v.resolved !== note.resolved) ? { resolved: v.resolved } : {}),
        ...(key === "misc" && (!note || v.sendToAI !== note.sendToAI) ? { sendToAI: v.sendToAI } : {}),
      } } }));
  }
  private nextStatId(prefix = "st"): string {
    this.statSeq += 1;
    return `${prefix}_${Date.now().toString(36)}_${this.statSeq.toString(36)}`;
  }
  private updatedBadge(): HTMLElement {
    const badge = el("span", "lpt-marker lpt-note-updated");
    badge.title = "Updated";
    badge.setAttribute("aria-label", "Updated");
    const img = el("img", "lpt-updated-icon");
    img.src = UI_ICONS.refresh;
    img.alt = "";
    img.draggable = false;
    img.setAttribute("aria-hidden", "true");
    badge.append(img);
    return badge;
  }
  private stats(): void {
    const doc = this.doc!;
    const section = el("section", "lpt-stats");
    this.content.append(section);
    if (!this.enabled("stats")) {
      this.empty("Stats tracking is off. Turn it on in the sidebar's Phone tab.", section);
      return;
    }
    const stats = doc.state.stats ?? { fields: [], characters: [] };
    const activeFields = stats.fields.filter(f => !f.removed);
    const sentCount = activeSentCount(stats);

    const head = el("div", "lpt-stats-head");
    const tokenEst = estimateStatsTokens(stats);
    const tokenNote = el(
      "p",
      "lpt-send-ai-note lpt-stats-token-note lpt-help",
      tokenEst > 0 ? `Stats adds about ${tokenEst} tokens per reply` : "Stats adds 0 tokens per reply (no sent stats yet)"
    );
    head.append(tokenNote);
    section.append(head);

    this.ensureStatsPresets();
    if (!activeFields.length) {
      const starterBox = el("div", "lpt-card lpt-stats-starter");
      starterBox.append(
        el("p", "lpt-help", "Choose a starter or saved preset, or add fields manually.")
      );
      this.appendStatsStarterRow(starterBox, true, section);
      section.append(starterBox);
    }

    const charSection = el("div", "lpt-stats-chars");
    const charHead = el("div", "lpt-stats-subhead");
    charHead.append(
      el("span", "lpt-section-title", "Characters"),
      el("span", "lpt-counter", `${stats.characters.length}/${STATS_MAX_CHARACTERS}`)
    );
    if (stats.characters.length < STATS_MAX_CHARACTERS) {
      const trackBtn = button("", "lpt-add lpt-stats-track-btn lpt-icon-action", () => this.statTrackForm(section));
      trackBtn.setAttribute("aria-label", "Track character");
      trackBtn.title = "Track character";
      trackBtn.append(actionImage("add"));
      charHead.append(trackBtn);
    }
    charSection.append(charHead);
    if (stats.characters.length >= STATS_MAX_CHARACTERS) {
      charSection.append(el("p", "lpt-help lpt-stats-limit", `Limit reached (${STATS_MAX_CHARACTERS}/${STATS_MAX_CHARACTERS}). Stop tracking a character to add another.`));
    }

    if (!stats.characters.length) {
      this.empty("No characters tracked yet. Tap + to pick up to 4 existing contacts.", charSection);
    } else {
      for (let ci = 0; ci < stats.characters.length; ci++) {
        const ch = stats.characters[ci];
        const chKey = normalize(ch.name);
        const card = el("details", "lpt-card lpt-note lpt-stats-char");
        card.open = this.openStatChars.has(chKey) || (this.openStatChars.size === 0 && ci === 0);
        card.addEventListener("toggle", () => {
          if (!card.isConnected) return;
          if (card.open) this.openStatChars.add(chKey);
          else this.openStatChars.delete(chKey);
        });
        const summary = el("summary", "lpt-summary lpt-stats-char-summary");
        summary.append(el("span", "lpt-note-line lpt-stats-char-name", ch.name));
        const anyUpdated = activeFields.some(f => ch.values[f.id]?.updated);
        if (anyUpdated) summary.append(this.updatedBadge());
        card.append(summary);

        const body = el("div", "lpt-card-body lpt-stats-body");
        if (!activeFields.length) {
          body.append(el("p", "lpt-help", "Add sheet fields above to track stats for this character."));
        } else {
          for (const field of activeFields) {
            const cell = ch.values[field.id];
            const row = el("div", "lpt-stats-row");
            const labelWrap = el("div", "lpt-stats-label-wrap");
            labelWrap.append(el("span", "lpt-stats-label", field.label));
            if (cell?.updated) labelWrap.append(this.updatedBadge());
            if (!field.sendToAI) labelWrap.append(el("span", "lpt-marker lpt-stats-local-badge", "user only"));
            row.append(labelWrap);

            if (field.kind === "number") {
              const min = field.min ?? STATS_DEFAULT_MIN;
              const max = field.max ?? STATS_DEFAULT_MAX;
              const current = typeof cell?.value === "number" ? cell.value : (field.start ?? STATS_DEFAULT_START);
              const stepper = el("div", "lpt-stats-stepper");
              const dec = button("↓", "lpt-button lpt-stats-step", () => {
                if (current <= min) return;
                void this.change({ edit: { target: "stat", name: ch.name, field: field.id, value: { op: "set_value", name: ch.name, fieldId: field.id, value: current - 1 } } });
              });
              dec.setAttribute("aria-label", `Decrease ${field.label} for ${ch.name}`);
              dec.disabled = current <= min;

              const valBtn = button(String(current), "lpt-button lpt-stats-val", () => {
                this.form(section, [{ key: "value", label: `${ch.name} — ${field.label} (${min} to ${max})`, value: String(current), required: true, max: 12 }], values => {
                  const n = Number(String(values.value).trim());
                  if (!Number.isFinite(n)) throw new Error("Enter a number.");
                  return { edit: { target: "stat", name: ch.name, field: field.id, value: { op: "set_value", name: ch.name, fieldId: field.id, value: Math.round(n) } } };
                });
              });
              valBtn.setAttribute("aria-label", `Edit ${field.label} for ${ch.name}`);

              const inc = button("↑", "lpt-button lpt-stats-step", () => {
                if (current >= max) return;
                void this.change({ edit: { target: "stat", name: ch.name, field: field.id, value: { op: "set_value", name: ch.name, fieldId: field.id, value: current + 1 } } });
              });
              inc.setAttribute("aria-label", `Increase ${field.label} for ${ch.name}`);
              inc.disabled = current >= max;

              stepper.append(dec, valBtn, inc);
              row.append(stepper);
              this.fieldControls(row, { target: "stat", name: ch.name, field: field.id }, `${ch.name} ${field.label}`);
            } else {
              const currentText = typeof cell?.value === "string" ? cell.value : "";
              const valBtn = button(currentText || "Tap to set", `lpt-button lpt-stats-text-val${currentText ? "" : " is-empty"}`, () => {
                this.form(section, [{ key: "value", label: `${ch.name} — ${field.label}`, value: currentText, max: 160 }], values => ({
                  edit: { target: "stat", name: ch.name, field: field.id, value: { op: "set_value", name: ch.name, fieldId: field.id, value: String(values.value).trim() } },
                }));
              });
              valBtn.setAttribute("aria-label", `Edit ${field.label} for ${ch.name}`);
              row.append(valBtn);
            }
            body.append(row);
          }
        }
        const actions = el("div", "lpt-actions lpt-stats-char-actions");
        actions.append(button("Stop tracking", "lpt-delete lpt-stats-untrack", () => {
          void this.change({ edit: { target: "stat", name: ch.name, value: { op: "untrack_character", name: ch.name } } });
        }));
        body.append(actions);
        card.append(body);
        charSection.append(card);
      }
    }
    section.append(charSection);

    const fieldsDetails = el("details", "lpt-section lpt-stats-fields-section");
    fieldsDetails.open = this.openStatFields;
    fieldsDetails.addEventListener("toggle", () => {
      if (fieldsDetails.isConnected) this.openStatFields = fieldsDetails.open;
    });
    const fSummary = el("summary", "lpt-summary lpt-section-header");
    fSummary.append(
      el("span", "lpt-section-title", "Sheet fields"),
      (() => { const c = el("span", "lpt-counter", `${activeFields.length}/${STATS_MAX_FIELDS} · ${sentCount}/${STATS_MAX_SENT_FIELDS} AI`); c.title = `${activeFields.length} of ${STATS_MAX_FIELDS} stats created · ${sentCount} of ${STATS_MAX_SENT_FIELDS} sent to the AI`; return c; })()
    );
    const fBody = el("div", "lpt-section-body lpt-stats-fields-body");
    for (let i = 0; i < activeFields.length; i++) {
      const f = activeFields[i];
      const fRow = el("div", "lpt-stats-field-row");
      const meta = el("div", "lpt-stats-field-meta");
      meta.append(
        el("span", "lpt-stats-field-name", f.label),
        el("span", "lpt-help lpt-stats-field-range", f.kind === "number" ? `${f.min ?? STATS_DEFAULT_MIN}–${f.max ?? STATS_DEFAULT_MAX}, start ${f.start ?? STATS_DEFAULT_START}` : "text (user only)")
      );
      fRow.append(meta);

      const descId = `lpt-stat-ai-desc-${f.id}`;
      const toggle = el("label", "lpt-send-ai-toggle");
      const cb = el("input", "lpt-send-ai-check lpt-sr-only");
      cb.type = "checkbox";
      cb.checked = f.sendToAI;
      cb.setAttribute("aria-describedby", descId);
      const pIcon = actionImage(f.sendToAI ? "powerOn" : "powerOff");
      pIcon.className = "lpt-power-icon";
      const sr = el("span", "lpt-sr-only", "Include this in what the AI sees.");
      sr.id = descId;
      cb.addEventListener("change", () => {
        if (cb.checked && !f.sendToAI && sentCount >= STATS_MAX_SENT_FIELDS) {
          cb.checked = false;
          pIcon.src = ACTION_IMAGES.powerOff;
          this.setError(`Up to ${STATS_MAX_SENT_FIELDS} fields can be sent to the AI. Turn off Send to AI on another field first.`);
          return;
        }
        pIcon.src = cb.checked ? ACTION_IMAGES.powerOn : ACTION_IMAGES.powerOff;
        void this.change({ edit: { target: "stat", value: { op: "update_field", id: f.id, sendToAI: cb.checked } } });
      });
      toggle.append(cb, pIcon, el("span", "lpt-send-ai-label", "Send to AI"), sr);

      const ctrl = el("div", "lpt-stats-field-controls");
      const up = button("↑", "lpt-button lpt-stats-move", () => {
        if (i === 0) return;
        const order = activeFields.map(x => x.id);
        [order[i - 1], order[i]] = [order[i], order[i - 1]];
        void this.change({ edit: { target: "stat", value: { op: "reorder_fields", order } } });
      });
      up.setAttribute("aria-label", `Move ${f.label} up`);
      up.disabled = i === 0;
      const down = button("↓", "lpt-button lpt-stats-move", () => {
        if (i === activeFields.length - 1) return;
        const order = activeFields.map(x => x.id);
        [order[i], order[i + 1]] = [order[i + 1], order[i]];
        void this.change({ edit: { target: "stat", value: { op: "reorder_fields", order } } });
      });
      down.setAttribute("aria-label", `Move ${f.label} down`);
      down.disabled = i === activeFields.length - 1;
      const editBtn = button("Edit", "lpt-button lpt-stats-field-edit", () => this.statFieldForm(section, f));
      const remBtn = button("Remove", "lpt-delete lpt-stats-field-remove", () => {
        void this.change({ edit: { target: "stat", value: { op: "remove_field", id: f.id } } });
      });
      ctrl.append(toggle, up, down, editBtn, remBtn);
      fRow.append(ctrl);
      fBody.append(fRow);
    }

    const addRow = el("div", "lpt-section-add-row");
    if (activeFields.length < STATS_MAX_FIELDS) {
      addRow.append(button("+ Add field", "lpt-add lpt-stats-add-field", () => this.statFieldForm(section)));
    } else {
      addRow.append(el("p", "lpt-help lpt-stats-limit", `Field limit reached (${STATS_MAX_FIELDS}/${STATS_MAX_FIELDS}). Remove a field to add another.`));
    }
    fBody.append(addRow);
    fieldsDetails.append(fSummary, fBody);
    section.append(fieldsDetails);

    if (this.actions.personal) {
      const presetDetails = el("details", "lpt-card lpt-note lpt-stats-presets");
      presetDetails.open = this.openStatsPresets;
      presetDetails.addEventListener("toggle", () => { if (presetDetails.isConnected) this.openStatsPresets = presetDetails.open; });
      const pSummary = el("summary", "lpt-summary lpt-stats-fields-summary");
      pSummary.append(
        el("span", "lpt-section-title", "Sheet presets"),
        el("span", "lpt-counter", `${this.statsPresets.length}/20`)
      );
      const pBody = el("div", "lpt-card-body lpt-stats-presets-body");
      this.appendStatsStarterRow(pBody, false, section);
      const nameInput = el("input", "lpt-input lpt-stats-preset-name");
      nameInput.type = "text";
      nameInput.maxLength = 40;
      nameInput.placeholder = "Preset name";
      nameInput.value = this.statsPresetName;
      nameInput.disabled = this.statsPresetBusy;
      nameInput.setAttribute("aria-label", "Stats preset name");
      nameInput.addEventListener("input", () => { this.statsPresetName = nameInput.value; });
      pBody.append(nameInput);

      const isBuiltIn = STATS_STARTERS.some(s => s.id === this.statsPresetChoice);
      const fieldPayload = activeFields.map(f => ({
        label: f.label,
        kind: f.kind,
        ...(f.kind === "number" ? { min: f.min ?? STATS_DEFAULT_MIN, max: f.max ?? STATS_DEFAULT_MAX, start: f.start ?? STATS_DEFAULT_START } : {}),
        sendToAI: f.sendToAI,
      }));
      const pActions = el("div", "lpt-actions lpt-stats-preset-actions");
      const saveBtn = button("Save as preset", "lpt-button", () => this.runStatsPreset({ kind: "stats_preset_save", name: this.statsPresetName, fields: fieldPayload }, "Preset saved.", true));
      saveBtn.disabled = this.statsPresetBusy || !activeFields.length || this.statsPresets.length >= 20;
      const updBtn = button("Update", "lpt-button", () => this.runStatsPreset({ kind: "stats_preset_update", id: this.statsPresetChoice, fields: fieldPayload }, "Preset updated."));
      updBtn.disabled = this.statsPresetBusy || isBuiltIn || !activeFields.length;
      const renBtn = button("Rename", "lpt-button", () => this.runStatsPreset({ kind: "stats_preset_rename", id: this.statsPresetChoice, name: this.statsPresetName }, "Preset renamed."));
      renBtn.disabled = this.statsPresetBusy || isBuiltIn;
      const delBtn = button("Delete", "lpt-button", () => this.runStatsPreset({ kind: "stats_preset_delete", id: this.statsPresetChoice }, "Preset deleted."));
      delBtn.disabled = this.statsPresetBusy || isBuiltIn;
      pActions.append(saveBtn, updBtn, renBtn, delBtn);
      pBody.append(pActions);
      if (this.statsPresetStatus) pBody.append(el("p", "lpt-help lpt-stats-preset-status", this.statsPresetStatus));
      presetDetails.append(pSummary, pBody);
      section.append(presetDetails);
    }
  }
  private ensureStatsPresets(): void {
    if (!this.actions.personal || this.statsPresetsLoaded || this.statsPresetBusy) return;
    this.statsPresetBusy = true;
    void this.actions.personal().then(reply => {
      const p = readPersonal(reply.personal);
      this.statsPresets = p.statsPresets;
      this.statsPresetRev = p.revision;
      this.statsPresetsLoaded = true;
      this.statsPresetBusy = false;
      if (this.app === "Stats") this.render();
    }).catch(() => {
      this.statsPresetBusy = false;
    });
  }
  private runStatsPreset(change: unknown, okMsg: string, selectNewest = false): void {
    if (!this.actions.personal || this.statsPresetBusy) return;
    this.statsPresetBusy = true;
    this.statsPresetStatus = "";
    this.render();
    void this.actions.personal(change, this.statsPresetRev).then(reply => {
      const p = readPersonal(reply.personal);
      this.statsPresets = p.statsPresets;
      this.statsPresetRev = p.revision;
      this.statsPresetsLoaded = true;
      if (selectNewest && p.statsPresets.length) {
        this.statsPresetChoice = p.statsPresets[p.statsPresets.length - 1].id;
        this.statsPresetName = "";
      } else if (!STATS_STARTERS.some(s => s.id === this.statsPresetChoice) && !p.statsPresets.some(x => x.id === this.statsPresetChoice)) {
        this.statsPresetChoice = "dnd";
      }
      this.statsPresetStatus = okMsg;
      this.statsPresetBusy = false;
      this.render();
    }).catch(() => {
      this.statsPresetStatus = "Could not save preset. Check the name and fields.";
      this.statsPresetBusy = false;
      this.render();
    });
  }
  private appendStatsStarterRow(parent: HTMLElement, includeAddField: boolean, section: HTMLElement): void {
    const row = el("div", "lpt-actions lpt-stats-starter-actions");
    const select = el("select", "lpt-input lpt-stats-preset-select");
    select.setAttribute("aria-label", "Stats starter or preset");
    const builtInGroup = document.createElement("optgroup");
    builtInGroup.label = "Starters";
    for (const st of STATS_STARTERS) {
      const opt = el("option", "", st.name);
      opt.value = st.id;
      builtInGroup.append(opt);
    }
    select.append(builtInGroup);
    if (this.statsPresets.length) {
      const customGroup = document.createElement("optgroup");
      customGroup.label = "Saved presets";
      for (const sp of this.statsPresets) {
        const opt = el("option", "", sp.name);
        opt.value = sp.id;
        customGroup.append(opt);
      }
      select.append(customGroup);
    }
    const validChoice = STATS_STARTERS.some(s => s.id === this.statsPresetChoice) || this.statsPresets.some(p => p.id === this.statsPresetChoice);
    if (!validChoice) this.statsPresetChoice = "dnd";
    select.value = this.statsPresetChoice;
    select.addEventListener("change", () => {
      this.statsPresetChoice = select.value;
      if (!includeAddField) this.render();
    });
    const applyBtn = button("Apply", "lpt-button lpt-stats-starter-btn", () => {
      const builtIn = STATS_STARTERS.find(s => s.id === this.statsPresetChoice);
      const custom = this.statsPresets.find(p => p.id === this.statsPresetChoice);
      const chosen = builtIn ?? custom;
      if (!chosen) return;
      const presetKind = builtIn ? builtIn.id : "custom";
      const fields = chosen.fields.map((f, i) => ({
        id: this.nextStatId(`${presetKind}${i}`),
        label: f.label,
        kind: f.kind,
        ...(f.kind === "number" ? { min: f.min ?? STATS_DEFAULT_MIN, max: f.max ?? STATS_DEFAULT_MAX, start: f.start ?? STATS_DEFAULT_START } : {}),
        ...(f.sendToAI !== undefined ? { sendToAI: f.sendToAI } : {}),
      }));
      void this.change({ edit: { target: "stat", value: { op: "apply_starter", preset: presetKind, fields } } });
    });
    row.append(select, applyBtn);
    if (includeAddField) {
      row.append(button("+ Add field", "lpt-add lpt-stats-add-field", () => this.statFieldForm(section)));
    }
    parent.append(row);
  }
  private statTrackForm(parent: HTMLElement): void {
    const doc = this.doc!;
    const tracked = new Set((doc.state.stats?.characters ?? []).map(c => normalize(c.name)));
    const available = doc.state.contacts.filter(c => !tracked.has(normalize(c.name)));
    if (!available.length) {
      this.setError("No untracked contacts available. Add a contact in Contacts first.");
      return;
    }
    const options: [[string, string], ...Array<[string, string]>] = [
      ["", "Choose a contact"],
      ...available.map(c => [c.name, c.name] as [string, string]),
    ];
    this.form(parent, [{ key: "name", label: "Character to track", value: "", options, required: true }], values => {
      const name = String(values.name).trim();
      if (!name) throw new Error("Choose a contact.");
      return { edit: { target: "stat", name, value: { op: "track_character", name } } };
    });
  }
  private statFieldForm(parent: HTMLElement, existing?: StatField): void {
    const fields: FormField[] = [
      { key: "label", label: `Stat name (up to ${STATS_MAX_LABEL_LENGTH} letters)`, value: existing?.label ?? "", max: STATS_MAX_LABEL_LENGTH, required: true },
      ...(!existing ? [{ key: "kind", label: "Type", value: "number", options: [["number", "Number (AI can change)"], ["text", "Text (only you edit)"]] as [[string, string], ...Array<[string, string]>], required: true }] : []),
      ...(!existing || existing.kind === "number" ? [
        { key: "min", label: "Lowest number", value: String(existing?.min ?? STATS_DEFAULT_MIN), max: 8, required: true },
        { key: "max", label: "Highest number", value: String(existing?.max ?? STATS_DEFAULT_MAX), max: 8, required: true },
        { key: "start", label: "Starting number", value: String(existing?.start ?? STATS_DEFAULT_START), max: 8, required: true },
      ] : []),
    ];
    this.form(parent, fields, values => {
      const label = String(values.label).trim();
      if (!label || label.length > STATS_MAX_LABEL_LENGTH) throw new Error(`Use a label up to ${STATS_MAX_LABEL_LENGTH} characters.`);
      if (existing) {
        if (existing.kind === "number") {
          const min = Math.round(Number(values.min));
          const max = Math.round(Number(values.max));
          const start = Math.round(Number(values.start));
          if (!Number.isSafeInteger(min) || !Number.isSafeInteger(max) || !Number.isSafeInteger(start) || min > max || start < min || start > max) {
            throw new Error("Enter valid integers with min <= start <= max.");
          }
          return { edit: { target: "stat", value: { op: "update_field", id: existing.id, label, min, max, start } } };
        }
        return { edit: { target: "stat", value: { op: "update_field", id: existing.id, label } } };
      }
      const kind = values.kind === "text" ? "text" : "number";
      const id = this.nextStatId("st");
      if (kind === "number") {
        const min = Math.round(Number(values.min));
        const max = Math.round(Number(values.max));
        const start = Math.round(Number(values.start));
        if (!Number.isSafeInteger(min) || !Number.isSafeInteger(max) || !Number.isSafeInteger(start) || min > max || start < min || start > max) {
          throw new Error("Enter valid integers with min <= start <= max.");
        }
        return { edit: { target: "stat", value: { op: "add_field", id, label, kind, min, max, start } } };
      }
      return { edit: { target: "stat", value: { op: "add_field", id, label, kind } } };
    });
    const formEl = parent.querySelector<HTMLFormElement>("form.lpt-form");
    if (formEl) {
      const top = el("div", "lpt-stats-form-head");
      top.append(el("span", "lpt-section-title", existing ? "Edit stat" : "New stat"));
      const tip = el("p", "lpt-help lpt-stats-form-tip", "Numbers can go up or down as the story plays out, staying between Lowest and Highest. Newly tracked characters begin at Starting number. Text stats are short notes only you edit.");
      tip.hidden = true;
      const helpBtn = button("?", "lpt-button lpt-stats-form-help", () => {
        tip.hidden = !tip.hidden;
        helpBtn.setAttribute("aria-expanded", String(!tip.hidden));
      });
      helpBtn.setAttribute("aria-label", "Explain stat fields");
      helpBtn.setAttribute("aria-expanded", "false");
      helpBtn.title = "What do these mean?";
      top.append(helpBtn);
      formEl.prepend(top, tip);
    }
    if (!existing) {
      const kindSel = parent.querySelector<HTMLSelectElement>('select[name="kind"]');
      const numFields = ["min", "max", "start"].map(k => parent.querySelector<HTMLInputElement>(`input[name="${k}"]`)).filter(Boolean) as HTMLInputElement[];
      const toggleNums = () => {
        const isNum = !kindSel || kindSel.value === "number";
        for (const inp of numFields) {
          inp.required = isNum;
          const lbl = inp.closest("label");
          if (lbl) lbl.hidden = !isNum;
        }
      };
      kindSel?.addEventListener("change", toggleNums);
      toggleNums();
    }
  }
  private calendar():void{
    const doc=this.doc!,section=el("section","lpt-calendar");this.content.append(section);
    if(!this.enabled("calendar")){this.empty("Calendar tracking is off. Turn it on in the sidebar's Phone tab.",section);return;}
    const clock=storyClock(doc);
    section.append(el("p","lpt-calendar-clock lpt-help",clock.date?`Story date: ${clock.date}`:!doc.settings.apps.Scene||!doc.settings.enabled["scene.date"]?"Scene date tracking is off.":"Story date is not established."));
    const header=el("div","lpt-calendar-header"),entries=doc.state.calendar??[];header.append(el("h2","lpt-section-title","Events and alarms"),el("span","lpt-counter",`${entries.length}/${CALENDAR_CAP}`),(()=>{const b=button("","lpt-add lpt-calendar-add lpt-icon-action",()=>this.calendarForm(section));b.setAttribute("aria-label","Add event");b.title="Add event";b.append(actionImage("add"));return b;})());section.append(header);
    if(!entries.length)this.empty("No events stated yet. Established plans and alarms appear here, or add one yourself.",section);
    const list=el("div","lpt-calendar-list");
    const controls=el("details","lpt-calendar-protection lpt-calendar-controls");
    controls.append(el("summary","lpt-calendar-protection-title","Locks and restore"));
    for(const event of [...entries].sort((a,b)=>Number(a.completed)-Number(b.completed)||b.at.index-a.at.index)){
      const status=alarmStatus(event,clock),card=el("article",`lpt-card lpt-calendar-item${event.completed?" is-completed":""}${event.alarm?" is-alarm":""}${status==="Due in story"?" is-due":""}`);
      card.append(el("h3","lpt-card-title lpt-calendar-title",event.name));const when=el("div","lpt-calendar-when");when.append(el("span",`lpt-calendar-date${event.date?"":" is-empty"}`,event.date||"Date not stated"),el("span",`lpt-calendar-time${event.time?"":" is-empty"}`,event.time||"Time not stated"));card.append(when,el("span","lpt-calendar-status lpt-marker",status));
      const group=el("div","lpt-calendar-protection-group");
      if(entries.length>1)group.append(el("p","lpt-help lpt-calendar-protection-name",event.name));
      for(const field of CALENDAR_FIELDS)this.fieldControls(group,{target:"calendar",name:event.name,field},field==="completed"?"Completed":field[0].toUpperCase()+field.slice(1));
      controls.append(group);
      const doneBtn=button("","lpt-button lpt-calendar-complete lpt-icon-action",()=>{void this.change({edit:{target:"calendar",name:event.name,value:{completed:!event.completed}}});});
      doneBtn.setAttribute("aria-label",event.completed?"Mark pending":"Mark done");doneBtn.title=event.completed?"Mark pending":"Mark done";
      if(event.completed){const ri=el("img","lpt-action-image");ri.src=FIELD_ICONS.restore;ri.alt="";ri.draggable=false;ri.setAttribute("aria-hidden","true");doneBtn.append(ri);}else doneBtn.append(actionImage("done"));
      const actions=el("div","lpt-actions lpt-calendar-actions");actions.append(doneBtn,button("Edit","lpt-button lpt-calendar-edit",()=>this.calendarForm(card,event)));this.deleteAction(actions,{target:"calendar",name:event.name});card.append(actions);list.append(card);
    }
    section.append(list);
    if(entries.length)section.append(controls);
  }
  private calendarForm(parent:HTMLElement,event?:CalendarEvent):void{
    this.form(parent,[{key:"name",label:"Event",value:event?.name??"",required:true,max:100},{key:"date",label:"Story date or day (optional)",value:event?.date??"",max:80},{key:"time",label:"Story time (optional)",value:event?.time??"",max:80},{key:"alarm",label:"Story-time alarm",value:String(event?.alarm??false),check:true},{key:"completed",label:"Completed",value:String(event?.completed??false),check:true}],values=>{
      const patch:Record<string,unknown>={};for(const field of CALENDAR_FIELDS)if(event?values[field]!==event[field]:values[field]!==""&&values[field]!==false)patch[field]=values[field];return {edit:{target:"calendar",name:event?.name??String(values.name),...(event&&values.name!==event.name?{rename:String(values.name)}:{}),value:patch}};
    });
  }
  private messages():void{
    const section=el("section","lpt-messages");this.content.append(section);
    if(!this.enabled("messages")){this.selectedText=null;this.content.dataset.thread="false";this.empty("Messages is off. Turn it on in the sidebar's Phone tab.",section);return;}
    const threads=conversations(this.doc!.state.messages,this.reads);
    if(this.selectedText!==null&&!threads.some(t=>t.key===this.selectedText)){const c=this.doc!.state.contacts.find(c=>normalize(c.name)===this.selectedText);if(c)threads.push({key:normalize(c.name),name:c.name,messages:[],unread:0});else this.selectedText=null;}
    const selected=threads.find(t=>t.key===this.selectedText);
    if(selected){this.conversation(section,selected);return;}
    this.content.dataset.thread="false";if(!threads.length)this.empty("No texts yet. Actual texts sent to you will appear here.",section);
    const list=el("div","lpt-conversations");for(const thread of threads){const row=button("","lpt-conversation lpt-thread-row",()=>{this.selectedText=thread.key;this.render();this.markVisibleConversation();this.content.querySelector<HTMLElement>(".lpt-thread-back")?.focus();});row.dataset.conversation=thread.key;const last=thread.messages.at(-1),copy=el("span","lpt-thread-copy");copy.append(el("span","lpt-card-title",thread.name),el("span","lpt-thread-preview",last?`${last.direction==="outgoing"?"You: ":""}${last.text.replace(/\s+/g," ")}`:"No texts yet"));row.append(this.portrait(thread.name,this.doc!.state.contacts.some(c=>c.player&&normalize(c.name)===normalize(thread.name)),thread.group),copy);if(last?.time)row.append(el("small","lpt-thread-time",last.time));row.append(this.unreadBadge(thread.key));list.append(row);}section.append(list);
  }
  private conversation(parent:HTMLElement,thread:Conversation):void{
    const chatId=this.doc!.chatId,epoch=this.chatEpoch;const card=el("div","lpt-thread");card.dataset.conversation=thread.key;const header=el("header","lpt-thread-header");
    const back=button("Back","lpt-button lpt-thread-back",()=>{this.selectedText=null;this.render();});back.setAttribute("aria-label","Back to Messages");header.append(back,this.portrait(thread.name,false,thread.group),el("h2","lpt-thread-name",thread.name));if(!thread.group){const c=this.doc!.state.contacts.find(c=>normalize(c.name)===thread.key);if(c){const link=button("Contact","lpt-button lpt-thread-contact",()=>this.openContact(c.name,"Messages"));header.append(link);}}card.append(header);
    const list=el("div","lpt-text-list");list.setAttribute("role","log");list.setAttribute("aria-label",`Texts with ${thread.name}`);let sender="",direction="",day:string|undefined;
    const group=thread.group===true||new Set(thread.messages.filter(m=>m.direction==="incoming").map(m=>normalize(m.from))).size>1;
    for(const message of thread.messages){if(this.enabled("scene.date")&&message.date&&message.date!==day){list.append(el("p","lpt-text-date",message.date));day=message.date;sender="";}
      const together=sender===normalize(message.from)&&direction===message.direction;
      const item=el("article",`lpt-text-message ${message.direction==="outgoing"?"lpt-outgoing":"lpt-incoming"}${together?" lpt-text-continuation":""}`);
      if(group&&!together)item.append(el("p","lpt-text-sender",message.direction==="outgoing"?"You":message.from));item.append(el("p","lpt-text-body",message.text));if(message.time)item.append(el("span","lpt-text-time",message.time));list.append(item);sender=normalize(message.from);direction=message.direction;
    }
    if(!thread.messages.length)this.empty("No texts sent here yet. Your reply appears after you send it from the chat input.",list);card.append(list);
    if(thread.key){
      if(!this.prefs.dismissed.includes("Draft hint")){const hint=el("div","lpt-draft-hint"),hide=button("×","lpt-dismiss",()=>{void this.actions.preferences({dismiss:"Draft hint"}).then(p=>{this.receivePreferences(p);hint.remove();}).catch(()=>this.setError("Could not hide the explanation."));});hide.setAttribute("aria-label","Hide draft explanation");hint.append(el("small","lpt-help","Adds to the chat input for you to review. It does not send."),hide);card.append(hint);}
      const form=el("form","lpt-reply"),label=el("label","lpt-reply-label"),labelText=el("span","lpt-sr-only",`Reply to ${thread.name}`),input=el("textarea","lpt-textarea lpt-reply-input");input.rows=1;input.maxLength=3000;input.required=true;input.placeholder=`Reply to ${thread.name}`;label.append(labelText);input.value=this.replyDrafts.get(thread.key)??"";label.append(input);const selection=this.replySelections.get(thread.key);if(selection)input.setSelectionRange(selection.start,selection.end);input.addEventListener("select",()=>{if(epoch===this.chatEpoch&&input.isConnected)this.replySelections.set(thread.key,{start:input.selectionStart,end:input.selectionEnd});});
      const counter=el("span","lpt-reply-counter");counter.id=`lpt-reply-counter-${this.actions.uuid()}`;input.setAttribute("aria-describedby",counter.id);counter.title="160 is a guide, not a limit. Replies may still contain up to 3,000 characters.";const updateCounter=()=>{const count=replyCharacters(input.value);counter.textContent=`${count}/${REPLY_TARGET} characters${count>REPLY_TARGET?" · over target":""}`;counter.classList.toggle("is-over",count>REPLY_TARGET);};updateCounter();
      const grow=()=>{const bottom=list.scrollHeight-list.clientHeight-list.scrollTop<30;input.rows=1;const css=getComputedStyle(input),height=input.scrollHeight-parseFloat(css.paddingTop)-parseFloat(css.paddingBottom);input.rows=Math.min(2,Math.max(1,Math.ceil(height/parseFloat(css.lineHeight))));if(bottom)list.scrollTop=list.scrollHeight;};input.addEventListener("input",()=>{if(epoch!==this.chatEpoch)return;this.replyDrafts.set(thread.key,input.value);this.replyFeedback.editing(thread.key);const notice=form.querySelector<HTMLElement>(".lpt-reply-status");if(notice?.textContent==="Message sent")notice.textContent="";updateCounter();grow();});requestAnimationFrame(grow);
      const add=el("button","lpt-button lpt-add-draft","Add to draft");add.type="submit";const status=el("p","lpt-reply-status lpt-help");status.setAttribute("aria-live","polite");if(this.replyFeedback.confirmed(thread.key))status.textContent="Message sent";const fallback=el("textarea","lpt-textarea lpt-manual-tag");fallback.readOnly=true;fallback.setAttribute("aria-label","Text tag to copy into the chat input");fallback.value=this.manualDrafts.get(thread.key)??"";fallback.hidden=!fallback.value;const feedback=el("div","lpt-reply-feedback");feedback.append(status,counter);form.append(label,add,feedback,fallback);const emoji=attachEmojiPicker(form,input,status,()=>epoch===this.chatEpoch&&this.doc?.chatId===chatId&&form.isConnected,this.actions.uuid);form.insertBefore(emoji,add);
      form.addEventListener("submit",event=>{event.preventDefault();if(epoch!==this.chatEpoch||this.doc?.chatId!==chatId||!form.isConnected)return;try{const contact=!thread.group?this.doc?.state.contacts.find(c=>normalize(c.name)===thread.key):undefined;const phone=contact?contactInfoFor(this.doc!,contact).phone:undefined;const recipient=phone&&contactMatch(this.doc!,phone)===contact?.name?phone:thread.name;const result=this.actions.draft(chatId,recipient,input.value,thread.group?thread.name:undefined);this.replyFeedback.track(this.doc!,thread.key,input.value,result.tag);if(result.manual){this.manualDrafts.set(thread.key,result.tag);fallback.value=result.tag;fallback.hidden=false;status.textContent="Copy this tag into the chat input, then review and send it yourself.";fallback.select();}else{this.replyDrafts.delete(thread.key);this.replySelections.delete(thread.key);this.manualDrafts.delete(thread.key);input.value="";updateCounter();grow();fallback.value="";fallback.hidden=true;status.textContent="Added to the chat draft. Review it there.";}}catch(error){status.textContent=error instanceof Error?error.message:"Could not add to draft. Your reply is still here.";}});card.append(form);
    }
    parent.append(card);
  }
  private unreadBadge(key: string): HTMLElement { const badge = el("span", "lpt-unread-badge"); badge.dataset.unreadFor = key; badge.hidden = true; return badge; }
  private refreshBadges(): void {
    const counts=phoneCounts(this.doc,this.reads);
    for(const badge of Array.from(this.root.querySelectorAll<HTMLElement>(".lpt-unread-badge"))){
      const key=badge.dataset.unreadFor;
      const count=key==="@calendar"?counts.alarms:key==="@calls"?counts.calls:key==="@email"?counts.emails:key==="*"?counts.texts:counts.threads.get(key??"")??0;
      badge.hidden=!count;badge.textContent=String(count);badge.setAttribute("aria-label",key==="@calendar"?`${count} alarms due`:`${count} unread ${key==="@calls"?"missed calls":key==="@email"?"emails":"texts"}`);
    }
    // Keep a fixed set of nodes, including while closed. Never build app screens here.
    const time=counts.time,messages=counts.texts?`${counts.texts} new message${counts.texts===1?"":"s"}`:"",calls=counts.calls?`${counts.calls} missed call${counts.calls===1?"":"s"}`:"";
    for(const [node,text] of [[this.outerTime,time],[this.outerMessageLabel,messages],[this.outerCallLabel,calls]] as const)if(node.textContent!==text)node.textContent=text;
    this.outerTime.hidden=!time;this.outerMessages.hidden=!messages;this.outerCalls.hidden=!calls;
    this.outer.hidden=!time&&!messages&&!calls;this.launcher.classList.toggle("has-outer-display",!this.outer.hidden);
    const summary=[time,messages,calls].filter(Boolean).join("; ");
    this.launcher.title=summary?`Open phone: ${summary}`:"Open phone";
    if(summary)this.launcher.setAttribute("aria-description",summary);else this.launcher.removeAttribute("aria-description");
  }

  private markVisibleConversation(): void {
    if (!this.doc || !this.openState || this.app !== "Messages" || this.selectedText === null || !this.enabled("messages") || document.visibilityState === "hidden") return;
    const visibleCard = Array.from(this.content.querySelectorAll<HTMLElement>(".lpt-thread")).find(c => c.dataset.conversation === this.selectedText);
    if (!visibleCard || !this.frame.getClientRects().length) return;
    const observed = this.doc.state.messages.filter(m => threadKey(m) === this.selectedText && isUnread(m,this.reads)).map(m => ({ id:m.id, receipt:receipt(m) }));
    if (!observed.length) return;
    const chatId = this.doc.chatId; const epoch = this.chatEpoch; const key = this.selectedText; const pendingKey = JSON.stringify([chatId,key,observed]);
    if (this.pendingReads.has(pendingKey)) return; this.pendingReads.add(pendingKey);
    void this.actions.markRead(chatId,key,observed).then(value => {
      if (epoch === this.chatEpoch && this.doc?.chatId === chatId) this.receiveReads(value);
    }).catch(() => { if (epoch === this.chatEpoch && this.doc?.chatId === chatId) this.setError("Read status could not be saved. Reopen this conversation to try again."); })
      .finally(() => this.pendingReads.delete(pendingKey));
  }
  private activities(app:"Calls"|"Email"|"Bank"):void{
    const section=el("section",`lpt-${app.toLowerCase()} lpt-activity`);this.content.append(section);
    const kind=app==="Calls"?"call":app==="Email"?"email":"bank";
    const add=(type:"call"|"email"|"bank"|"transaction",entry?:Record<string,unknown>)=>this.activityForm(section,type,entry);
    if(app==="Calls"){
      if(!this.enabled("calls")){this.empty("Calls is off. Change it in the sidebar's Phone tab.",section);return;}
      const topBar=el("div","lpt-calls-top");
      const hint=this.content.querySelector<HTMLElement>(".lpt-description");
      if(hint)topBar.append(hint);
      topBar.append(button("+ Add call","lpt-add",()=>add("call")));
      section.append(topBar);
      if(!this.doc!.state.calls.length)this.empty("No calls recorded. This fills only when the story establishes a call.",section);
      const list=[...this.doc!.state.calls].reverse();
      list.forEach((c,idx)=>{
        const card=el("details","lpt-card lpt-call");card.dataset.direction=c.direction;if(idx===0)card.open=true;
        const matchedName=contactMatch(this.doc!,c.name)??this.doc!.state.contacts.find(x=>normalize(x.name)===normalize(c.name))?.name;
        const name=matchedName??c.name;
        const contact=matchedName?this.doc!.state.contacts.find(x=>normalize(x.name)===normalize(matchedName)):undefined;
        const summary=el("summary","lpt-call-summary");
        const avatar=this.portrait(name,contact?.player??false,false);
        const info=el("div","lpt-call-info");
        const meta=el("div","lpt-call-meta");
        const dirText=(c.direction==="in"?"Incoming":c.direction==="out"?"Outgoing":"Missed")+((c.count??1)>1?` x${c.count}`:"");
        const dirBadge=el("span",`lpt-call-direction is-${c.direction}`,dirText);
        meta.append(dirBadge);
        if(c.time)meta.append(el("span","lpt-call-time lpt-muted",c.time));
        info.append(el("h2","lpt-card-title",name),meta);
        if(c.by==="user"&&isRecord(c.at)&&c.at.variant==="manual")info.append(el("small","lpt-marker lpt-call-edited","edited by you"));
        const openMsg=()=>{this.selectedContact=null;this.selectedText=normalize(name);this.navigate("Messages");this.markVisibleConversation();};
        const openCon=()=>{if(contact)this.openContact(contact.name,"Calls");};
        const quick=el("div","lpt-call-quick");
        const makeQuick=(icon:keyof typeof CONTACT_ICONS,label:string,fn:()=>void)=>{const b=el("button","lpt-call-quick-btn");b.type="button";b.setAttribute("aria-label",label);b.title=label;b.append(this.contactIcon(icon));b.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();fn();});return b;};
        if(this.enabled("messages"))quick.append(makeQuick("message",`Message ${name}`,openMsg));
        if(contact)quick.append(makeQuick("profile",`View ${name}`,openCon));
        summary.append(avatar,info,quick);
        const footer=el("div","lpt-call-footer");
        const makeFooter=(icon:keyof typeof CONTACT_ICONS|null,label:string,fn:()=>void)=>{const b=el("button","lpt-call-action");b.type="button";if(icon)b.append(this.contactIcon(icon));b.title=label;b.setAttribute("aria-label",label);b.append(el("span","lpt-call-action-label",icon==="profile"?"Contact":label));b.addEventListener("click",fn);return b;};
        if(this.enabled("messages"))footer.append(makeFooter("message","Message",openMsg));
        if(contact)footer.append(makeFooter("profile","View contact",openCon));
        const editWrap=el("div","lpt-actions lpt-call-edit-actions");
        editWrap.append(button("Edit","lpt-button",()=>add("call",c as unknown as Record<string,unknown>)));
        this.deleteAction(editWrap,{target:"call",name:String(c.id)});
        footer.append(editWrap);
        card.append(summary,footer);
        section.append(card);
      });
    }else if(app==="Email"){
      if(!this.enabled("email")){this.empty("Email is off. Change it in the sidebar's Phone tab.",section);return;}
      const topBar=el("div","lpt-activity-top");const hint=this.content.querySelector<HTMLElement>(".lpt-description");if(hint)topBar.append(hint);topBar.append(button("+ Add email record","lpt-add",()=>add("email")));section.append(topBar);
      if(!this.doc!.state.emails.length)this.empty("No emails recorded. Actual story emails will appear here.",section);
      for(const e of [...this.doc!.state.emails].reverse()){
        const card=el("details","lpt-card lpt-email");card.dataset.email=e.id;
        const sender=contactMatch(this.doc!,e.from,"email")??e.from;
        const summary=el("summary","lpt-email-summary");
        const avatar=el("span",`lpt-email-avatar lpt-portrait-tone-${initialTone(sender)}`,Array.from(sender.trim())[0]?.toLocaleUpperCase()??"?");avatar.setAttribute("aria-hidden","true");
        const meta=el("div","lpt-email-meta");
        if(e.direction==="incoming"&&activityUnread(e,this.reads.seen))meta.append(el("span","lpt-email-unread","Unread"));
        else if(e.direction==="outgoing")meta.append(el("span","lpt-email-pill is-out","Outgoing"));
        if(e.time)meta.append(el("small","lpt-muted lpt-email-time",e.time));
        summary.append(avatar,el("strong","lpt-email-from",sender),el("span","lpt-email-subject",e.subject));
        if(meta.children.length)summary.append(meta);
        const body=el("div","lpt-card-body lpt-email-card-body");
        if(e.to)body.append(el("p","lpt-muted lpt-email-to",`To: ${e.to}`));
        body.append(el("p","lpt-email-body",e.body));
        const emailContact=this.doc!.settings.apps.Contacts?this.doc!.state.contacts.find(c=>normalize(c.name)===normalize(sender)):undefined;
        if(emailContact){const toCon=el("button","lpt-cross-link","View contact");toCon.type="button";toCon.addEventListener("click",()=>this.openContact(emailContact.name,"Email"));body.append(toCon);}
        this.activityControls(body,"email",e as unknown as Record<string,unknown>,add);
        card.append(summary,body);
        card.addEventListener("toggle",()=>{if(card.open){card.querySelector(".lpt-email-unread")?.remove();this.markVisibleActivity();}});
        section.append(card);
      }
    }else{
      const hint=this.content.querySelector<HTMLElement>(".lpt-description");
      if(this.enabled("bank.balance")){
        const topBar=el("div","lpt-activity-top");if(hint)topBar.append(hint);topBar.append(button("+ Add account","lpt-add",()=>add("bank")));section.append(topBar);
        if(!this.doc!.state.bank.length)this.empty("No balances stated. The tracker never calculates a balance.",section);
        for(const b of this.doc!.state.bank){
          const card=el("article","lpt-card lpt-bank-account");
          const stale=this.doc!.state.transactions.some(t=>t.at.index>b.at.index);
          const hero=el("div","lpt-bank-hero");
          const icon=el("span","lpt-bank-avatar");icon.setAttribute("aria-hidden","true");icon.append(appImage("Bank"));
          hero.append(icon,el("h2","lpt-card-title",b.name),el("p","lpt-bank-balance",`${stale?"Last stated":"Balance"}: ${b.balance}`));
          if(b.time)hero.append(el("p","lpt-bank-time lpt-muted",`As of ${b.time}`));
          card.append(hero);
          this.activityControls(card,"bank",b as unknown as Record<string,unknown>,add);
          section.append(card);
        }
      }
      if(this.enabled("bank.transactions")){
        const txHead=el("div","lpt-bank-tx-head");txHead.append(el("h2","lpt-section-title","Recent transactions"),button("+ Add transaction","lpt-add",()=>add("transaction")));section.append(txHead);
        if(!this.doc!.state.transactions.length)this.empty("No transactions stated. Adding one never changes a balance.",section);
        for(const t of [...this.doc!.state.transactions].reverse()){
          const card=el("article","lpt-card lpt-bank-transaction");
          const top=el("div","lpt-tx-hero");
          const badge=el("span","lpt-tx-avatar","$");badge.setAttribute("aria-hidden","true");
          top.append(badge,el("strong","lpt-card-title",t.description),el("p","lpt-transaction-amount",t.amount));
          if(t.time)top.append(el("p","lpt-muted lpt-tx-time",t.time));
          card.append(top);
          this.activityControls(card,"transaction",t as unknown as Record<string,unknown>,add);
          section.append(card);
        }
      }
      if(!this.enabled("bank.balance")&&!this.enabled("bank.transactions"))this.empty("Bank fields are off. Change them in the sidebar's Phone tab.",section);
    }
  }
  private activityControls(parent:HTMLElement,target:"call"|"email"|"bank"|"transaction",entry:Record<string,unknown>,add:(type:typeof target,entry:Record<string,unknown>)=>void):void{const controls=el("div","lpt-actions");controls.append(button("Edit","lpt-button",()=>add(target,entry)));this.deleteAction(controls,{target,name:String(entry.id)});parent.append(controls);if(target==="bank")for(const field of ["balance","time"])this.fieldControls(parent,{target:"bank",name:String(entry.name),field},`Bank ${field}`);if(entry.by==="user"&&isRecord(entry.at)&&entry.at.variant==="manual")parent.append(el("small","lpt-marker","edited by you"));}
  private activityForm(parent:HTMLElement,target:"call"|"email"|"bank"|"transaction",entry?:Record<string,unknown>):void{
    const fields=target==="call"?[["name","Name or number"],["direction","Direction"],["time","Time (optional)"],["count","Repeat count"]]:target==="email"?[["from","Sender"],["to","To (optional)"],["subject","Subject"],["body","Body"],["time","Time (optional)"]]:target==="bank"?[["name","Account"],["balance","Stated balance"],["time","As of (optional)"]]:[["description","Description"],["amount","Stated amount"],["time","Time (optional)"]];
    this.form(parent,fields.map(([key,label])=>({key,label,value:String(entry?.[key]??(key==="direction"?"in":key==="count"?1:"")),...(key==="direction"?{options:[["in","Incoming"],["out","Outgoing"],["missed","Missed"]] as [string,string][]}:{}),number:key==="count",required:!label.includes("optional"),multiline:key==="body",max:key==="body"?1500:key==="description"?240:key==="subject"?200:100})),values=>({edit:{target,...(entry?{name:String(entry.id)}:{}),value:Object.fromEntries(Object.entries(values).filter(([,v])=>v!=="").map(([k,v])=>[k,k==="count"?Number(v):v]))}}));
  }
  private markVisibleActivity():void{
    if(!this.doc||!this.openState||document.visibilityState==="hidden"||!this.frame.getClientRects().length)return;
    const kind=this.app==="Calls"&&this.enabled("calls")?"@calls":this.app==="Email"&&this.enabled("email")?"@email":null;if(!kind)return;
    const entries=kind==="@calls"?this.doc.state.calls.filter(c=>c.direction==="missed"):this.doc.state.emails.filter(e=>e.direction==="incoming"&&Array.from(this.root.querySelectorAll<HTMLDetailsElement>(".lpt-email[open]")).some(d=>d.dataset.email===e.id));
    const observed=entries.filter(e=>activityUnread(e,this.reads.seen)).map(e=>({id:e.id,receipt:activityReceipt(e)}));if(!observed.length)return;const chatId=this.doc.chatId,epoch=this.chatEpoch,key=JSON.stringify([kind,chatId,observed]);if(this.pendingReads.has(key))return;this.pendingReads.add(key);
    void this.actions.markRead(chatId,kind,observed).then(reads=>{if(epoch===this.chatEpoch&&this.doc?.chatId===chatId)this.receiveReads(reads);}).catch(()=>{if(epoch===this.chatEpoch)this.setError("Read status could not be saved. Reopen the app to try again.");}).finally(()=>this.pendingReads.delete(key));
  }
  private clearTextNotice(): void { clearTimeout(this.noticeTimer); this.textNotice.textContent = ""; this.textNotice.hidden = true; this.root.dataset.notice = "false"; }
  private showTextNotice(text: string): void {
    this.clearTextNotice(); renderEmojiText(this.textNotice,text); this.textNotice.hidden = false; this.root.dataset.notice = "true";
    this.noticeTimer = setTimeout(() => { this.clearTextNotice(); this.measure(); }, 5000); requestAnimationFrame(() => this.measure());
  }
}
