import {emptyDocument} from "../src/model";
import {phoneSnapshot} from "../src/ui-snapshot";
export function outerFixture(){
 const d=emptyDocument("shared");d.trackingEnabled=true;d.settings.apps.Calls=true;d.settings.apps.Email=true;d.settings.apps.Calendar=true;
 const at={id:"story",index:0,variant:"0"};d.state.scene.time={value:"8:42 PM",at,by:"ai",inferred:false};
 d.state.messages=[{id:"text1",from:"Ada",text:"Hello",direction:"incoming",at},{id:"text2",from:"Bea",text:"See you",group:"Friends",direction:"incoming",at},{id:"sent",from:"Player",to:"Ada",text:"Hi",direction:"outgoing",at}];
 d.state.calls=[{id:"call1",name:"Ada",direction:"missed",count:3,at,by:"ai"},{id:"call2",name:"Bea",direction:"in",at,by:"ai"}];
 d.state.emails=[{id:"email1",from:"Ada",subject:"Hello",body:"Details",direction:"incoming",at,by:"ai"}];
 d.state.calendar=[{name:"Meeting",date:"Friday",time:"7 PM",alarm:true,completed:false,at,by:"ai",updated:false}];return phoneSnapshot(d);
}
