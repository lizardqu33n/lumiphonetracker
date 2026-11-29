import type {PhoneSnapshot} from "./ui-snapshot";
import {isUnread,threadKey,type ReadState} from "./messages";
import {activityUnread} from "./activity";
import {dueEvents} from "./calendar";
import {storyClock} from "./story-clock";
export interface PhoneCounts {texts:number;calls:number;emails:number;alarms:number;threads:Map<string,number>;time:string}
/** One pass over bounded saved entries; no conversation arrays, sorting or polling. */
export function phoneCounts(doc:PhoneSnapshot|null,reads:ReadState):PhoneCounts {
 const result:PhoneCounts={texts:0,calls:0,emails:0,alarms:0,threads:new Map(),time:""};
 if(!doc||doc.trackingEnabled===false)return result;
 result.time=storyClock(doc).time;
 const {apps,enabled}=doc.settings;
 if(apps.Messages&&enabled.messages)for(const m of doc.state.messages)if(isUnread(m,reads)){result.texts++;const key=threadKey(m);result.threads.set(key,(result.threads.get(key)??0)+1);}
 if(apps.Calls&&enabled.calls)for(const c of doc.state.calls)if(c.direction==="missed"&&activityUnread(c,reads.seen))result.calls++;
 if(apps.Email&&enabled.email)for(const e of doc.state.emails)if(e.direction==="incoming"&&activityUnread(e,reads.seen))result.emails++;
 if(apps.Calendar&&enabled.calendar)result.alarms=dueEvents(doc).length;
 return result;
}
