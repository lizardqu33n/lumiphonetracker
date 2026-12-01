import {profileChanges,emptyPersonal,builtInPresets,readPersonal,validWording,SYNTAX_TOKEN,type PersonalReply,type WordingTarget} from "./personal-settings";
import {parseWordingBlocks,serializeWordingBlocks} from "./wording";
import type {PhoneSnapshot as Document} from "./ui-snapshot";
const el=<K extends keyof HTMLElementTagNameMap>(tag:K,cls:string,text?:string)=>{const n=document.createElement(tag);n.className=cls;if(text!==undefined)n.textContent=text;return n;};
export class PersonalControls {
 readonly defaults=el("div","lpt-personal-defaults");readonly presets=el("div","lpt-personal-presets");readonly wording=el("div","lpt-wording");
 private p=emptyPersonal();private templates={main:"",helper:""};private doc:Document|null=null;private chat:string|null|undefined;private epoch=0;private pending=false;private loaded=false;private error="";
 private preset="default";private presetName="";private confirm=false;private target:WordingTarget="main";private choice="default";private copy=false;private title="";private text="";private preview="";private count="";private note="";
 private wordingMode:"blocks"|"full"="blocks";private openBlock:string|null=null;
 constructor(private request:(change?:unknown,revision?:number)=>Promise<PersonalReply>){this.render();}
 receive(doc:Document|null):void {this.doc=doc;const next=doc?.chatId??null;if(this.chat===next)return;this.chat=next;this.epoch++;this.confirm=false;this.preview="";this.count="";this.pending=false;this.openBlock=null;this.render();void this.load();}
 private async load():Promise<void>{const epoch=this.epoch;try{const result=await this.request();if(epoch!==this.epoch)return;this.p=readPersonal(result.personal);this.templates=result.templates;this.loaded=true;this.choose();this.error="";}catch{if(epoch!==this.epoch)return;this.loaded=false;this.error="Your saved choices could not be loaded. Try reopening this chat.";}this.render();}
 private choose():void {this.choice=this.p.selected[this.target];this.copy=false;const found=this.p.wordings[this.target].find(w=>w.id===this.choice);this.title=found?.name??"";this.text=found?.text??this.templates[this.target];this.preview="";this.count="";this.note="";this.openBlock=null;}
 private async run(change:unknown):Promise<void>{if(this.pending||!this.loaded)return;const epoch=this.epoch;this.pending=true;this.error="";this.render();try{const result=await this.request(change,this.p.revision);if(epoch!==this.epoch)return;this.p=readPersonal(result.personal);this.templates=result.templates;
 if(result.preview){this.preview=result.preview.text;this.count=`${result.preview.characters} characters · Rough token estimate: ${result.preview.tokenEstimate}`;this.note=result.preview.warning;}
 else {this.choose();this.error="Saved choices updated.";if((change as {kind?:string}).kind==="auto_start")this.error="New-chat preference saved.";if((change as {kind?:string}).kind==="preset_update")this.error="Profile updated.";if((change as {kind?:string}).kind==="preset_rename")this.error="Profile renamed.";if((change as {kind?:string}).kind==="preset_delete")this.error="Profile deleted.";if((change as {kind?:string}).kind==="wording_save")this.error="Wording saved.";if((change as {kind?:string}).kind==="preset_apply")this.error="Applied to this chat.";if((change as {kind?:string}).kind==="preset_save"){this.preset=this.p.presets.at(-1)?.id??"default";this.error="Profile saved.";}if((change as {kind?:string}).kind==="wording_save"&&!validWording((change as {text?:unknown}).text))this.error="Invalid wording. Default is in use.";}
 }catch{if(epoch!==this.epoch)return;this.error="Could not save. Check the name, limits and current chat, then try again.";}finally{if(epoch===this.epoch){this.pending=false;this.render();}}}
 private button(parent:HTMLElement,title:string,fn:()=>void,disabled=false,cls=""):HTMLButtonElement {const b=el("button",`lpt-personal-button${cls?` ${cls}`:""}`,title);b.type="button";b.disabled=disabled||this.pending||!this.loaded;b.addEventListener("click",()=>{if(b.isConnected&&!this.pending)fn();});parent.append(b);return b;}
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
    const appOff=block.title!=="General"&&this.doc&&this.doc.settings.apps[block.title as keyof Document["settings"]["apps"]]===false;
    const card=el("div",`lpt-wording-block${expanded?" is-open":""}${appOff?" is-off":""}`);
    const head=el("div","lpt-wording-block-head");
    const info=el("div","lpt-wording-block-info");
    const titleRow=el("div","lpt-wording-block-title-row");
    titleRow.append(el("span","lpt-wording-block-title",block.title));
    if(appOff)titleRow.append(el("span","lpt-wording-block-badge","Off"));
    const snippet=block.body.replace(/\s+/g," ").trim();
    info.append(titleRow,el("span","lpt-wording-block-preview",snippet||"(Empty)"));
    const editBtn=el("button","lpt-wording-block-edit",expanded?"Done":"Edit");editBtn.type="button";editBtn.setAttribute("aria-expanded",String(expanded));editBtn.setAttribute("aria-label",`${expanded?"Close":"Edit"} ${block.title} prompt`);
    editBtn.addEventListener("click",()=>{this.openBlock=expanded?null:block.title;this.render();});
    head.append(info,editBtn);card.append(head);
    if(expanded){
     const drawer=el("div","lpt-wording-block-drawer");
     if(isReadOnly)drawer.append(el("p","lpt-side-help","Default is read-only. Click Copy Default above to edit."));
     const wrap=el("div","lpt-wording-editor-wrap");
     const area=el("textarea","lpt-wording-block-editor");area.value=block.body;area.maxLength=3500;area.readOnly=isReadOnly;area.disabled=this.pending;area.setAttribute("aria-label",`${block.title} wording`);
     const syncBlock=(val:string)=>{
      area.value=val;
      const nextBlocks=parsed.blocks.map((b,i)=>i===index?{...b,body:val}:b);
      this.text=serializeWordingBlocks(parsed.preamble,nextBlocks);
      this.preview="";
      info.querySelector(".lpt-wording-block-preview")!.textContent=val.replace(/\s+/g," ").trim()||"(Empty)";
     };
     area.addEventListener("input",()=>syncBlock(area.value));
     const expandBtn=el("button","lpt-wording-expand","\u2922");expandBtn.type="button";expandBtn.setAttribute("aria-label",`Expand ${block.title} editor`);expandBtn.title="Expand editor";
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
  if(isReadOnly)this.wording.append(el("p","lpt-side-help","Default is read-only. Click Copy Default to edit. Keep [[phone_syntax]] for the protected format."));
  const fullWrap=el("div","lpt-wording-editor-wrap");
  const editor=el("textarea","lpt-wording-editor");editor.value=this.text;editor.maxLength=4000;editor.readOnly=isReadOnly;editor.disabled=this.pending;editor.setAttribute("aria-label","Wording text");
  const syncFull=(val:string)=>{editor.value=val;this.text=val;this.preview="";this.note=this.text.includes(SYNTAX_TOKEN)?"":"Generated syntax will be appended: [[phone_syntax]] is missing.";note.textContent=this.note;};
  editor.addEventListener("input",()=>syncFull(editor.value));
  const expandFull=el("button","lpt-wording-expand","\u2922");expandFull.type="button";expandFull.setAttribute("aria-label","Expand full prompt editor");expandFull.title="Expand editor";
  expandFull.addEventListener("click",()=>this.openExpandedEditor("Full prompt",editor.value,4000,isReadOnly,syncFull));
  fullWrap.append(editor,expandFull);
  this.wording.append(fullWrap,note);
 }

