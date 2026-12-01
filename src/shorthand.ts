import {calendarLine} from "./calendar";
import {parseStatLine} from "./stats";
import { normalSpaces, stripInferredMarker } from "./shared";
import { WEATHER_CONDITIONS, WEATHER_DETAILS } from "./weather-fields";
import { emptyPatch, normalize, type Patch, type Change, type Value } from "./model";
import type { ParseIssue } from "./schema";

export const WORD_LIMITS = { mood:12, position:12, physical:12, description:19, detail:14, attire:6 } as const;
import { placeholder } from "./record-values";
export { placeholder } from "./record-values";
import { parseActivityLine } from "./activity";
const words = (s:string) => s.trim().split(/\s+/u).filter(Boolean).length;
function text(s:string, limit=500):string {
  if (!s.trim() || s.length>limit || /[\r\n\u0000<]/u.test(s) || s.includes(" | ") || placeholder(s)) throw new Error("invalid");
  return s.trim();
}
function bounded(s:string,n:number):string { const v=text(s);if(words(v)>n)throw new Error("long");return v; }
function list(s:string,n?:number):string[] {
  if (!s.trim()) return [];
  return normalSpaces(s).split(/;\s*/u).map(v=>n?bounded(v,n):text(v,100));
}
const SUFFIX_START = /(?:\s+~\s+|\s*~\s*(?=inferred(?:\s|$|~)|"))/iu;
function readQuotedSuffix(raw:string,start:number):{ quote:string; next:number } {
  let i=start+1;
  while(i<raw.length){if(raw[i]==="\\"){i+=2;continue;}if(raw[i]==='"'){const q:unknown=JSON.parse(raw.slice(start,i+1));if(typeof q!=="string"||q.length<3||q.length>800||/[\r\n<\u0000]/u.test(q)||q.includes(" | "))throw new Error("quote");return {quote:q,next:i+1};}i++;}
  throw new Error("quote");
}
function marked(raw:string):{ value:string;evidence?:string;inferred?:boolean } {
  const hit=SUFFIX_START.exec(raw);
  if(!hit)return {value:raw.trim()};
  const value=raw.slice(0,hit.index).trim();let pos=hit.index+hit[0].length;let evidence:string|undefined;let inferred=false;
  while(pos<raw.length) {
    while(pos<raw.length&&/\s/u.test(raw[pos]))pos++;
    const rest=raw.slice(pos);
    if(/^inferred(?=\s|$|~)/iu.test(rest)){if(inferred)throw new Error("suffix");inferred=true;pos+=8;}
    else if(raw[pos]==='"'){if(evidence!==undefined)throw new Error("suffix");const parsed=readQuotedSuffix(raw,pos);evidence=parsed.quote;pos=parsed.next;}
    else throw new Error("quote");
    while(pos<raw.length&&/\s/u.test(raw[pos]))pos++;
    if(pos<raw.length){if(raw[pos]!=="~")throw new Error("suffix");pos++;}
  }
  return {value,...(evidence?{evidence}:{}),...(inferred?{inferred:true}:{})};
}
function listMarked(s:string,n?:number):{ items:string[]; inferred:boolean } {
  if(!s.trim())return {items:[],inferred:false};
  let inferred=false;
  const items=normalSpaces(s).split(/;\s*/u).map(raw=>{const stripped=stripInferredMarker(raw);if(stripped.inferred)inferred=true;return n?bounded(stripped.text,n):text(stripped.text,100);});
  return {items,inferred};
}
const wrap=(value:unknown,m:{evidence?:string;inferred?:boolean})=>m.evidence||m.inferred?{value,...(m.evidence?{evidence:m.evidence}:{}),...(m.inferred?{inferred:true}:{})}:value;
const aliases:Record<string,string>={event:"calendar",event_done:"calendar",stat:"stats",call:"calls",bank:"bank",tx:"transactions",loc:"location",condition:"weather",c:"contacts",p:"locations",done:"plots"};
const fields:Record<string,string>={roles:"roles",phys:"physical",mood:"mood",pos:"position",thoughts:"thoughts",age:"age",pronouns:"pronouns",species:"species",appearance:"appearance",birthday:"birthday",hometown:"hometown"};
const allowed=["loc","time","date","season","weather","condition",...WEATHER_DETAILS,"present","c","p","people","items","rules","plots","done","call","bank","tx","event","event_done","stat"];

export function parseShorthand(body:string,validate:(value:unknown)=>Patch):{patch:Patch|null;invalidFields:string[];issues:ParseIssue[]} {
  body=normalSpaces(body);
  if(body.length>64000)return {patch:null,invalidFields:[],issues:[{line:null,field:"block",reason:"block too large"}]};
  const patch=emptyPatch();const issues:ParseIssue[]=[];const invalid=new Set<string>();
  const groups=new Map<string,{raw:string;key:string;line:number}[]>();
  const rows=body.split("\n").map((raw,i)=>({raw:raw.trim(),line:i+1})).filter(r=>r.raw);
  for(const row of rows) {
    const colon=row.raw.indexOf(":");const key=row.raw.slice(0,colon).trim();const field=aliases[key]??key;
    if(colon<1||!allowed.includes(key)) {issues.push({line:row.line,field:"(unknown)",reason:"unknown or forbidden field"});continue;}
    const raw=row.raw.slice(colon+1).trim();
    const name=raw.split(" | ")[0].split(SUFFIX_START)[0].trim();
    const keyText=["call","tx"].includes(key)?raw.split(SUFFIX_START)[0].split(" | ").map(normalize).join(" | "):normalize(name);
    const id=key==="stat"?`stats:${row.line}`:["c","p","people","items","rules","plots","done","call","bank","tx","event","event_done"].includes(key)?`${field}:${keyText}`:field;
    groups.set(id,[...groups.get(id)??[],{raw,key,line:row.line}]);
  }
  let valid=0;
  for(const [id,group] of groups) {
    const {raw,key,line}=group[0];const field=aliases[key]??key;
    if(group.length>1) {invalid.add(id);for(const r of group)issues.push({line:r.line,field,reason:"duplicate or conflicting record"});continue;}
    try {
      if(raw.endsWith(" |"))throw new Error("empty trailing field");
      let data:Record<string,unknown>={};
      if(key==="event"||key==="event_done")data.calendar=[calendarLine(raw,key==="event_done")];
      else if(key==="stat"){const parsedStat=parseStatLine(raw);data.stats=[parsedStat.patch];if(parsedStat.dropped)issues.push({line,field,reason:"dropped invalid stat item"});}
      else if(["call","bank","tx"].includes(key))data=parseActivityLine(key,raw);
      else if(["time","date","season","weather","condition",...WEATHER_DETAILS,"present","loc"].includes(key)) {
        const m=marked(raw);if(m.inferred)throw new Error("inference");
        const parts=m.value.split(" | ");
        if(key==="loc") {if(parts.length>2)throw new Error("parts");data.location=wrap({name:text(parts[0],100),wider:parts[1]===undefined?[]:list(parts[1])},m);}
        else if(key==="condition") {
          if(parts.length===2&&parts[0].trim().toLowerCase()!=="other"){
            const cKey=parts[0].trim().toLowerCase().replaceAll(" ","_");
            if(Object.hasOwn(WEATHER_CONDITIONS,cKey)){
              data.condition=wrap(parts[0].trim(),m);
              if(!groups.has("weather_description")&&parts[1].trim())data.weather_description=wrap(text(parts[1],160),m);
            }else data.condition=wrap(m.value,m);
          }else data.condition=wrap(m.value,m);
        }
        else {if(parts.length>1)throw new Error("parts");data[field]=wrap(key==="present"?list(m.value):text(m.value),m);}
      } else if(key==="c") {
        const parts=raw.split(" | ");const c:Record<string,unknown>={name:text(parts.shift()!,100)};
        if(String(c.name).includes(";"))throw new Error("multiple contact names");
        if(!parts.length)throw new Error("empty contact");const seen=new Set<string>();const attire:Record<string,ReturnType<typeof marked>>={};
        for(const part of parts) {
          const eq=part.indexOf("=");const k=part.slice(0,eq).trim();
          if(eq<1||seen.has(k)||![...Object.keys(fields),"worn","off"].includes(k))throw new Error("field");seen.add(k);
          const m=marked(part.slice(eq+1));
          if(k==="worn"||k==="off") {attire[k]=m;continue;}
          const f=fields[k];
          if(f==="roles"||f==="appearance"){const lm=listMarked(m.value,f==="appearance"?12:undefined);c[f]=wrap(lm.items,{...m,...(lm.inferred?{inferred:true}:{})});}
          else if(f==="age"){const a=m.value.trim();if(!/^\d{1,3}$/.test(a))throw new Error("age");c[f]=wrap(String(Number(a)),m);}
          else {const value=["physical","position","mood","pronouns","species","birthday","hometown"].includes(f)?bounded(m.value,12):text(m.value);c[f]=wrap(value,m);}
        }
        if(attire.worn||attire.off) {
          if(!attire.worn||!attire.off)throw new Error("partial attire");
          const wornM=listMarked(attire.worn.value,6),removedM=listMarked(attire.off.value,6);const worn=wornM.items,removed=removedM.items;if(!worn.length&&!removed.length)throw new Error("empty attire");
          const quotes=[attire.worn.evidence,attire.off.evidence].filter(Boolean);if(new Set(quotes).size>1)throw new Error("quotes");
          c.attire=wrap({worn,removed},{evidence:quotes[0],inferred:attire.worn.inferred||attire.off.inferred||wornM.inferred||removedM.inferred});
        }
        data.contacts=[c];
      } else {
        const m=marked(raw);if(m.inferred)throw new Error("inference");const parts=m.value.split(" | ");
        if(parts.length>3)throw new Error("parts");const name=text(parts[0],100);
        if(key==="done") {if(parts.length!==1)throw new Error("parts");data.plots=[{name,resolved:true,...(m.evidence?{evidence:m.evidence}:{})}];}
        else if(key==="p") data.locations=[{name,...(parts[1]!==undefined?{description:bounded(parts[1],19)}:{}),...(parts[2]!==undefined?{relation:text(parts[2])}:{}),...(m.evidence?{evidence:m.evidence}:{})}];
        else data[key]=[{name,...(parts[1]!==undefined?{detail:bounded(parts[1],14)}:{}),...(parts[2]!==undefined?{context:text(parts[2],240)}:{}),...(m.evidence?{evidence:m.evidence}:{})}];
      }
      const p=validate(data);Object.assign(patch.scene,p.scene);if(p.weather)patch.weather=p.weather;
      if(p.weatherDetails)patch.weatherDetails={...patch.weatherDetails,...p.weatherDetails};
      for(const k of ["calls","bank","transactions"] as const)if(p[k])((patch[k]??=[]) as unknown[]).push(...p[k]!);
      if(p.calendar)(patch.calendar??=[]).push(...p.calendar);
      if(p.stats)(patch.stats??=[]).push(...p.stats);
      patch.contacts.push(...p.contacts);patch.locations.push(...p.locations);
      for(const [section,notes] of Object.entries(p.notes)) (patch.notes[section as keyof Patch["notes"]]??=[]).push(...notes!);
      valid++;
    } catch {invalid.add(id);issues.push({line,field,reason:"invalid shorthand value or structure"});}
  }
  return {patch:valid||!rows.length?patch:null,invalidFields:[...invalid],issues};
}

/** Journal representation stays compatible with existing saved documents. */
export function patchValues(patch:Patch):Record<string,unknown> {
  const cell=(c:Change|undefined):unknown=>c?wrap(c.value,c):undefined;
  return {...Object.fromEntries(Object.entries(patch.scene).filter(([,v])=>v).map(([k,v])=>[k,cell(v)])),...(patch.weather?{weather:cell(patch.weather)}:{}),
    ...Object.fromEntries(Object.entries(patch.weatherDetails??{}).map(([key,value])=>[key,cell(value)])),
    ...(patch.contacts.length?{contacts:patch.contacts.map(c=>({name:c.name,...Object.fromEntries(Object.entries(c.fields).filter(([,v])=>v).map(([k,v])=>[k,cell(v)]))}))}:{}),
    ...Object.fromEntries(["calendar","stats","calls","bank","transactions"].filter(k=>patch[k as "calls"]?.length).map(k=>[k,patch[k as "calls"]])),
    ...(patch.locations.length?{locations:patch.locations}:{}),...patch.notes};
}
/** Legacy values remain readable; placeholders never replace confirmed AI facts. */
export function usable(value:Value):boolean {
  if(typeof value==="string")return !!value.trim()&&!placeholder(value);
  if(Array.isArray(value))return value.every(v=>!!v.trim()&&!placeholder(v));
  if("name" in value)return !!value.name.trim()&&!placeholder(value.name)&&value.wider.every(v=>!placeholder(v));
  return !!(value.worn.length+value.removed.length)&&[...value.worn,...value.removed].every(v=>!!v.trim()&&!placeholder(v));
}
export function usablePatch(p:Patch):boolean {
  const valid=(v:string|undefined)=>v===undefined||!v.trim()||!placeholder(v);
  return Object.values(p.scene).every(c=>!c||usable(c.value))&&(!p.weather||usable(p.weather.value))&&Object.values(p.weatherDetails??{}).every(v=>!v||usable(v.value))&&
    p.contacts.every(c=>valid(c.name)&&Object.values(c.fields).every(v=>!v||usable(v.value)))&&
    p.locations.every(p=>valid(p.name)&&valid(p.description)&&valid(p.relation))&&
    Object.values(p.notes).every(notes=>notes!.every(n=>valid(n.name)&&valid(n.detail)&&valid(n.context)));
}
