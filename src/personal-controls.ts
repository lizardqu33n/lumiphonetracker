import {ACTION_IMAGES} from "./action-images";
import {FIELD_ICONS} from "./field-icons";
import {profileChanges,emptyPersonal,builtInPresets,readPersonal,validWording,SYNTAX_TOKEN,type PersonalReply,type WordingTarget} from "./personal-settings";
import {parseWordingBlocks,serializeWordingBlocks} from "./wording";
import type {PhoneSnapshot as Document} from "./ui-snapshot";
const SVG_NS="http://www.w3.org/2000/svg";
const el=<K extends keyof HTMLElementTagNameMap>(tag:K,cls:string,text?:string)=>{const n=document.createElement(tag);n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const svgIcon=(size:number,paths:string[]):SVGSVGElement=>{
 const s=document.createElementNS(SVG_NS,"svg");
 s.setAttribute("viewBox","0 0 24 24");s.setAttribute("width",String(size));s.setAttribute("height",String(size));
 s.setAttribute("fill","none");s.setAttribute("stroke","currentColor");s.setAttribute("stroke-width","2");
 s.setAttribute("stroke-linecap","round");s.setAttribute("stroke-linejoin","round");s.setAttribute("aria-hidden","true");
 for(const d of paths){const p=document.createElementNS(SVG_NS,"path");p.setAttribute("d",d);s.append(p);}
 return s;
};
const expandIcon=()=>svgIcon(18,["M15 3h6v6","M9 21H3v-6","M21 3l-7 7","M3 21l7-7"]);
const collapseIcon=()=>svgIcon(18,["M4 14h6v6","M20 10h-6V4","M14 10l7-7","M10 14l-7 7"]);
const searchIcon=()=>svgIcon(14,["M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14","M21 21l-4.35-4.35"]);
const replaceIcon=()=>svgIcon(14,["M14 4h6v6","M20 4l-6 6","M10 20H4v-6","M4 20l6-6","M4 7a3 3 0 0 1 3-3h2","M20 17a3 3 0 0 1-3 3h-2"]);
const stripSyntaxToken=(text:string):string=>text.replaceAll(SYNTAX_TOKEN,"").replace(/^\s*\n+/,"");
const withProtectedSyntax=(body:string):string=>{const clean=stripSyntaxToken(body).trim();return clean?`${SYNTAX_TOKEN}\n\n${clean}`:SYNTAX_TOKEN;};
const imgIcon=(src:string,cls:string)=>{const img=el("img",cls);img.src=src;img.alt="";img.draggable=false;img.setAttribute("aria-hidden","true");return img;};
export class PersonalControls {
 readonly defaults=el("div","lpt-personal-defaults");readonly presets=el("div","lpt-personal-presets");readonly wording=el("div","lpt-wording");
 private p=emptyPersonal();private templates={main:"",helper:""};private doc:Document|null=null;private chat:string|null|undefined;private appsKey="";private epoch=0;private pending=false;private loaded=false;private error="";
 private preset="default";private presetName="";private confirm=false;private target:WordingTarget="main";private choice="default";private copy=false;private title="";private text="";private preview="";private count="";private note="";
 private wordingMode:"blocks"|"full"="blocks";private openBlock:string|null=null;
 constructor(private request:(change?:unknown,revision?:number)=>Promise<PersonalReply>){this.render();}
 private computeAppsKey(doc:Document|null):string {return doc?JSON.stringify(doc.settings.apps):"";}
 private syncAppBadges():void {
  for(const card of Array.from(this.wording.querySelectorAll<HTMLElement>(".lpt-wording-block[data-block-title]"))){
   const title=card.dataset.blockTitle??"";
   const appOff=title!=="General"&&!!this.doc&&this.doc.settings.apps[title as keyof Document["settings"]["apps"]]===false;
   card.classList.toggle("is-off",appOff);
   const titleRow=card.querySelector(".lpt-wording-block-title-row");
   if(!titleRow)continue;
   const existing=titleRow.querySelector(".lpt-wording-block-badge");
   if(appOff&&!existing)titleRow.append(el("span","lpt-wording-block-badge","Off"));
   else if(!appOff&&existing)existing.remove();
  }
 }
 receive(doc:Document|null):void {
  this.doc=doc;
  const next=doc?.chatId??null;
  const nextApps=this.computeAppsKey(doc);
  if(this.chat===next){
   if(nextApps!==this.appsKey){this.appsKey=nextApps;this.syncAppBadges();}
   return;
  }
  this.chat=next;this.appsKey=nextApps;this.epoch++;this.confirm=false;this.preview="";this.count="";this.pending=false;this.openBlock=null;this.render();void this.load();
 }
 private async load():Promise<void>{const epoch=this.epoch;try{const result=await this.request();if(epoch!==this.epoch)return;this.p=readPersonal(result.personal);this.templates=result.templates;this.loaded=true;this.choose();this.error="";}catch{if(epoch!==this.epoch)return;this.loaded=false;this.error="Your saved choices could not be loaded. Try reopening this chat.";}this.render();}
 private choose():void {this.choice=this.p.selected[this.target];this.copy=false;const found=this.p.wordings[this.target].find(w=>w.id===this.choice);this.title=found?.name??"";this.text=found?.text??this.templates[this.target];this.preview="";this.count="";this.note="";this.openBlock=null;}
 private async run(change:unknown):Promise<void>{if(this.pending||!this.loaded)return;const epoch=this.epoch;this.pending=true;this.error="";this.render();try{const result=await this.request(change,this.p.revision);if(epoch!==this.epoch)return;this.p=readPersonal(result.personal);this.templates=result.templates;
 if(result.preview){this.preview=result.preview.text;this.count=`${result.preview.characters} characters · Rough token estimate: ${result.preview.tokenEstimate}`;this.note=result.preview.warning;}
 else {this.choose();this.error="Saved choices updated.";if((change as {kind?:string}).kind==="auto_start")this.error="New-chat preference saved.";if((change as {kind?:string}).kind==="preset_update")this.error="Profile updated.";if((change as {kind?:string}).kind==="preset_rename")this.error="Profile renamed.";if((change as {kind?:string}).kind==="preset_delete")this.error="Profile deleted.";if((change as {kind?:string}).kind==="wording_save")this.error="Wording saved.";if((change as {kind?:string}).kind==="preset_apply")this.error="Applied to this chat.";if((change as {kind?:string}).kind==="preset_save"){this.preset=this.p.presets.at(-1)?.id??"default";this.error="Profile saved.";}if((change as {kind?:string}).kind==="wording_save"&&!validWording((change as {text?:unknown}).text))this.error="Invalid wording. Default is in use.";}
 }catch{if(epoch!==this.epoch)return;this.error="Could not save. Check the name, limits and current chat, then try again.";}finally{if(epoch===this.epoch){this.pending=false;this.render();}}}
 private button(parent:HTMLElement,title:string,fn:()=>void,disabled=false,cls=""):HTMLButtonElement {const b=el("button",`lpt-personal-button${cls?` ${cls}`:""}`,title);b.type="button";b.disabled=disabled||this.pending||!this.loaded;b.addEventListener("click",()=>{if(b.isConnected&&!this.pending)fn();});parent.append(b);return b;}
 private iconButton(parent:HTMLElement,label:string,src:string,fn:()=>void,disabled=false,cls=""):HTMLButtonElement {const b=el("button",`lpt-personal-button lpt-personal-icon-btn${cls?` ${cls}`:""}`);b.type="button";b.disabled=disabled||this.pending||!this.loaded;b.setAttribute("aria-label",label);b.title=label;b.append(imgIcon(src,"lpt-personal-btn-icon"));b.addEventListener("click",()=>{if(b.isConnected&&!this.pending)fn();});parent.append(b);return b;}
 private input(parent:HTMLElement,label:string,value:string,change:(v:string)=>void):HTMLInputElement {const wrap=el("label","lpt-personal-label",label),input=el("input","lpt-personal-input");input.value=value;input.maxLength=40;input.setAttribute("aria-label",label);input.disabled=this.pending;input.addEventListener("input",()=>change(input.value));wrap.append(input);parent.append(wrap);return input;}
 private render():void {
 this.presets.replaceChildren();this.wording.replaceChildren();this.defaults.replaceChildren();
 const autoRow=el("label","lpt-side-setting lpt-safety-setting lpt-personal-check");
 const auto=el("input","lpt-side-checkbox lpt-personal-auto-start");auto.type="checkbox";auto.checked=this.p.autoStartNewChats;auto.disabled=this.pending||!this.loaded;auto.setAttribute("aria-label","Always start tracker in new chats");auto.addEventListener("change",()=>void this.run({kind:"auto_start",value:auto.checked}));
 const autoCopy=el("span","lpt-side-label");autoCopy.append(el("span","lpt-side-title","Always start tracker in new chats"));
 const autoHelp=el("p","lpt-help-popover","Off by default (applies to all new chats). Turning off one chat keeps it off while future chats still auto-start.");autoHelp.hidden=true;
 const autoHelpBtn=el("button","lpt-help-btn","?");autoHelpBtn.type="button";autoHelpBtn.setAttribute("aria-label","Help: Always start tracker in new chats");autoHelpBtn.setAttribute("aria-expanded","false");autoHelpBtn.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();const show=autoHelp.hidden;autoHelp.hidden=!show;autoHelpBtn.setAttribute("aria-expanded",String(show));});
 autoRow.append(auto,autoCopy,autoHelpBtn,autoHelp);this.defaults.append(autoRow);

 const row=el("div","lpt-personal-row lpt-personal-select-row"),select=el("select","lpt-personal-select");select.setAttribute("aria-label","Settings profile");for(const p of [...builtInPresets(),...this.p.presets]){const o=el("option","",p.name);o.value=p.id;select.append(o);}select.value=this.preset;if(!select.value){this.preset="default";select.value=this.preset;}select.disabled=this.pending||!this.loaded;select.addEventListener("change",()=>{this.preset=select.value;this.confirm=false;this.render();});row.append(select);this.presets.append(row);
 this.button(row,"Apply",()=>{this.confirm=true;this.render();},!this.doc);
 if(this.confirm){const box=el("div","lpt-preset-confirm");box.append(el("p","lpt-side-help","Apply this settings profile to the current chat? Story data will stay."));const selected=[...builtInPresets(),...this.p.presets].find(p=>p.id===this.preset);if(selected){if(this.doc){const changes=profileChanges(this.doc.settings,selected.settings);box.append(el("p","lpt-side-help",changes.length?changes.slice(0,6).join("; ")+(changes.length>6?`; and ${changes.length-6} other changes.`:"."):"No setting changes."));}const state=(value:boolean|undefined)=>value===undefined?"unchanged":value?"on":"off";box.append(el("p","lpt-side-help",`AI writing for your character: ${state(selected.settings.aiPlayerTexts)}. AI changes to edited fields: ${state(selected.settings.allowAIUserEdits)}.`));}this.button(box,"Apply to this chat",()=>{this.confirm=false;void this.run({kind:"preset_apply",id:this.preset,confirm:true});},!this.doc);this.button(box,"Cancel",()=>{this.confirm=false;this.render();},false,"is-subtle");this.presets.append(box);}
 this.input(this.presets,"Profile name",this.presetName,v=>this.presetName=v);
 const actions=el("div","lpt-personal-row");this.presets.append(actions);
 const builtin=["default","minimal"].includes(this.preset);
 this.button(actions,"Save changes",()=>void this.run({kind:"preset_update",id:this.preset}),!this.doc||builtin);
 this.button(actions,"Save current as...",()=>void this.run({kind:"preset_save",name:this.presetName}),!this.doc||this.p.presets.length>=20);
 this.button(actions,"Rename",()=>void this.run({kind:"preset_rename",id:this.preset,name:this.presetName}),builtin,"is-subtle");
 this.button(actions,"Delete",()=>void this.run({kind:"preset_delete",id:this.preset}),builtin,"is-subtle");
 this.presets.append(el("p","lpt-personal-status",this.error));

 this.target="main";
 const isReadOnly=!this.copy&&this.choice==="default";
 const topRow=el("div","lpt-personal-row lpt-personal-select-row");
 const choice=el("select","lpt-personal-select");choice.setAttribute("aria-label","Prompt wording");for(const w of [{id:"default",name:"Default"},...this.p.wordings[this.target]]){const o=el("option","",w.name);o.value=w.id;choice.append(o);}if(this.copy){const unsaved=el("option","","Unsaved copy");unsaved.value="new";unsaved.disabled=true;choice.append(unsaved);}choice.value=this.choice;choice.disabled=this.pending||!this.loaded;choice.addEventListener("change",()=>void this.run({kind:"wording_select",target:this.target,id:choice.value}));
 topRow.append(choice);
 this.button(topRow,"Copy Default",()=>{this.copy=true;this.choice="new";this.title="";this.text=this.templates[this.target];this.preview="";this.count="";this.render();},this.p.wordings.main.length+this.p.wordings.helper.length>=10);
 this.wording.append(topRow);

 const modeBar=el("div","lpt-wording-mode");modeBar.setAttribute("role","tablist");modeBar.setAttribute("aria-label","Prompt editor view");
 for(const [mode,label] of [["blocks","Blocks"],["full","Full prompt"]] as const){
  const tab=el("button",`lpt-wording-tab${this.wordingMode===mode?" is-active":""}`,label);tab.type="button";tab.setAttribute("role","tab");tab.setAttribute("aria-selected",String(this.wordingMode===mode));
  tab.addEventListener("click",()=>{if(this.wordingMode!==mode){this.wordingMode=mode;this.render();}});
  modeBar.append(tab);
 }
 this.wording.append(modeBar);

 if(!isReadOnly)this.input(this.wording,"Wording name",this.title,v=>this.title=v).disabled=this.pending;

 const note=el("p","lpt-wording-warning",this.note);note.setAttribute("role","status");
 if(this.wordingMode==="blocks"){
  const parsed=parseWordingBlocks(this.text);
  const defaults=parseWordingBlocks(this.templates[this.target]);
  const list=el("div","lpt-wording-blocks");
  if(!parsed.blocks.length){
   list.append(el("p","lpt-side-help","No named sections found. Switch to Full prompt to edit."));
  } else {
   for(const [index,block] of parsed.blocks.entries()){
    const expanded=this.openBlock===block.title;
    const appOff=block.title!=="General"&&!!this.doc&&this.doc.settings.apps[block.title as keyof Document["settings"]["apps"]]===false;
    const card=el("div",`lpt-wording-block${expanded?" is-open":""}${appOff?" is-off":""}`);
    card.dataset.blockTitle=block.title;
    const head=el("div","lpt-wording-block-head");
    const info=el("div","lpt-wording-block-info");
    const titleRow=el("div","lpt-wording-block-title-row");
    titleRow.append(el("span","lpt-wording-block-title",block.title));
    if(appOff)titleRow.append(el("span","lpt-wording-block-badge","Off"));
    const snippet=block.body.replace(/\s+/g," ").trim();
    info.append(titleRow,el("span","lpt-wording-block-preview",snippet||"(Empty)"));
    const moveBlock=(delta:-1|1)=>{
     const targetIdx=index+delta;
     if(isReadOnly||targetIdx<0||targetIdx>=parsed.blocks.length)return;
     const nextBlocks=[...parsed.blocks];
     const [moved]=nextBlocks.splice(index,1);
     nextBlocks.splice(targetIdx,0,moved);
     this.text=serializeWordingBlocks(parsed.preamble,nextBlocks);
     this.preview="";
     this.render();
    };
    const headActions=el("div","lpt-wording-block-actions");
    const upBtn=el("button","lpt-wording-block-move","\u2191");upBtn.type="button";upBtn.disabled=isReadOnly||index===0||this.pending;upBtn.setAttribute("aria-label",`Move ${block.title} up`);upBtn.title=isReadOnly?"Copy Default to reorder":"Move up";upBtn.addEventListener("click",()=>moveBlock(-1));
    const downBtn=el("button","lpt-wording-block-move","\u2193");downBtn.type="button";downBtn.disabled=isReadOnly||index===parsed.blocks.length-1||this.pending;downBtn.setAttribute("aria-label",`Move ${block.title} down`);downBtn.title=isReadOnly?"Copy Default to reorder":"Move down";downBtn.addEventListener("click",()=>moveBlock(1));
    const editBtn=el("button","lpt-wording-block-edit",expanded?"Done":"Edit");editBtn.type="button";editBtn.setAttribute("aria-expanded",String(expanded));editBtn.setAttribute("aria-label",`${expanded?"Close":"Edit"} ${block.title} prompt`);
    editBtn.addEventListener("click",()=>{this.openBlock=expanded?null:block.title;this.render();});
    headActions.append(upBtn,downBtn,editBtn);
    head.append(info,headActions);card.append(head);
    if(expanded){
     const drawer=el("div","lpt-wording-block-drawer");
     if(isReadOnly){const ro=el("div","lpt-wording-ro-bar");ro.append(el("span","lpt-side-help","Default is read-only."));this.button(ro,"Copy & edit",()=>{this.copy=true;this.choice="new";this.title="";this.text=this.templates[this.target];this.preview="";this.count="";this.render();},this.p.wordings.main.length+this.p.wordings.helper.length>=10);drawer.append(ro);}
     const wrap=el("div","lpt-wording-editor-wrap");
     const area=el("textarea","lpt-wording-block-editor");area.value=block.body;area.maxLength=3500;area.readOnly=isReadOnly;area.disabled=this.pending;area.setAttribute("aria-label",`${block.title} wording`);
     const syncBlock=(val:string)=>{
      const clean=stripSyntaxToken(val);
      area.value=clean;
      const nextBlocks=parsed.blocks.map((b,i)=>i===index?{...b,body:clean}:b);
      this.text=serializeWordingBlocks(parsed.preamble,nextBlocks);
      this.preview="";
      info.querySelector(".lpt-wording-block-preview")!.textContent=clean.replace(/\s+/g," ").trim()||"(Empty)";
     };
     area.addEventListener("input",()=>syncBlock(area.value));
     const expandBtn=el("button","lpt-wording-expand");expandBtn.type="button";expandBtn.setAttribute("aria-label",`Expand ${block.title} editor`);expandBtn.title="Expand editor";expandBtn.append(expandIcon());
     expandBtn.addEventListener("click",()=>this.openExpandedEditor(block.title,area.value,3500,isReadOnly,syncBlock));
     wrap.append(area,expandBtn);
     drawer.append(wrap);
     const defaultBlock=defaults.blocks.find(b=>b.title===block.title);
     if(!isReadOnly&&defaultBlock&&block.body.trim()!==defaultBlock.body.trim()){
      const resetSec=el("button","lpt-wording-block-reset","Reset section");resetSec.type="button";
      resetSec.addEventListener("click",()=>{const nextBlocks=parsed.blocks.map((b,i)=>i===index?{...b,body:defaultBlock.body}:b);this.text=serializeWordingBlocks(parsed.preamble,nextBlocks);this.preview="";this.render();});
      drawer.append(resetSec);
     }
     card.append(drawer);
    }
    list.append(card);
   }
  }
  this.wording.append(list,note);
 } else {
  if(isReadOnly){const ro=el("div","lpt-wording-ro-bar");ro.append(el("span","lpt-side-help","Default is read-only."));this.button(ro,"Copy & edit",()=>{this.copy=true;this.choice="new";this.title="";this.text=this.templates[this.target];this.preview="";this.count="";this.render();},this.p.wordings.main.length+this.p.wordings.helper.length>=10);this.wording.append(ro);}
  const fullWrap=el("div","lpt-wording-editor-wrap");
  const editor=el("textarea","lpt-wording-editor");editor.value=stripSyntaxToken(this.text);editor.maxLength=3950;editor.readOnly=isReadOnly;editor.disabled=this.pending;editor.setAttribute("aria-label","Wording text");
  const syncFull=(val:string)=>{
   const clean=stripSyntaxToken(val);
   if(editor.value!==clean)editor.value=clean;
   this.text=withProtectedSyntax(clean);
   this.preview="";
   this.note="";
   note.textContent="";
  };
  editor.addEventListener("input",()=>syncFull(editor.value));
  const expandFull=el("button","lpt-wording-expand");expandFull.type="button";expandFull.setAttribute("aria-label","Expand full prompt editor");expandFull.title="Expand editor";expandFull.append(expandIcon());
  expandFull.addEventListener("click",()=>this.openExpandedEditor("Full prompt",editor.value,3950,isReadOnly,syncFull));
  fullWrap.append(editor,expandFull);
  this.wording.append(fullWrap,note);
 }

 const buttons=el("div","lpt-personal-row lpt-wording-actions");this.wording.append(buttons);
 this.button(buttons,"Save",()=>void this.run({kind:"wording_save",target:this.target,...(!this.copy?{id:this.choice}:{}),name:this.title,text:withProtectedSyntax(this.text)}),isReadOnly);
 this.button(buttons,"Preview",()=>void this.run({kind:"preview",target:this.target,...(this.copy||this.choice!=="default"?{text:withProtectedSyntax(this.text)}:{})}),!this.doc);
 this.iconButton(buttons,"Reset to default",FIELD_ICONS.restore,()=>void this.run({kind:"wording_select",target:this.target,id:"default"}),false,"is-subtle");
 this.iconButton(buttons,"Delete wording",ACTION_IMAGES.remove,()=>void this.run({kind:"wording_delete",target:this.target,id:this.choice}),this.copy||this.choice==="default","is-subtle");
 this.wording.append(el("p","lpt-wording-count",this.count));const pre=el("pre","lpt-wording-preview",this.preview);pre.hidden=!this.preview;this.wording.append(pre,el("p","lpt-personal-status",this.error));
 }
 private openExpandedEditor(title:string,value:string,maxLength:number,readOnly:boolean,onChange:(val:string)=>void):void {
  const host=this.wording.closest(".lpt-sidebar-mount")??this.wording.closest(".lpt-sidebar")??document.body;
  host.querySelector(".lpt-wording-modal-backdrop")?.remove();
  const backdrop=el("div","lpt-wording-modal-backdrop lpt-sidebar");
  const modal=el("div","lpt-wording-modal");modal.setAttribute("role","dialog");modal.setAttribute("aria-modal","true");modal.setAttribute("aria-label",`${title} editor`);

  const head=el("div","lpt-wording-modal-head");
  head.append(el("span","lpt-wording-modal-title",title));
  const close=()=>{backdrop.remove();document.removeEventListener("keydown",onKey);};
  const closeBtn=el("button","lpt-wording-modal-close");closeBtn.type="button";closeBtn.setAttribute("aria-label","Close expanded editor");closeBtn.title="Close";closeBtn.append(collapseIcon());closeBtn.addEventListener("click",close);
  const headBtns=el("div","lpt-wording-modal-head-btns");
  if(readOnly&&this.p.wordings.main.length+this.p.wordings.helper.length<10){
   const copyEdit=el("button","lpt-personal-button","Copy & edit");copyEdit.type="button";
   copyEdit.addEventListener("click",()=>{
    this.copy=true;this.choice="new";this.title="";this.text=this.templates[this.target];this.preview="";this.count="";
    readOnly=false;area.readOnly=false;replaceInput.disabled=false;replaceInput.placeholder="Replace with...";doReplace.disabled=false;doReplaceAll.disabled=false;
    copyEdit.remove();
    this.render();
    area.focus();
   });
   headBtns.append(copyEdit);
  }
  headBtns.append(closeBtn);
  head.append(headBtns);

  const toolbar=el("div","lpt-wording-modal-toolbar");
  const findBtn=el("button","lpt-wording-tool-btn");findBtn.type="button";findBtn.append(searchIcon(),el("span","","Find"));
  const replaceBtn=el("button","lpt-wording-tool-btn");replaceBtn.type="button";replaceBtn.append(replaceIcon(),el("span","","Find & Replace"));
  toolbar.append(findBtn,replaceBtn);

  const findPanel=el("div","lpt-wording-find-panel");findPanel.hidden=true;
  const findRow=el("div","lpt-wording-find-row");
  const findInput=el("input","lpt-wording-find-input");findInput.type="text";findInput.placeholder="Find...";findInput.setAttribute("aria-label","Find text");
  const matchCount=el("span","lpt-wording-find-count","");
  const caseBtn=el("button","lpt-wording-find-mini","Aa");caseBtn.type="button";caseBtn.title="Match case";caseBtn.setAttribute("aria-label","Match case");caseBtn.setAttribute("aria-pressed","false");
  const prevBtn=el("button","lpt-wording-find-mini","\u2191");prevBtn.type="button";prevBtn.title="Previous match";prevBtn.setAttribute("aria-label","Previous match");
  const nextBtn=el("button","lpt-wording-find-mini","\u2193");nextBtn.type="button";nextBtn.title="Next match";nextBtn.setAttribute("aria-label","Next match");
  const closeFind=el("button","lpt-wording-find-mini","\u00d7");closeFind.type="button";closeFind.title="Close find";closeFind.setAttribute("aria-label","Close find");
  findRow.append(findInput,matchCount,caseBtn,prevBtn,nextBtn,closeFind);

  const replaceRow=el("div","lpt-wording-find-row lpt-wording-replace-row");replaceRow.hidden=true;
  const replaceInput=el("input","lpt-wording-find-input");replaceInput.type="text";replaceInput.placeholder=readOnly?"Read-only (Copy Default to replace)":"Replace with...";replaceInput.disabled=readOnly;replaceInput.setAttribute("aria-label","Replace text");
  const doReplace=el("button","lpt-wording-find-action","Replace");doReplace.type="button";doReplace.disabled=readOnly;
  const doReplaceAll=el("button","lpt-wording-find-action","All");doReplaceAll.type="button";doReplaceAll.disabled=readOnly;doReplaceAll.title="Replace all";
  replaceRow.append(replaceInput,doReplace,doReplaceAll);
  findPanel.append(findRow,replaceRow);

  const area=el("textarea","lpt-wording-modal-area");area.value=value;area.maxLength=maxLength;area.readOnly=readOnly;area.disabled=this.pending;area.setAttribute("aria-label",`${title} wording`);

  let caseSensitive=false;
  let matches:Array<{start:number;end:number}>=[];
  let activeIndex=-1;
  let findMode:"off"|"find"|"replace"="off";

  const recomputeMatches=(selectNearest=false)=>{
   const q=findInput.value;
   matches=[];
   if(q){
    const hay=caseSensitive?area.value:area.value.toLowerCase();
    const needle=caseSensitive?q:q.toLowerCase();
    let pos=0;
    while(pos<=hay.length){
     const idx=hay.indexOf(needle,pos);
     if(idx<0)break;
     matches.push({start:idx,end:idx+q.length});
     pos=idx+Math.max(1,q.length);
    }
   }
   if(!matches.length){activeIndex=-1;matchCount.textContent=q?"0":"";return;}
   if(selectNearest){
    const cursor=area.selectionStart;
    const found=matches.findIndex(m=>m.start>=cursor);
    activeIndex=found>=0?found:0;
   } else if(activeIndex<0||activeIndex>=matches.length){
    activeIndex=0;
   }
   matchCount.textContent=`${activeIndex+1}/${matches.length}`;
  };
  const focusMatch=(idx:number)=>{
   if(!matches.length)return;
   activeIndex=(idx+matches.length)%matches.length;
   const m=matches[activeIndex];
   area.focus();
   area.setSelectionRange(m.start,m.end);
   matchCount.textContent=`${activeIndex+1}/${matches.length}`;
  };
  const setFindMode=(mode:"off"|"find"|"replace")=>{
   findMode=mode;
   findPanel.hidden=mode==="off";
   replaceRow.hidden=mode!=="replace";
   findBtn.classList.toggle("is-active",mode==="find");
   replaceBtn.classList.toggle("is-active",mode==="replace");
   if(mode!=="off"){recomputeMatches(true);findInput.focus();findInput.select();}
   else area.focus();
  };

  findBtn.addEventListener("click",()=>setFindMode(findMode==="find"?"off":"find"));
  replaceBtn.addEventListener("click",()=>setFindMode(findMode==="replace"?"off":"replace"));
  closeFind.addEventListener("click",()=>setFindMode("off"));
  caseBtn.addEventListener("click",()=>{caseSensitive=!caseSensitive;caseBtn.classList.toggle("is-active",caseSensitive);caseBtn.setAttribute("aria-pressed",String(caseSensitive));recomputeMatches(true);});
  findInput.addEventListener("input",()=>recomputeMatches(true));
  findInput.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();focusMatch(e.shiftKey?activeIndex-1:activeIndex+1);}});
  prevBtn.addEventListener("click",()=>focusMatch(activeIndex-1));
  nextBtn.addEventListener("click",()=>focusMatch(activeIndex+1));

  const applyEdit=(nextVal:string)=>{
   const clean=stripSyntaxToken(nextVal).slice(0,maxLength);
   area.value=clean;
   onChange(clean);
   recomputeMatches(false);
  };
  doReplace.addEventListener("click",()=>{
   if(readOnly||!matches.length)return;
   if(activeIndex<0)activeIndex=0;
   const m=matches[activeIndex];
   const rep=stripSyntaxToken(replaceInput.value);
   const nextVal=area.value.slice(0,m.start)+rep+area.value.slice(m.end);
   applyEdit(nextVal);
   const nextStart=m.start+rep.length;
   const nextMatch=matches.findIndex(item=>item.start>=nextStart);
   if(matches.length)focusMatch(nextMatch>=0?nextMatch:0);
  });
  doReplaceAll.addEventListener("click",()=>{
   if(readOnly||!matches.length)return;
   const rep=stripSyntaxToken(replaceInput.value);
   let out="";let last=0;
   for(const m of matches){out+=area.value.slice(last,m.start)+rep;last=m.end;}
   out+=area.value.slice(last);
   applyEdit(out);
  });

  area.addEventListener("input",()=>{
   const clean=stripSyntaxToken(area.value);
   if(area.value!==clean)area.value=clean;
   onChange(clean);
   if(findMode!=="off")recomputeMatches(false);
  });

  const onKey=(e:KeyboardEvent)=>{
   if(e.key==="Escape"){e.stopPropagation();if(findMode!=="off")setFindMode("off");else close();}
   else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="f"){e.preventDefault();e.stopPropagation();setFindMode("find");}
   else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="h"){e.preventDefault();e.stopPropagation();setFindMode("replace");}
  };

  modal.append(head,toolbar,findPanel,area);backdrop.append(modal);
  backdrop.addEventListener("click",e=>{if(e.target===backdrop)close();});
  document.addEventListener("keydown",onKey);
  host.append(backdrop);
  if(!readOnly)area.focus();
 }
}