 const buttons=el("div","lpt-personal-row");this.wording.append(buttons);
 this.button(buttons,"Save wording",()=>void this.run({kind:"wording_save",target:this.target,...(!this.copy?{id:this.choice}:{}),name:this.title,text:this.text}),isReadOnly);
 this.button(buttons,"Delete wording",()=>void this.run({kind:"wording_delete",target:this.target,id:this.choice}),this.copy||this.choice==="default","is-subtle");
 this.button(buttons,"Reset to default",()=>void this.run({kind:"wording_select",target:this.target,id:"default"}),false,"is-subtle");
 this.button(buttons,"Preview",()=>void this.run({kind:"preview",target:this.target,...(this.copy||this.choice!=="default"?{text:this.text}:{})}),!this.doc);
 this.wording.append(el("p","lpt-wording-count",this.count));const pre=el("pre","lpt-wording-preview",this.preview);pre.hidden=!this.preview;this.wording.append(pre,el("p","lpt-personal-status",this.error));
 }
 private openExpandedEditor(title:string,value:string,maxLength:number,readOnly:boolean,onChange:(val:string)=>void):void {
  const host=this.wording.closest(".lpt-sidebar")??document.body;
  host.querySelector(".lpt-wording-modal-backdrop")?.remove();
  const backdrop=el("div","lpt-wording-modal-backdrop");
  const modal=el("div","lpt-wording-modal");modal.setAttribute("role","dialog");modal.setAttribute("aria-modal","true");modal.setAttribute("aria-label",`${title} editor`);
  const head=el("div","lpt-wording-modal-head");
  head.append(el("span","lpt-wording-modal-title",title));
  const close=()=>{backdrop.remove();document.removeEventListener("keydown",onKey);};
  const onKey=(e:KeyboardEvent)=>{if(e.key==="Escape"){e.stopPropagation();close();}};
  const done=el("button","lpt-wording-modal-close","Done");done.type="button";done.addEventListener("click",close);
  head.append(done);
  const area=el("textarea","lpt-wording-modal-area");area.value=value;area.maxLength=maxLength;area.readOnly=readOnly;area.disabled=this.pending;area.setAttribute("aria-label",`${title} wording`);
  area.addEventListener("input",()=>onChange(area.value));
  modal.append(head,area);backdrop.append(modal);
  backdrop.addEventListener("click",e=>{if(e.target===backdrop)close();});
  document.addEventListener("keydown",onKey);
  host.append(backdrop);
  area.focus();
 }
}
