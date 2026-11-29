import {PhoneView} from "../src/phone-view";
import css from "../src/styles.css" with {type:"text"};
import {emptyReads,receipt} from "../src/messages";
import {activityReceipt} from "../src/activity";
import {outerFixture} from "./outer-fixtures";
let view:PhoneView|null=null,host:HTMLElement|null=null,doc=outerFixture(),sizeCalls=0,revision=0;
export const outerMemory={
 start(){this.stop();doc=outerFixture();const template=doc.state.messages[0];doc.state.messages=Array.from({length:200},(_,i)=>({...template,id:`synthetic-${i}`,text:"Synthetic text ".repeat(20),from:`Person ${i%30}`}));host=document.createElement("div");host.className="outer-memory-host";document.body.append(host);const shadow=host.attachShadow({mode:"open"}),base=document.createElement("style"),custom=document.createElement("style");base.textContent=css;shadow.append(base,custom);sizeCalls=0;revision=0;view=new PhoneView(shadow,custom,{uuid:()=>"test",update:async()=>doc,preferences:async()=>{throw Error("Not used");},markRead:async()=>emptyReads(),draft:()=>{throw Error("Not used");},size:()=>{sizeCalls++;}});view.receive(doc,emptyReads());return this.stats();},
 tick(count:number,openClose=false){for(let i=0;i<count;i++){doc={...doc,revision:++revision};view!.receive(doc,emptyReads());if(openClose){view!.open();view!.close();}}return this.stats();},
 read(){view!.receiveReads({revision:++revision,seen:Object.fromEntries([...doc.state.messages.map(m=>[m.id,receipt(m)]),...doc.state.calls.map(c=>[c.id,activityReceipt(c)])])});return this.stats();},
 stats(){return {nodes:host?.shadowRoot?.querySelectorAll("*").length??0,outerNodes:host?.shadowRoot?.querySelector(".lpt-outer-screen")?.querySelectorAll("*").length??0,sizeCalls,roots:document.querySelectorAll(".outer-memory-host").length};},
 stop(){view?.destroy();view=null;host?.remove();host=null;}
};
