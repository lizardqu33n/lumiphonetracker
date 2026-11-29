import {normalize,CONTACT_KEYS,EXTRA_CONTACT_KEYS,type Contact,type Document} from "./model";
import {cleanStoredValue,isRecord} from "./shared";
export interface ContactInfo {fakeFields?:string[];aliases?:string[];alternatePhones?:string[];alternateEmails?:string[];name:string;kind:"Main"|"NPC";locked:boolean;phone:string;email:string;relationship:string;details:{label:string;value:string}[];confirmed?:string[]}
export const emptyContactInfo=(name:string):ContactInfo=>({name,kind:"NPC",locked:false,phone:"",email:"",relationship:"",details:[]});
const text=(v:unknown,max:number)=>typeof v==="string"&&v.length<=max&&!/[<>\u0000\r\n]/.test(v);
export function readContactInfo(value:unknown,name:string):ContactInfo {
 if(!isRecord(value)||!["Main","NPC"].includes(String(value.kind))||typeof value.locked!=="boolean"||!text(value.phone,100)||!text(value.email,150)||!text(value.relationship,100)||!Array.isArray(value.details)||value.details.length>12||value.details.some(d=>!isRecord(d)||!text(d.label,40)||!String(d.label).trim()||!text(d.value,200)))throw Error("Invalid contact details");
 if(value.confirmed!==undefined&&(!Array.isArray(value.confirmed)||value.confirmed.some(k=>!["phone","email","relationship","details"].includes(String(k)))))throw Error("Invalid contact details");
 for(const key of ["fakeFields","aliases","alternatePhones","alternateEmails"]){if(value[key]!==undefined&&(!Array.isArray(value[key])||(value[key] as unknown[]).length>100||(value[key] as unknown[]).some(v=>!text(v,150))))throw Error("Invalid contact labels");}if(Array.isArray(value.fakeFields)&&value.fakeFields.some(f=>!["phone","email"].includes(String(f))))throw Error("Invalid made-up label");
 return {...Object.fromEntries(["fakeFields","aliases","alternatePhones","alternateEmails"].filter(k=>Array.isArray(value[k])).map(k=>[k,value[k]])),...(Array.isArray(value.confirmed)?{confirmed:value.confirmed as string[]}:{}),name,kind:value.kind as "Main"|"NPC",locked:value.locked,phone:String(value.phone),email:String(value.email),relationship:String(value.relationship),details:value.details.map(d=>({label:String(d.label),value:String(d.value)}))};
}
export const phoneKey=(s:string)=>s.replace(/[ ()\-.]/g,"").trim();
export const addressKey=(s:string)=>s.trim().toLocaleLowerCase("en-US");
export type ContactSource=Pick<Document,"contactInfo"> & Partial<Pick<Document,"edits">> & {state?:Pick<Document["state"],"contacts">;contactRenames?:Pick<Document["edits"][number],"target"|"name"|"rename">[]};
/** Confirmed contact book wins; embedded info is a legacy fallback, not a second authority. */
export function contactInfoFor(doc:Pick<Document,"contactInfo">,contact:Contact):ContactInfo {return doc.contactInfo?.[normalize(contact.name)]??contact.info??emptyContactInfo(contact.name);}
export function contactMatch(doc:ContactSource,value:string,mode:"phone"|"email"="phone"):string|undefined {
 const key=mode==="phone"?phoneKey(value):addressKey(value);if(!key)return;
 const book=Object.values(doc.contactInfo??{});for(const c of doc.state?.contacts??[])if(c.info&&!doc.contactInfo?.[normalize(c.name)])book.push(c.info);
 let found:string|undefined;for(const c of book)if([c[mode],...(mode==="phone"?c.alternatePhones??[]:c.alternateEmails??[])].some(address=>!!address&&(mode==="phone"?phoneKey(address):addressKey(address))===key)){if(found!==undefined)return;found=c.name;}
 if(found!==undefined)return found;
 let name=value;for(const e of doc.contactRenames??doc.edits??[])if(e.target==="contact"&&e.rename&&normalize(e.name??"")===normalize(name))name=e.rename;
 const exact=book.find(c=>normalize(c.name)===normalize(name))?.name??doc.state?.contacts.find(c=>normalize(c.name)===normalize(name))?.name;if(exact)return exact;
 for(const c of book)if((c.aliases??[]).some(n=>normalize(n)===normalize(name))){if(found!==undefined)return;found=c.name;}return found;
}
export const CONTACT_CONTINUITY_ITEM_CAP = 8;
export const sendToAIKey=(name:string,kind:"extra"|"detail",fieldOrLabel:string):string=>JSON.stringify([normalize(name),kind,normalize(fieldOrLabel)]);
export function readSendToAIKey(key:string):[string,"extra"|"detail",string]{
 const parsed:unknown=JSON.parse(key);
 if(!Array.isArray(parsed)||parsed.length!==3||typeof parsed[0]!=="string"||!parsed[0]||(parsed[1]!=="extra"&&parsed[1]!=="detail")||typeof parsed[2]!=="string"||!parsed[2])throw Error("Invalid send-to-AI flag");
 if(parsed[1]==="extra"&&!(EXTRA_CONTACT_KEYS as readonly string[]).includes(parsed[2]))throw Error("Invalid send-to-AI flag");
 return [normalize(parsed[0]),parsed[1],normalize(parsed[2])];
}
export function itemSentToAI(doc:Pick<Document,"contactInfo"|"contactSendToAI">,c:Contact,kind:"extra"|"detail",fieldOrLabel:string,detailIndex=0):boolean{
 const explicit=doc.contactSendToAI?.[sendToAIKey(c.name,kind,fieldOrLabel)];
 if(typeof explicit==="boolean")return explicit;
 const i=contactInfoFor(doc,c);
 if(c.player||i.kind==="Main")return false;
 return kind==="extra"?true:detailIndex<3;
}
export function contactInfoParts(doc:Pick<Document,"settings"|"contactInfo"|"contactSendToAI">,c:Contact,inScene=false):string[]{
 const i=contactInfoFor(doc,c);const isMainOrPlayer=c.player||i.kind==="Main";
 const base=isMainOrPlayer?[]:[...(doc.settings.apps.Messages&&i.phone?[`phone=${i.phone}${i.fakeFields?.includes("phone")?" [made up]":""}`]:[]),...(doc.settings.apps.Email&&i.email?[`email=${i.email}${i.fakeFields?.includes("email")?" [made up]":""}`]:[]),...(i.relationship?[`relationship=${i.relationship}`]:[])];
 if(isMainOrPlayer&&!inScene)return base;
 const flagged:string[]=[];
 for(const k of EXTRA_CONTACT_KEYS){
  const cell=c.fields[k];if(!cell||!itemSentToAI(doc,c,"extra",k))continue;
  const val=cleanStoredValue(cell.value,"macro").slice(0,80);if(!val)continue;
  flagged.push(`${k}=${val}${cell.by==="user"?" [edited by you]":cell.inferred?" [inferred]":""}`);
 }
 for(const [idx,d] of i.details.entries()){
  if(!d.label.trim()||!d.value.trim()||!itemSentToAI(doc,c,"detail",d.label,idx))continue;
  flagged.push(`${d.label}=${d.value.slice(0,80)}`);
 }
 return [...base,...flagged.slice(0,CONTACT_CONTINUITY_ITEM_CAP)];
}
export function contactDuplicates(info:Record<string,ContactInfo>):boolean {
 for(const mode of ["phone","email"] as const){const seen=new Set<string>();for(const c of Object.values(info)){const own=new Set([c[mode],...(mode==="phone"?c.alternatePhones??[]:c.alternateEmails??[])].map(v=>mode==="phone"?phoneKey(v):addressKey(v)).filter(Boolean));for(const key of own){if(seen.has(key))return true;seen.add(key);}}}return false;
}
export function projectContacts(doc:Document,names:string[]=[]):void {
 doc.contactInfo=Object.assign(Object.create(null),doc.contactInfo??{});
 for(const contact of doc.state.contacts){const key=normalize(contact.name),saved=doc.contactInfo?.[key]??emptyContactInfo(contact.name);const exact=names.some(n=>normalize(n)===key);
  const info={...saved,name:contact.name,details:saved.details.map(d=>({...d}))};if(!info.locked&&exact){info.kind="Main";(doc.contactInfo??={})[key]=info;}
  contact.info=info;const first=key.split(" ")[0];const possible=names.filter(n=>normalize(n).split(" ")[0]===first&&normalize(n)!==key);contact.matchHint=!info.locked&&!exact&&possible.length?`First-name-only match: ${possible.join(" / ")}. Check Main or NPC.`:undefined;
 }
}
export function contactContinuity(doc:Document,exclude:ReadonlySet<string>=new Set()):string {
 if(!doc.settings.apps.Contacts||!CONTACT_KEYS.some(k=>doc.settings.enabled[`contacts.${k}`]))return "";
 return doc.state.contacts.slice(0,30).filter(c=>!exclude.has(normalize(c.name))).flatMap(c=>{const parts=contactInfoParts(doc,c);return parts.length?[`${c.name} (${contactInfoFor(doc,c).kind}): ${parts.join("; ")}`]:[];}).join("\n").slice(0,2200).replaceAll("{{","{ {").replaceAll("}}","} }");
}
