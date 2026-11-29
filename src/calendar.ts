import {storyClock,type StoryClock} from "./story-clock";
import {normalize,type Document,type State,type Origin,type ManualEdit} from "./model";
import {normalSpaces,isRecord} from "./shared";
import {recordText} from "./record-values";
import {fieldAllows} from "./field-protection";
export const CALENDAR_CAP=30;
export const CALENDAR_FIELDS=["date","time","alarm","completed"] as const;
export interface CalendarPatch {name:string;date?:string;time?:string;alarm?:boolean;completed?:boolean;evidence?:string}
export interface CalendarEvent {name:string;date:string;time:string;alarm:boolean;completed:boolean;at:Origin;by:"ai"|"user";updated:boolean}
export function validateCalendar(raw:unknown,user=false):CalendarPatch{
 if(isRecord(raw))raw=Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,typeof v==="string"?normalSpaces(v):v]));
 if(!isRecord(raw)||Object.keys(raw).some(k=>!["name",...CALENDAR_FIELDS,...(!user?["evidence"]:[])].includes(k)))throw Error("Invalid calendar event");
 const out:CalendarPatch={name:recordText(raw.name,100,16)};
 for(const f of ["date","time"] as const)if(raw[f]!==undefined)out[f]=user&&raw[f]===""?"":recordText(raw[f],80);
 for(const f of ["alarm","completed"] as const)if(raw[f]!==undefined){if(typeof raw[f]!=="boolean")throw Error("Invalid calendar flag");out[f]=raw[f];}
 if(raw.evidence!==undefined)out.evidence=recordText(raw.evidence,800);
 if(!user&&!CALENDAR_FIELDS.some(f=>out[f]!==undefined))throw Error("Calendar event needs a changed field");
 if(!user&&(out.alarm!==undefined||out.completed!==undefined)&&!out.evidence)throw Error("Calendar alarm/completion needs evidence");
 return out;
}
export function calendarLine(raw:string,done=false):CalendarPatch{
 const chunks=raw.split(" ~ ");if(chunks.length>2)throw Error("Invalid calendar evidence");let evidence:string|undefined;
 if(chunks[1]!==undefined){const q:unknown=JSON.parse(chunks[1]);evidence=recordText(q,800);}
 const parts=chunks[0].split(" | "),data:Record<string,unknown>={name:parts.shift(),...(evidence?{evidence}:{})};
 if(done){if(parts.length)throw Error("Invalid completion");data.completed=true;}
 else for(const part of parts){const i=part.indexOf("="),field=part.slice(0,i);if(i<1||!["date","time","alarm"].includes(field)||Object.hasOwn(data,field))throw Error("Invalid calendar field");const value=part.slice(i+1);if(field==="alarm"){if(!["on","off"].includes(value))throw Error("Invalid alarm");data.alarm=value==="on";}else data[field]=value;}
 return validateCalendar(data);
}
export function applyCalendar(doc:Document,updates:CalendarPatch[],at:Origin,prose:string,tombstones:Set<string>,reserved:Set<string>):void{
 const entries=doc.state.calendar??(doc.state.calendar=[]);
 for(const update of updates){const key=normalize(update.name),rejected=JSON.stringify([at.id,at.variant,"calendar",update]);if(tombstones.has(`calendar/${key}`)||doc.rejected.includes(rejected))continue;
  const old=entries.find(e=>normalize(e.name)===key);if(!old&&update.completed!==undefined)continue;
  if(!old&&!normalize(prose).includes(key))continue;
  const waiting=[...reserved].filter(k=>!tombstones.has(`calendar/${k}`)&&!entries.some(e=>normalize(e.name)===k)).length;
  if(!old&&(entries.length>=CALENDAR_CAP||!reserved.has(key)&&entries.length+waiting>=CALENDAR_CAP)){const notice=`Calendar is full (${CALENDAR_CAP}/${CALENDAR_CAP}). Delete an event to make room.`;if(!doc.state.notices.includes(notice))doc.state.notices.push(notice);doc.rejected.push(rejected);continue;}
  const accepted:Partial<CalendarEvent>={};
  for(const f of CALENDAR_FIELDS){const value=update[f];if(value===undefined)continue;
   if((f==="alarm"||f==="completed")&&(!update.evidence||!normalSpaces(prose).includes(normalSpaces(update.evidence))||!(f==="alarm"?/alarm|remind/i:/complet|finish|done|cancel|happen|held|reopen|pending/i).test(update.evidence)))continue;
   if(fieldAllows(doc,{target:"calendar",name:update.name,field:f},value,at,prose,update.evidence))Object.assign(accepted,{[f]:value});
  }
  if(!Object.keys(accepted).length)continue;
  if(old){if(Object.entries(accepted).some(([k,v])=>(old as unknown as Record<string,unknown>)[k]!==v))Object.assign(old,accepted,{at,by:"ai",updated:true});}
  else entries.push({name:update.name,date:"",time:"",alarm:false,completed:false,at,by:"ai",updated:false,...accepted});
 }
}
export function calendarEdit(state:State,edit:ManualEdit,tombstones:Set<string>):boolean{
 if(edit.target!=="calendar")return false;const name=recordText(typeof edit.name==="string"?normalSpaces(edit.name):edit.name,100,16),key=normalize(name),entries=state.calendar??(state.calendar=[]),old=entries.find(e=>normalize(e.name)===key);
 if(edit.remove){state.calendar=entries.filter(e=>e!==old);tombstones.add(`calendar/${key}`);return true;}
 const newName=edit.rename===undefined?name:recordText(normalSpaces(edit.rename),100,16),newKey=normalize(newName);
 if(newKey!==key&&entries.some(e=>normalize(e.name)===newKey))throw Error("An event with that name already exists.");
 const patch=validateCalendar({...(isRecord(edit.value)?edit.value:{}),name:newName},true);
 if(!old&&entries.length>=CALENDAR_CAP)throw Error("This app is full. Delete an event to make room.");
 const e:CalendarEvent={date:old?.date??"",time:old?.time??"",alarm:old?.alarm??false,completed:old?.completed??false,at:{id:`edit:${edit.id}`,index:edit.index,variant:"user"},by:edit.source?"ai":"user",updated:!!old,...patch};
 if(old)Object.assign(old,e);else entries.push(e);if(newKey!==key)tombstones.add(`calendar/${key}`);tombstones.delete(`calendar/${newKey}`);return true;
}
function minutes(text:string):number|null{
 const value=text.trim().toLowerCase();let m=value.match(/^(\d{1,2})(?::([0-5]\d))?\s*(am|pm)$/);if(m){const h=Number(m[1]);return h>=1&&h<=12?(h%12+(m[3]==="pm"?12:0))*60+Number(m[2]??0):null;}
 m=value.match(/^([01]?\d|2[0-3]):([0-5]\d)$/);return m?Number(m[1])*60+Number(m[2]):null;
}
function isoDate(s:string):boolean{const m=s.match(/^(\d{4})-(\d{2})-(\d{2})$/);if(!m)return false;const y=+m[1],month=+m[2],day=+m[3],days=[31,y%4===0&&(y%100!==0||y%400===0)?29:28,31,30,31,30,31,31,30,31,30,31];return month>=1&&month<=12&&day>=1&&day<=days[month-1];}
export {storyClock,type StoryClock} from "./story-clock";
export function alarmStatus(event:CalendarEvent,clock:StoryClock):string{
 if(event.completed)return "Completed";if(!event.alarm)return "Event";
 if(!event.date||!event.time||!clock.date||!clock.time)return "Waiting for story time";
 if(normalize(event.date)===normalize(clock.date)){const target=minutes(event.time),now=minutes(clock.time);if(target!==null&&now!==null)return now>=target?"Due in story":"Upcoming";return normalize(event.time)===normalize(clock.time)?"Due in story":"Waiting for story time";}
 if(isoDate(event.date)&&isoDate(clock.date))return clock.date>event.date?"Due in story":"Upcoming";
 return "Waiting for story date";
}
export function dueEvents(doc:Pick<Document,"settings"|"state"|"trackingEnabled">):CalendarEvent[]{if(doc.trackingEnabled===false||!doc.settings.apps.Calendar||!doc.settings.enabled.calendar)return [];const clock=storyClock(doc);return (doc.state.calendar??[]).filter(e=>alarmStatus(e,clock)==="Due in story");}
