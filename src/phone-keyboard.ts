export type ArrowKey="ArrowLeft"|"ArrowRight"|"ArrowUp"|"ArrowDown";
export interface TileRect {left:number;top:number;width:number;height:number}
export function appNumber(e:Pick<KeyboardEvent,"key"|"altKey"|"ctrlKey"|"metaKey"|"shiftKey"|"isComposing"|"repeat"|"defaultPrevented">):number|null{
 return e.defaultPrevented||e.isComposing||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||!/^[1-9]$/.test(e.key)?null:Number(e.key)-1;
}
/** Follow physical tile geometry, including custom CSS column counts/order. No edge wrapping. */
export function nextTile(rects:TileRect[],index:number,key:ArrowKey):number{
 if(!rects.length)return -1;if(index<0||index>=rects.length)return 0;
 const current=rects[index],x=current.left+current.width/2,y=current.top+current.height/2,horizontal=key==="ArrowLeft"||key==="ArrowRight",sign=key==="ArrowRight"||key==="ArrowDown"?1:-1;
 const choices=rects.flatMap((r,i)=>{if(i===index)return [];const dx=r.left+r.width/2-x,dy=r.top+r.height/2-y,forward=(horizontal?dx:dy)*sign,cross=Math.abs(horizontal?dy:dx);if(forward<=1||horizontal&&Math.abs(dy)>=Math.min(current.height,r.height)/2)return [];return [{i,forward,cross}];});
 if(!choices.length)return index;
 if(horizontal)return choices.sort((a,b)=>a.forward-b.forward||a.cross-b.cross)[0].i;
 const nearest=Math.min(...choices.map(c=>c.forward)),row=choices.filter(c=>c.forward-nearest<Math.max(2,current.height/2));
 return row.sort((a,b)=>a.cross-b.cross||a.forward-b.forward)[0].i;
}
/** Conservative exclusion for all typing/composite editing surfaces inside the phone. */
export function keyboardEditor(path:readonly (EventTarget|undefined)[]):boolean{
 return path.some(n=>n instanceof HTMLElement&&(n.isContentEditable||n.matches('input,textarea,select,[role="textbox"],[role="combobox"],[role="spinbutton"],[role="listbox"],.lpt-reply,.lpt-form,.lpt-emoji-picker,[role="dialog"]')));
}
