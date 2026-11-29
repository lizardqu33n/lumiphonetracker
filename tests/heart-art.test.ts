import {test,expect} from "bun:test";
import {createHash} from "node:crypto";
test("heart markers embed the supplied 24px PNGs unchanged, selected=open and unselected=closed",async()=>{
 const css=await Bun.file("src/styles.css").text();
 for(const [state,sha] of [["closed","cee9bf31fe9608538a78912ba36b2ec60ff228a58c9fc23d9fc8823b55d033a8"],["open","934aad53dcb48bc97cd62551743efc5570985606f821fb49895f9769d9f60d35"]]){
 const data=css.match(new RegExp(`--lpt-marker-${state}: url\\("data:image/png;base64,([^"\\)]+)`))![1];const png=Buffer.from(data,"base64");expect(createHash("sha256").update(png).digest("hex")).toBe(sha);expect(png.readUInt32BE(16)).toBe(24);expect(png.readUInt32BE(20)).toBe(24);
 }
 expect(css).toContain('.lpt-section[open] > .lpt-summary::before');expect(css).toContain('--lpt-empty-glyph: var(--lpt-marker-closed)');
});
