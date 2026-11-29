import type {Document} from "./model";
export type PhoneSnapshot=Pick<Document,"schema"|"trackingEnabled"|"chatId"|"revision"|"settings"|"state"|"playerNames"|"currentPlayer"|"fieldLocks"|"contactSendToAI"|"contactInfo"|"portraits"> & {historyIndex?:number;undo?:{revision:number;label:string};contactRenames:Pick<Document["edits"][number],"target"|"name"|"rename">[]};
export function phoneSnapshot(doc:Document,userId?:string):PhoneSnapshot {
 const {schema,trackingEnabled,chatId,revision,settings,state,playerNames,currentPlayer,fieldLocks,contactSendToAI,contactInfo,portraits}=doc;
 const contactRenames=doc.edits.filter(e=>e.target==="contact"&&e.rename).map(({target,name,rename})=>({target,name,rename}));
 return {historyIndex:doc.checkpoint?.index,...(userId&&doc.manualUndo?.userId===userId&&doc.manualUndo.revision===doc.revision?{undo:{revision:doc.revision,label:doc.manualUndo.label}}:{}),contactRenames,schema,trackingEnabled,chatId,revision,settings:{...settings,source:"main"},state,playerNames,currentPlayer,fieldLocks,contactSendToAI,contactInfo,portraits};
}

/** Trim transport only; stored personal receipts are never deleted. */
export function snapshotReads(reads:import("./messages").ReadState,doc:PhoneSnapshot):import("./messages").ReadState {
 const active=new Set([...doc.state.messages,...doc.state.calls,...doc.state.emails].map(m=>m.id));
 return {revision:reads.revision,seen:Object.fromEntries(Object.entries(reads.seen).filter(([id])=>active.has(id)))};
}
