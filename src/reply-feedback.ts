import type {SavedMessage} from "./model";
import {normalize} from "./model";
import {normalSpaces} from "./shared";
import {receipt,threadKey} from "./messages";
export const REPLY_TARGET=160;
const segmenter=typeof Intl.Segmenter==="function"?new Intl.Segmenter(undefined,{granularity:"grapheme"}):null;
export function replyCharacters(text:string):number{let count=0;for(const _ of segmenter?segmenter.segment(text):text)count++;return count;}
interface Context {chatId:string;currentPlayer?:string;historyIndex?:number;state:{messages:SavedMessage[]}}
interface Pending {thread:string;text:string;player:string;after:number;tag?:string}
/** Session-local draft evidence only: no timers, server writes, sends or whole-history copies. */
export class ReplyFeedback {
 private chat:string|null=null;
 private pending:Pending[]=[];
 private sent=new Map<string,{id:string;receipt:string}>();
 reset():void{this.chat=null;this.pending=[];this.sent.clear();}
 track(doc:Context,thread:string,text:string,tag?:string):void{
  if(!doc.currentPlayer||!text.trim())return;
  if(this.chat!==doc.chatId){this.reset();this.chat=doc.chatId;}
  this.sent.delete(thread);
  this.pending.push({thread,tag,text:normalSpaces(text.trim()),player:normalize(doc.currentPlayer),after:doc.historyIndex??doc.state.messages.reduce((n,m)=>Math.max(n,m.at.index),-1)});
  if(this.pending.length>32)this.pending.shift();
 }
 observe(doc:Context):Pending[]{
  const confirmed:Pending[]=[];
  if(this.chat!==doc.chatId){this.reset();this.chat=doc.chatId;return confirmed;}
  for(const [thread,old]of this.sent)if(!doc.state.messages.some(m=>m.id===old.id&&receipt(m)===old.receipt))this.sent.delete(thread);
  const used=new Set([...this.sent.values()].map(m=>m.id));
  this.pending=this.pending.filter(p=>{
   const match=doc.state.messages.find(m=>m.authoredByUser===true&&m.direction==="outgoing"&&m.at.index>p.after&&!used.has(m.id)&&threadKey(m)===p.thread&&normalize(m.from)===p.player&&normalSpaces(m.text)===p.text);
   if(!match)return true;confirmed.push(p);used.add(match.id);this.sent.delete(p.thread);this.sent.set(p.thread,{id:match.id,receipt:receipt(match)});while(this.sent.size>32)this.sent.delete(this.sent.keys().next().value!);return false;
  });return confirmed;
 }
 editing(thread:string):void{this.sent.delete(thread);}
 confirmed(thread:string):boolean{return this.sent.has(thread);}
}
