import {createUiIds,type UiUuidContext} from "./ui-id";
import fontCSS from "./fonts.css" with {type:"text"};
import {showCopyableError} from "./copy-error";
import {safeModelMessage} from "./model-errors";
import {prepareSidebarCSS} from "./custom-css";
import type {PersonalReply} from "./personal-settings";
import {UI_ICONS,type UIIconName} from "./ui-icons";
import type { SpindleFrontendContext } from "lumiverse-spindle-types";
import type { PhoneSnapshot as PhoneDocument } from "./ui-snapshot";
import { EXTENSION_NAME, isRecord, TEXT_TAG, TRACKER_TAG } from "./shared";
import { PhoneView } from "./phone-view";
import { defaultPreferences, readPreferences, type Preferences } from "./preferences";
import css from "./styles.css" with { type: "text" };
import { addReplyDraft, emptyReads, type ReadState } from "./messages";
import { readState } from "./message-reads";
import type { ConnectionsInfo } from "./helper";
import { Sidebar } from "./sidebar";
import sidebarCSS from "./sidebar.css" with {type:"text"};
import { failureCategory, failureLabel } from "./helper-status";
import { HelperFailure, readRefreshResult } from "./helper-status";

export function setup(ctx: SpindleFrontendContext): () => void {
  const nextUiId=createUiIds(ctx as SpindleFrontendContext & UiUuidContext);
  const disposers: (() => void)[] = [];
  let disposed = false;
  let activeChat: string | null = null;
  let epoch = 0;
  let pendingSync = "";
  let syncQueued=false;
  let syncTimer:ReturnType<typeof setTimeout>|undefined;
  let passiveSyncTimer:ReturnType<typeof setTimeout>|undefined;

  let portraitRequest="",portraitChat:string|null=null;
  let current: PhoneDocument | null = null;
  let reads = emptyReads();
  let preferences = defaultPreferences();
  let view: PhoneView | null = null;
  let chatName="";
  let sidebar:Sidebar|null=null;
  let refreshPending=false;
  let widget: ReturnType<SpindleFrontendContext["ui"]["createFloatWidget"]> | null = null;
  let lastSize = "";
  let widgetLoad: Promise<void> | null = null;
  let widgetResize: ResizeObserver | null = null;
  let widgetWasConnected = false;
  let openRequested = false;
  let appearanceEpoch = 0;
  const setupRequests=new Map<string,{chat:string;epoch:number;resolve:(v:Record<string,unknown>)=>void;reject:(e:Error)=>void;timer:ReturnType<typeof setTimeout>}>();
  const setup:import("./setup-view").SetupRequest=(action,data)=>{if(!activeChat||!current||disposed)return Promise.reject(Error("Open a chat first."));if(busy()&&action!=="choices"&&action!=="choices_save")return Promise.reject(Error("Wait for the current reply to finish."));const chat=activeChat,requestId=nextUiId();return new Promise((resolve,reject)=>{const timer=setTimeout(()=>{setupRequests.delete(requestId);reject(Error("Setup took too long. Check the tracker before trying again."));},action==="run"?105000:20000);setupRequests.set(requestId,{chat,epoch,resolve,reject,timer});ctx.sendToBackend({type:`phone_setup_${action}`,chatId:chat,requestId,...data});});};
  const personalRequests=new Map<string,{chatId:string|null;epoch:number;resolve:(r:PersonalReply)=>void;reject:(e:Error)=>void;timer:ReturnType<typeof setTimeout>}>();
  const personal=(change?:unknown,revision?:number):Promise<PersonalReply>=>{const chatId=activeChat,requestId=nextUiId();return new Promise((resolve,reject)=>{const timer=setTimeout(()=>{personalRequests.delete(requestId);reject(Error("Saving took too long."));},15000);personalRequests.set(requestId,{chatId,epoch,resolve,reject,timer});ctx.sendToBackend({type:"phone_personal",requestId,chatId,chatRevision:current?.revision,revision,change});});};
  const updates = new Map<string, { chatId: string; epoch: number; resolve: (doc: PhoneDocument) => void; reject: (error: Error) => void; timer: ReturnType<typeof setTimeout> }>();
  const prefsRequests = new Map<string, { appearanceEpoch: number; resolve: (prefs: Preferences) => void; reject: (error: Error) => void; timer: ReturnType<typeof setTimeout> }>();
  const readRequests = new Map<string, { chatId: string; epoch: number; resolve: (reads: ReadState) => void; reject: (error: Error) => void; timer: ReturnType<typeof setTimeout> }>();
  const streaming=new Map<string,Set<string>>();
  let backendBusy=false;
  const busy=()=>backendBusy||!!(activeChat&&streaming.get(activeChat)?.size);
  const trackerRequests = new Map<string, { chatId:string; epoch:number; resolve:(value:unknown)=>void; reject:(error:Error)=>void; timer:ReturnType<typeof setTimeout> }>();
  let removeSidebarStyle=()=>{};
  const applySidebarStyle=(text:string)=>{const scoped=prepareSidebarCSS(text);const remove=scoped?ctx.dom.addStyle(scoped):()=>{};removeSidebarStyle();removeSidebarStyle=remove;};
  disposers.push(()=>removeSidebarStyle());
  const removeHostStyle = ctx.dom.addStyle(css);
  disposers.push(removeHostStyle,ctx.dom.addStyle(sidebarCSS),ctx.dom.addStyle(fontCSS));

  const sendSync = () => {
    clearTimeout(passiveSyncTimer);passiveSyncTimer=undefined;
    if(disposed)return;
    if(pendingSync){syncQueued=true;return;}
    pendingSync = nextUiId();
    syncTimer=setTimeout(()=>{
      pendingSync="";syncQueued=false;syncTimer=undefined;
      console.warn("Lumi Phone Tracker: tracker refresh timed out.");
    },15000);
    try {ctx.sendToBackend({ type: "phone_sync", requestId: pendingSync, chatId:activeChat });}
    catch {
      clearTimeout(syncTimer);syncTimer=undefined;pendingSync="";syncQueued=false;
      console.warn("Lumi Phone Tracker: tracker refresh could not be requested.");
    }
  };
  const finishSync = () => {
    clearTimeout(syncTimer);syncTimer=undefined;pendingSync="";
    const queued=syncQueued;syncQueued=false;
    if(queued)queueMicrotask(sendSync);
  };
  // Coalesce completed-tag, mutation and backend notices; explicit actions stay immediate.
  const scheduleSync = () => {
    if(disposed||current?.trackingEnabled===false)return;
    clearTimeout(passiveSyncTimer);
    const origin=epoch,chat=activeChat;
    passiveSyncTimer=setTimeout(()=>{
      passiveSyncTimer=undefined;
      if(!disposed&&origin===epoch&&chat===activeChat)sendSync();
    },75);
  };
  // These attach before any asynchronous UI initialization or DOM work.
  for (const tagName of [TRACKER_TAG, TEXT_TAG,"phone-email"]) disposers.push(ctx.messages.registerTagInterceptor({ tagName, removeFromMessage: true }, payload => {
    if (disposed || payload.isStreaming !== false || !payload.chatId || !payload.messageId || payload.chatId !== activeChat || current?.trackingEnabled===false) return;
    if (payload.isUser === false || ([TEXT_TAG,"phone-email"].includes(tagName) && payload.isUser === true)) scheduleSync();
  }));

  const portraitOptRequests = new Map<string, { chat: string; resolve: (v: Array<{ id: string; label: string; kind: "character" | "gallery" | "persona" }>) => void; reject: (e: Error) => void; timer: ReturnType<typeof setTimeout> }>();
  const portraitPickRequests = new Map<string, { chat: string; resolve: (v: string) => void; reject: (e: Error) => void; timer: ReturnType<typeof setTimeout> }>();
  const requestPortraitOptions = (): Promise<Array<{ id: string; label: string; kind: "character" | "gallery" | "persona" }>> => {
    if (disposed || !activeChat || !current || current.trackingEnabled === false) return Promise.resolve([]);
    const requestId = nextUiId(), chat = activeChat;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { portraitOptRequests.delete(requestId); resolve([]); }, 10000);
      portraitOptRequests.set(requestId, { chat, resolve, reject, timer });
      ctx.sendToBackend({ type: "phone_portrait_options", requestId, chatId: chat });
    });
  };
  const pickLumiversePortrait = (imageId: string): Promise<string> => {
    if (disposed || !activeChat || !current || current.trackingEnabled === false) return Promise.reject(new Error("No active chat."));
    const requestId = nextUiId(), chat = activeChat;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { portraitPickRequests.delete(requestId); reject(new Error("Image load timed out.")); }, 15000);
      portraitPickRequests.set(requestId, { chat, resolve, reject, timer });
      ctx.sendToBackend({ type: "phone_portrait_pick", requestId, chatId: chat, imageId });
    });
  };
  const requestPortraits=()=>{
    if(disposed||!activeChat||!current||current.trackingEnabled===false||portraitChat===activeChat)return;
    portraitChat=activeChat;portraitRequest=nextUiId();ctx.sendToBackend({type:"phone_portraits",requestId:portraitRequest,chatId:activeChat});
  };
  const prefsChange = (change?: { css?: string; sidebarCss?:string; dismiss?: import("./preferences").App|"Home"|"Draft hint" }): Promise<Preferences> => {
    const requestId = nextUiId();
    if (change?.css !== undefined||change?.sidebarCss!==undefined) { appearanceEpoch++; preferences = { ...preferences, ...(change.css!==undefined?{css:change.css}:{}),...(change.sidebarCss!==undefined?{sidebarCss:change.sidebarCss}:{}) }; }
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { prefsRequests.delete(requestId); reject(new Error("Appearance could not be saved. Try again.")); }, 15000);
      prefsRequests.set(requestId, { appearanceEpoch, resolve, reject, timer });
      ctx.sendToBackend({ type: change ? "phone_preferences_update" : "phone_preferences", requestId, ...(change ? { change } : {}) });
    });
  };
  const update = (change: Parameters<PhoneViewActionsUpdate>[0], revision: number): Promise<PhoneDocument> => {
    if (!activeChat || !current) return Promise.reject(new Error("Open a chat first."));
    const requestId = nextUiId(); const chatId = activeChat; const originEpoch = epoch;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { updates.delete(requestId); reject(new Error("Saving took too long. Reopen this chat and check before trying again.")); }, 15000);
      updates.set(requestId, { chatId, epoch: originEpoch, resolve, reject, timer });
      ctx.sendToBackend({ type: "phone_update", requestId, chatId, revision, ...change });
    });
  };
  const markRead: import("./phone-view").ViewActions["markRead"] = (chatId, key, observed) => {
    if (disposed || chatId !== activeChat) return Promise.reject(new Error("The chat changed."));
    const requestId = nextUiId();
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { readRequests.delete(requestId); reject(new Error("Read status could not be saved.")); }, 15000);
      readRequests.set(requestId, { chatId, epoch, resolve, reject, timer });
      ctx.sendToBackend({ type: "phone_mark_read", requestId, chatId, key, observed });
    });
  };
  const requestTracker = (type:"phone_connections"|"phone_refresh"):Promise<unknown> => {
    if(!activeChat||disposed)return Promise.reject(new Error("Open a chat first."));
    if(type==="phone_refresh" && busy())return Promise.reject(new HelperFailure("validation rejected"));
    const chatId=activeChat,requestId=nextUiId();
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{trackerRequests.delete(requestId);reject(new HelperFailure("timeout"));},15000);
      trackerRequests.set(requestId,{chatId,epoch,resolve,reject,timer});ctx.sendToBackend({type,chatId,requestId});
    });
  };
  const reset = () => {
    // Clear the local preference before mounting/reopening, without waiting for storage.
    sidebar?.reset();
    removeSidebarStyle();removeSidebarStyle=()=>{};
    const saving = prefsChange({ css: "",sidebarCss:"" });
    const originalView = view;
    openRequested = true; lastSize = ""; view?.resetCSS(); view?.open();
    toolbarResult(recoveryStatus,"Resetting...");
    void ensureWidget().then(() => { if (view !== originalView) view?.resetCSS(); view?.open(); });
    void saving.then(() => { toolbarResult(recoveryStatus,"Appearance reset."); })
      .catch(() => { toolbarResult(recoveryStatus,"Reset for now. Could not save; try again."); });
  };
  const tab = ctx.ui.registerDrawerTab({ id: "phone", title: EXTENSION_NAME, shortName: "Phone", headerTitle: EXTENSION_NAME,
    description: "Story phone and tracker settings", keywords: ["phone", "tracker", "reset"] });
  tab.root.classList.add("lpt-sidebar-mount");
  const panel = document.createElement("section"); panel.className = "lpt-sidebar";
  const help = document.createElement("p"); help.className = "lpt-recovery-status"; help.textContent = "";
  const open = document.createElement("button"); open.className = "lpt-recovery-button"; open.type = "button"; open.textContent = "Open phone";
  open.addEventListener("click", () => { openRequested = true; void ensureWidget().then(() => { view?.open(); toolbarResult(openStatus,view?"Phone opened.":"Allow floating panels in Extensions, then try again."); }); });
  const resetButton = document.createElement("button"); resetButton.className = "lpt-recovery-button"; resetButton.type = "button"; resetButton.textContent = "Reset appearance"; resetButton.addEventListener("click", reset);
  const recoveryActions=document.createElement("div");recoveryActions.className="lpt-recovery-actions";
  const openStatus=document.createElement("p");openStatus.className="lpt-recovery-status";openStatus.setAttribute("aria-live","polite");
  const recoveryStatus=document.createElement("p");recoveryStatus.className="lpt-recovery-status";recoveryStatus.setAttribute("aria-live","polite");
  const refreshStatus=document.createElement("p");refreshStatus.className="lpt-recovery-status lpt-refresh-result";refreshStatus.setAttribute("aria-live","polite");
  const refreshButton=document.createElement("button");refreshButton.type="button";refreshButton.className="lpt-recovery-button lpt-update-now";refreshButton.textContent="Refresh tracker";
  let toolbarTimer:ReturnType<typeof setTimeout>|undefined;
  const statuses=[openStatus,refreshStatus,recoveryStatus];
  const toolbarResult=(status:HTMLElement,text:string)=>{clearTimeout(toolbarTimer);statuses.forEach(n=>{n.textContent="";});status.textContent=text;if(text)toolbarTimer=setTimeout(()=>{status.textContent="";},5000);};
  let modelError="";
  const showModelError=(message:string)=>{
    const hadError=!!modelError;
    modelError=message;
    view?.setModelError(message);
    if(!message){if(hadError)refreshStatus.textContent="";return;}
    clearTimeout(toolbarTimer);
    statuses.forEach(n=>{n.textContent="";});
    showCopyableError(refreshStatus,message);
  };
  const decorate=(button:HTMLButtonElement,name:UIIconName,label:string,short:string)=>{button.classList.add("lpt-toolbar-button");button.setAttribute("aria-label",label);button.replaceChildren();const image=document.createElement("img");image.className="lpt-toolbar-icon";image.src=UI_ICONS[name];image.alt="";image.setAttribute("aria-hidden","true");image.draggable=false;const caption=document.createElement("span");caption.className="lpt-toolbar-label";caption.textContent=short;const tooltip=document.createElement("span");tooltip.className="lpt-toolbar-tooltip";tooltip.id=`lpt-tip-${nextUiId()}`;tooltip.setAttribute("role","tooltip");tooltip.textContent=label;button.setAttribute("aria-describedby",tooltip.id);button.append(image,caption,tooltip);return tooltip;};
  decorate(open,"open-phone","Open phone","Open");const refreshTooltip=decorate(refreshButton,"refresh","Refresh tracker","Refresh");decorate(resetButton,"reset","Reset appearance","Reset");
  const updateBusy=()=>{refreshButton.disabled=!activeChat||!current||current.trackingEnabled===false||busy()||refreshPending;refreshTooltip.textContent="Refresh tracker. Re-reads saved messages without a model request.";};
  refreshButton.addEventListener("click",()=>{
    const origin=epoch;
    portraitChat=null;
    refreshPending=true;
    refreshStatus.textContent="";
    showModelError("");
    updateBusy();
    void requestTracker("phone_refresh").then(value=>{
      if(origin!==epoch)return;
      const result=readRefreshResult(value);
      if(result.ok)toolbarResult(refreshStatus,"Refreshed");
      else showModelError(result.message??failureLabel(result.category??"invalid output"));
      sendSync();
    }).catch(error=>{
      if(origin===epoch){const category=failureCategory(error,"validation rejected");showModelError(category==="timeout"?"The request timed out. Try again.":failureLabel(category));}
    }).finally(()=>{if(origin===epoch){refreshPending=false;updateBusy();}});
  });
  const toolbarHelpBox=document.createElement("p");toolbarHelpBox.className="lpt-help-popover lpt-toolbar-help-box";toolbarHelpBox.textContent="Phone: Open phone · Refresh: Re-read saved messages (no AI call) · Palette: Reset custom CSS";toolbarHelpBox.hidden=true;
  const toolbarHelpBtn=document.createElement("button");toolbarHelpBtn.type="button";toolbarHelpBtn.className="lpt-help-btn lpt-toolbar-help";toolbarHelpBtn.textContent="?";toolbarHelpBtn.setAttribute("aria-label","Help: Top toolbar icons");toolbarHelpBtn.setAttribute("aria-expanded","false");toolbarHelpBtn.title="What do these icons do?";
  toolbarHelpBtn.addEventListener("click",()=>{const show=toolbarHelpBox.hidden;toolbarHelpBox.hidden=!show;toolbarHelpBtn.setAttribute("aria-expanded",String(show));});
  recoveryActions.setAttribute("role","toolbar");recoveryActions.setAttribute("aria-label","Phone actions");recoveryActions.append(open,refreshButton,resetButton,toolbarHelpBtn);
  const results=document.createElement("div");results.className="lpt-toolbar-results";results.append(toolbarHelpBox,...statuses);
  const scroll=document.createElement("div");scroll.className="lpt-sidebar-scroll lpt-sidebar-style-boundary";scroll.append(help);panel.append(recoveryActions,results,scroll);tab.root.append(panel);
  sidebar=new Sidebar(scroll,{setup,personal,update:async(settings,revision)=>await update({settings},revision),toggleTracking:async(trackingEnabled,revision)=>await update({trackingEnabled},revision),connections:async()=>await requestTracker("phone_connections") as ConnectionsInfo,css:change=>prefsChange(change),applyCSS:change=>{if(change.sidebarCss!==undefined)applySidebarStyle(change.sidebarCss);if(change.css!==undefined)view?.applyCSS(change.css);appearanceEpoch++;preferences={...preferences,...change};}},preferences);
  updateBusy();disposers.push(()=>{clearTimeout(toolbarTimer);for(const r of personalRequests.values()){clearTimeout(r.timer);r.reject(Error("Closed"));}personalRequests.clear();sidebar?.destroy();},()=>tab.destroy());
  disposers.push(tab.onActivate(() => { void ensureWidget(); }));

  async function ensureWidget(): Promise<void> {
    if (disposed) return;
    if (widgetLoad) return widgetLoad;
    const task = mountWidget(); widgetLoad = task;
    try { await task; } finally { if (widgetLoad === task) widgetLoad = null; }
  }
  async function mountWidget(): Promise<void> {
    try {
      const granted = await ctx.permissions.getGranted();
      if (disposed) return;
      if (!granted.includes("ui_panels")) {
        widgetResize?.disconnect(); widgetResize = null; view?.destroy(); view = null; widget?.destroy(); widget = null;
        help.textContent = "Allow floating panels in Extensions to open the phone. Reset appearance is still available here.";
        return;
      }
      if (widget && widgetWasConnected && !widget.root.isConnected) { widgetResize?.disconnect(); view?.destroy(); view = null; widget.destroy(); widget = null; }
      if (widget && view) { lastSize = ""; view.fit(); return; }
      widget?.destroy(); widget = null;
      lastSize = "";
      widget = ctx.ui.createFloatWidget({ width: 48, height: 48, initialPosition: { x: 24, y: 110 }, chromeless: true, tooltip: "Lumi Phone Tracker", snapToEdge: true });
      const transport = document.createElement("div"); transport.className = "lpt-transport";
      const placementId = nextUiId(); transport.dataset.lptPlacement = placementId;
      const placementStyle = document.createElement("style");
      const viewport = document.createElement("div"); viewport.className = "lpt-viewport";
      const island = document.createElement("div"); island.className = "lpt-island";
      // Native browser isolation inside a documented Lumiverse widget root.
      // Custom selectors never reach the sidebar recovery controls or other host UI.
      const shadow = island.attachShadow({ mode: "open" });
      const base = document.createElement("style"); base.textContent = css;
      const custom = document.createElement("style"); shadow.append(base, custom);
      viewport.append(island); transport.append(viewport); widget.root.append(placementStyle, transport);
      view = new PhoneView(shadow, custom, { update, uuid:nextUiId, portraits:requestPortraits,portraitOptions:requestPortraitOptions,pickPortrait:pickLumiversePortrait, personal, preferences: prefsChange, markRead,
        draft: (chatId, to, text,group) => {
          if (disposed || activeChat !== chatId || current?.chatId !== chatId || current.trackingEnabled===false || (!current.settings.apps.Messages||!current.settings.enabled.messages)) throw new Error("The chat changed. Reopen the original conversation.");
          return addReplyDraft(ctx, chatId, current.currentPlayer ?? "", to, text,group);
        }, size: (width, height) => {
        if (!widget || disposed) return;
        const vw = window.visualViewport?.width ?? window.innerWidth; const vh = window.visualViewport?.height ?? window.innerHeight;
        const w = Math.round(Math.max(48, Math.min(width, vw - 24)));
        const h = Math.round(Math.max(48, Math.min(height, vh - 24)));
        const size = `${w}/${h}`;
        if (lastSize !== size) {
          lastSize = size;
          // Give our own surface definite dimensions: widget.root may be auto-height.
          // Only finite measured numbers enter this scoped rule; there are no inline styles.
          placementStyle.textContent = `[data-lpt-placement="${placementId}"] { width: ${w}px; height: ${h}px; }`;
          widget.setSize(w, h);
          const pos = widget.getPosition(); widget.moveTo(Math.max(12, Math.min(pos.x, vw - w - 12)), Math.max(12, Math.min(pos.y, vh - h - 12)));
        }
      } });
      view.receivePreferences(preferences); view.receive(current, reads);view.setModelError(modelError);
      try { view.applyCSS(preferences.css); } catch { help.textContent = "Saved custom CSS could not be applied. The default appearance is in use; Reset clears it."; }
      widgetWasConnected = widget.root.isConnected;
      widgetResize?.disconnect(); widgetResize = new ResizeObserver(() => {
        if (widget?.root.isConnected) widgetWasConnected = true;
        view?.fit();
      }); widgetResize.observe(widget.root);
      if (openRequested) view.open();
      requestAnimationFrame(() => { if (!disposed) view?.fit(); });
    } catch {
      widgetResize?.disconnect(); widgetResize = null; view?.destroy(); view = null; widget?.destroy(); widget = null;
      help.textContent = "The phone could not open. Check extension permissions and try again.";
    }
  }

  disposers.push(ctx.onBackendMessage(payload => {
    if(disposed)return;
    if(isRecord(payload)&&payload.type==="phone_portraits_result") {if(payload.requestId===portraitRequest&&payload.chatId===activeChat)void view?.receivePortraitSources(payload.sources);return;}
    if(isRecord(payload)&&payload.type==="phone_portrait_options_result"&&typeof payload.requestId==="string"){const r=portraitOptRequests.get(payload.requestId);if(r){clearTimeout(r.timer);portraitOptRequests.delete(payload.requestId);r.resolve(payload.chatId===r.chat&&Array.isArray(payload.options)?payload.options:[]);}return;}
    if(isRecord(payload)&&(payload.type==="phone_portrait_pick_result"||payload.type==="phone_portrait_pick_error")&&typeof payload.requestId==="string"){const r=portraitPickRequests.get(payload.requestId);if(r){clearTimeout(r.timer);portraitPickRequests.delete(payload.requestId);if(payload.type==="phone_portrait_pick_result"&&payload.chatId===r.chat&&typeof payload.data==="string")r.resolve(payload.data);else r.reject(new Error(typeof payload.message==="string"?payload.message:"Could not load image."));}return;}

    if (disposed || !isRecord(payload)) return;
    if(payload.type==="phone_model_failure"){if(activeChat&&payload.chatId===activeChat)showModelError(typeof payload.message==="string"?safeModelMessage(payload.message):"");return;}
    if(payload.type==="phone_tracker_changed"||payload.type==="phone_helper_changed") { if(activeChat && payload.chatId===activeChat && current?.trackingEnabled!==false)scheduleSync();return; }
    if(typeof payload.requestId!=="string")return;
    const sr=setupRequests.get(payload.requestId);if(sr&&["phone_setup_result","phone_setup_error"].includes(String(payload.type))){clearTimeout(sr.timer);setupRequests.delete(payload.requestId);if(sr.epoch!==epoch||sr.chat!==activeChat||payload.chatId!==activeChat){sr.reject(Error("The chat changed. Reopen setup in the original chat."));return;}if(payload.type==="phone_setup_error"){sr.reject(Error(typeof payload.message==="string"?payload.message:"Setup failed. Nothing was saved."));return;}if(!isRecord(payload.result)){sr.reject(Error("Invalid setup response."));return;}if(isRecord(payload.result.snapshot)&&payload.result.snapshot.chatId===activeChat){current=payload.result.snapshot as unknown as PhoneDocument;sidebar?.receive(current,chatName);view?.receive(current,reads);}sr.resolve(payload.result);return;}
    const pr=personalRequests.get(payload.requestId);
    if(pr&&["phone_personal_result","phone_personal_error"].includes(String(payload.type))){clearTimeout(pr.timer);personalRequests.delete(payload.requestId);if(pr.epoch!==epoch||pr.chatId!==activeChat){pr.reject(Error("The chat changed."));return;}if(payload.type==="phone_personal_error"){pr.reject(Error("Could not save your choices."));return;}const result=payload as unknown as PersonalReply;if(result.snapshot&&result.snapshot.chatId===activeChat){current=result.snapshot;sidebar?.receive(current,chatName);view?.receive(current,reads);updateBusy();}pr.resolve(result);return;}
    const trackerRequest=trackerRequests.get(payload.requestId);
    if(trackerRequest) {
      if(!["phone_connections_result","phone_refresh_result","phone_helper_error"].includes(String(payload.type)))return;
      clearTimeout(trackerRequest.timer);trackerRequests.delete(payload.requestId);
      if(trackerRequest.epoch!==epoch||trackerRequest.chatId!==activeChat||payload.chatId!==activeChat){trackerRequest.reject(new Error("The chat changed."));return;}
      if(payload.type==="phone_helper_error"){trackerRequest.reject(new HelperFailure(readRefreshResult({ok:false,category:payload.category}).category!));return;}
      trackerRequest.resolve(payload.type==="phone_refresh_result"?payload.result:payload.info);return;
    }
    const readRequest = readRequests.get(payload.requestId);
    if (readRequest) {
      if (!["phone_reads_result", "phone_reads_error"].includes(String(payload.type))) return;
      clearTimeout(readRequest.timer); readRequests.delete(payload.requestId);
      if (readRequest.chatId !== activeChat || readRequest.epoch !== epoch || payload.chatId !== activeChat) { readRequest.reject(new Error("The chat changed.")); return; }
      try {
        if (payload.type === "phone_reads_error") throw new Error("Read status could not be saved.");
        const value = readState(payload.reads); if (value.revision >= reads.revision) reads = value;
        readRequest.resolve(reads);
      } catch { readRequest.reject(new Error("Read status could not be saved.")); }
      return;
    }
    const preferenceRequest = prefsRequests.get(payload.requestId);
    if (preferenceRequest) {
      if (!["phone_preferences_result", "phone_preferences_error"].includes(String(payload.type))) return;
      clearTimeout(preferenceRequest.timer); prefsRequests.delete(payload.requestId);
      if (payload.type === "phone_preferences_error") preferenceRequest.reject(new Error(String(payload.message)));
      else {
        try { const prefs = readPreferences(payload.preferences); if (preferenceRequest.appearanceEpoch === appearanceEpoch && prefs.revision >= preferences.revision) { preferences = prefs;sidebar?.preferences(prefs); view?.receivePreferences(prefs);try{applySidebarStyle(prefs.sidebarCss??"");}catch{help.textContent="Saved sidebar styles could not be applied. Reset appearance restores the defaults.";} }
          preferenceRequest.resolve(prefs);
        } catch { preferenceRequest.reject(new Error("Appearance could not be loaded.")); }
      }
      return;
    }
    const edit = updates.get(payload.requestId);
    if (edit) {
      if (!["phone_snapshot", "phone_error"].includes(String(payload.type))) return;
      clearTimeout(edit.timer); updates.delete(payload.requestId);
      if (edit.epoch !== epoch || edit.chatId !== activeChat) { edit.reject(new Error("The chat changed. Check the original chat before editing again.")); return; }
      if (payload.type === "phone_error") { const message = String(payload.message); const conflict = payload.conflict === true || /^The (tracker|story) changed\./.test(message); if (conflict && isRecord(payload.snapshot) && payload.snapshot.chatId === activeChat) { current = payload.snapshot as unknown as PhoneDocument; sidebar?.receive(current, chatName); view?.receive(current, reads); } else if (conflict) sendSync(); edit.reject(Object.assign(new Error(message), conflict ? { conflict: true } : {})); return; }
      if (payload.chatId !== activeChat || !isRecord(payload.snapshot) || payload.snapshot.chatId !== activeChat) { edit.reject(new Error("The chat changed.")); return; }
      current = payload.snapshot as unknown as PhoneDocument;chatName=typeof payload.chatName==="string"?payload.chatName:chatName;sidebar?.receive(current,chatName);
      try { const value = readState(payload.reads); if (value.revision >= reads.revision) reads = value; } catch { /* Keep known read state. */ }
      view?.receive(current,reads);view?.receiveReads(reads); backendBusy=payload.helperBusy===true;updateBusy(); edit.resolve(current); return;
    }
    if (payload.requestId !== pendingSync) return;
    if (payload.type === "phone_error" || payload.type === "phone_snapshot") finishSync();
    if (payload.type === "phone_error") { view?.setError(String(payload.message)); return; }
    if (payload.type !== "phone_snapshot") return;
    if (activeChat && payload.chatId !== activeChat) return;
    activeChat = typeof payload.chatId === "string" ? payload.chatId : null;
    current = isRecord(payload.snapshot) && payload.snapshot.chatId === activeChat ? payload.snapshot as unknown as PhoneDocument : null;
    try { const value = readState(payload.reads); if (value.revision >= reads.revision) reads = value; } catch { /* Keep known read state. */ }
    chatName=typeof payload.chatName==="string"?payload.chatName:"";sidebar?.receive(current,chatName);
    view?.receive(current, reads);
    backendBusy=payload.helperBusy===true;updateBusy();
  }));
  const switchChat = (chatId: string | null) => {
    clearTimeout(passiveSyncTimer);passiveSyncTimer=undefined;
    modelError="";clearTimeout(toolbarTimer);statuses.forEach(n=>{n.textContent="";});portraitChat=null;portraitRequest="";epoch++; refreshPending=false;refreshStatus.textContent="";openStatus.textContent="";backendBusy=false;clearTimeout(syncTimer);syncTimer=undefined;syncQueued=false;pendingSync = ""; activeChat = chatId; current = null; reads = emptyReads(); view?.receive(null, reads);chatName="";sidebar?.receive(null,"");updateBusy();
    for (const [id, p] of readRequests) { clearTimeout(p.timer); p.reject(new Error("The chat changed.")); readRequests.delete(id); }
    for (const [id, p] of updates) { clearTimeout(p.timer); p.reject(new Error("The chat changed. Your original chat keeps its saved changes.")); updates.delete(id); }
    for(const [id,p]of trackerRequests){clearTimeout(p.timer);p.reject(new Error("The chat changed."));trackerRequests.delete(id);}
    for(const [id,p]of setupRequests){clearTimeout(p.timer);p.reject(new Error("The chat changed. Reopen setup in the original chat."));setupRequests.delete(id);}
    for(const [id,p]of personalRequests){clearTimeout(p.timer);p.reject(new Error("The chat changed."));personalRequests.delete(id);}
    if (chatId) sendSync();
  };
  disposers.push(ctx.events.on("CHAT_SWITCHED", (payload: unknown) => { if (isRecord(payload)) switchChat(typeof payload.chatId === "string" ? payload.chatId : null); }));
  for (const event of ["MESSAGE_SENT", "MESSAGE_EDITED", "MESSAGE_DELETED", "MESSAGE_SWIPED", "SWIPE_EDITED", "CHAT_CHANGED"]) disposers.push(ctx.events.on(event, (payload: unknown) => {
    if (isRecord(payload) && activeChat && payload.chatId === activeChat) scheduleSync();
  }));
  for(const name of ["GENERATION_STARTED","GENERATION_ENDED","GENERATION_STOPPED"])disposers.push(ctx.events.on(name,(payload:unknown)=>{
    if(!isRecord(payload)||typeof payload.chatId!=="string"||typeof payload.generationId!=="string")return;
    const ids=streaming.get(payload.chatId)??new Set<string>();
    if(name==="GENERATION_STARTED")ids.add(payload.generationId);else ids.delete(payload.generationId);
    if(ids.size)streaming.set(payload.chatId,ids);else streaming.delete(payload.chatId);
    if(payload.chatId===activeChat)updateBusy(); // Saved-message events drive tracker reads, including after failed/stopped generations.
  }));
  const fit = () => view?.fit(); window.addEventListener("resize", fit); window.visualViewport?.addEventListener("resize", fit);
  disposers.push(() => { window.removeEventListener("resize", fit); window.visualViewport?.removeEventListener("resize", fit); });
  const detected = typeof ctx.getActiveChat === "function" ? ctx.getActiveChat().chatId : ctx.composer?.getState().chatId;
  if (detected) activeChat = detected;
  sendSync();
  const initialAppearanceEpoch = appearanceEpoch;
  void prefsChange().then(p => { if (disposed || initialAppearanceEpoch !== appearanceEpoch || p.revision < preferences.revision) return; preferences = p;sidebar?.preferences(p); view?.receivePreferences(p); try { view?.applyCSS(p.css);applySidebarStyle(p.sidebarCss??""); } catch { help.textContent = "Saved custom CSS could not be applied. Reset appearance to clear it."; } }).catch(() => { help.textContent = "Appearance could not be loaded. Default styles are in use."; });
  void ensureWidget();
  return () => {
    disposed = true; epoch++;clearTimeout(passiveSyncTimer);passiveSyncTimer=undefined;clearTimeout(syncTimer);syncTimer=undefined;pendingSync="";syncQueued=false;streaming.clear();for(const r of setupRequests.values()){clearTimeout(r.timer);r.reject(Error("Phone closed."));}setupRequests.clear(); widgetResize?.disconnect(); view?.destroy(); widget?.destroy();
    for (const p of updates.values()) { clearTimeout(p.timer); p.reject(new Error("The phone closed before saving completed. Check the chat before trying again.")); }
    for (const p of prefsRequests.values()) { clearTimeout(p.timer); p.reject(new Error("The phone closed.")); }
    for (const p of readRequests.values()) { clearTimeout(p.timer); p.reject(new Error("The phone closed.")); }
    for(const p of trackerRequests.values()){clearTimeout(p.timer);p.reject(new Error("The phone closed."));}
    updates.clear(); prefsRequests.clear(); readRequests.clear(); trackerRequests.clear(); disposers.forEach(fn => fn());
  };
}
type PhoneViewActionsUpdate = import("./phone-view").ViewActions["update"];
