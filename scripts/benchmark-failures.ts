import assert from "node:assert/strict";
import {PhoneStore} from "../src/phone-store";
import {emptyDocument} from "../src/model";
let reads=0;const raw=JSON.stringify({...emptyDocument("synthetic"),trackingEnabled:true});
const store=new PhoneStore({authorize:async(c,u)=>c==="synthetic"&&u==="test",read:async()=>raw,write:async()=>{},history:async()=>{reads++;throw Error("Synthetic history failure");},player:async()=>"Player"});
async function batch(n:number){const results=await Promise.allSettled(Array.from({length:n},()=>store.syncSnapshot("test","synthetic")));assert.ok(results.every(r=>r.status==="rejected"));assert.equal((store as any).queues.size,0);assert.equal((store as any).pendingReads.size,0);assert.equal((store as any).pendingRefreshCount,0);}
await batch(20);await Bun.sleep(0);Bun.gc(true);const before=process.memoryUsage();const samples:number[]=[];for(let i=0;i<4;i++){await batch(500);await Bun.sleep(0);Bun.gc(true);samples.push(process.memoryUsage().heapUsed);}
console.log(JSON.stringify({failedRequests:2000,batches:4,baselineHeapBytes:before.heapUsed,afterBatchHeapBytes:samples,historyReads:reads,pendingRefreshes:(store as any).pendingRefreshCount,queueSize:(store as any).queues.size,pendingReads:(store as any).pendingReads.size,retainedHeapChangeBytes:samples.at(-1)!-before.heapUsed}));
