import type {Document} from "./model";
export type SceneSource=Pick<Document,"settings"|"state"|"trackingEnabled">;
export interface StoryClock {date:string;time:string}
/** Live story values only. Event/message/bank timestamps remain historical facts. */
export function sceneText(doc:SceneSource,key:"time"|"date"|"season"):string {
 if(doc.trackingEnabled===false||!doc.settings.apps.Scene||!doc.settings.enabled[`scene.${key}`])return "";
 const value=doc.state.scene[key]?.value;return typeof value==="string"?value:"";
}
export function storyClock(doc:SceneSource):StoryClock {return {date:sceneText(doc,"date"),time:sceneText(doc,"time")};}
