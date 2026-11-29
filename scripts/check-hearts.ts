import { chromium, type Page } from "@playwright/test";
import assert from "node:assert/strict";
import { mkdir,readFile } from "node:fs/promises";

const result = await Bun.build({ entrypoints: ["tests/browser-harness.ts"], target: "browser" });
if (!result.success) throw new Error(result.logs.join("\n"));
const js = await result.outputs[0].text();
const html = `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><title>Phone browser verification</title><style>
:root{--lumiverse-text:#ece9f1;--lumiverse-text-muted:#aaa4b5;--lumiverse-fill:#19171f;--lumiverse-fill-subtle:#24212d;--lumiverse-accent:#b6a1dc;--lumiverse-accent-fg:#17131e;--lumiverse-border:#3a3445;--lumiverse-border-hover:#77648f;--lumiverse-radius:10px;font:14px system-ui;background:#121116;color:var(--lumiverse-text)}
body{margin:0;min-height:100vh}.harness-widget{position:fixed}.harness-drawer{display:flex;flex-direction:column;z-index:10001;position:fixed;right:0;top:0;width:250px;height:100dvh;background:var(--lumiverse-fill)}.harness-drawer p{font-size:12px}.harness-drawer[hidden]{display:none}.harness-drawer-header{flex:none;height:44px;display:flex;align-items:center;padding:0 10px;font-weight:600}.harness-drawer-root{flex:1;min-height:0;padding:12px}

</style></head><body><script type="module" src="/harness.js"></script></body></html>`;
const server = Bun.serve({ hostname: "127.0.0.1", port: 0, fetch(req) { return new Response(new URL(req.url).pathname === "/harness.js" ? js : html,
  { headers: { "Content-Type": new URL(req.url).pathname === "/harness.js" ? "text/javascript" : "text/html" } }); } });
const browser = await chromium.launch({ executablePath: "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe", headless: true });
await mkdir(".test-artifacts", { recursive: true });
let checks = 0;let lastCheck="starting";
const check = (condition: unknown, message: string) => { assert.ok(condition, message); checks++;lastCheck=message; };
const ui = (page: Page) => page.locator(".lpt-island, .lpt-sidebar"); // Phone shadow tree plus separate host sidebar.
async function ready(page: Page) { await page.waitForFunction(() => !!document.querySelector(".lpt-island")?.shadowRoot?.querySelector(".lpt-root")); await page.waitForTimeout(80); }
async function seed(page: Page, kind = "story") { await page.evaluate(k => (window as any).harness.seed(k), kind); await ready(page); }
async function section(page:Page,key:string){await page.locator(`.lpt-side-${key}`).evaluate((n:HTMLDetailsElement)=>{n.open=true;n.dispatchEvent(new Event("toggle"));});}
async function pageAppearance(page:Page){await section(page,"appearance");await page.locator(".lpt-side-css-collapse").evaluate((n:HTMLDetailsElement)=>{n.open=true;n.dispatchEvent(new Event("toggle"));});}
async function uploadStyle(page:Page,text:string,target:"phone"|"sidebar"="phone"){await page.locator(target==="phone"?".lpt-phone-css-file":".lpt-sidebar-css-file").setInputFiles({name:target==="phone"?"styles.css":"sidebar.css",mimeType:"text/css",buffer:Buffer.from(text,"utf8")});}
async function settings(page:Page){await section(page,"tracking");}
async function open(page: Page, app?: string) { const launcher=page.locator(".lpt-island").getByRole("button",{name:"Open phone",exact:true});if(await launcher.isVisible())await launcher.click();if(app==="Settings")await settings(page);else if(app)await page.locator(".lpt-island").locator(`[data-app="${app}"]`).click(); }
async function home(page: Page) {const contactBack=page.locator(".lpt-island .lpt-contact-back");if(await contactBack.isVisible())await contactBack.click();const threadBack=page.locator(".lpt-island .lpt-thread-back");if(await threadBack.isVisible())await threadBack.click();const back=page.locator(".lpt-island").getByRole("button",{name:"Back to Home",exact:true});if(await back.isVisible())await back.click(); }
async function save(page: Page) { await ui(page).locator(".lpt-form").getByRole("button", { name: "Save", exact: true }).click(); await page.waitForFunction(() => !document.querySelector(".lpt-island")?.shadowRoot?.querySelector(".lpt-form")); }
try{
 const p=await browser.newPage({viewport:{width:1100,height:850}});p.setDefaultTimeout(8000);await p.goto(`http://127.0.0.1:${server.port}`);await ready(p);await open(p,'Notes');
 const section=p.locator('.lpt-note-section[data-section=people]'),summary=section.locator(':scope > summary');const marker=()=>summary.evaluate(n=>getComputedStyle(n,'::before').content);
 const closed=await marker();check(closed.includes('data:image/png;base64,'),'Closed heart uses embedded artwork');await summary.click();const selected=await marker();check(selected.includes('data:image/png;base64,')&&selected!==closed,'Expanded section uses distinct selected heart');
 check(await summary.evaluate(n=>{const c=getComputedStyle(n,'::before');return c.width==='24px'&&c.height==='24px'&&c.imageRendering==='pixelated';}),'Heart stays sharp at 24px');check(await summary.evaluate(n=>{const c=getComputedStyle(n,'::before'),box=n.getBoundingClientRect(),text=n.querySelector('.lpt-section-title')!.getBoundingClientRect();return box.left+parseFloat(c.left)+parseFloat(c.width)<=text.left;}),'Section heart clears its text');
 const note=section.locator('.lpt-note').first(),noteSummary=note.locator(':scope > summary');check(await noteSummary.evaluate(n=>getComputedStyle(n,'::before').content)===closed,'Closed note uses unselected heart');await noteSummary.click();check(await noteSummary.evaluate(n=>getComputedStyle(n,'::before').content)===selected,'Expanded note uses selected heart');await p.locator('.harness-widget').screenshot({path:'.test-artifacts/hearts-desktop.png'});await summary.click();check(await marker()===closed,'Collapsing restores unselected heart');
 const m=await browser.newPage({viewport:{width:390,height:640},deviceScaleFactor:2});await m.goto(`http://127.0.0.1:${server.port}`);await ready(m);await m.locator('.harness-drawer').evaluate((n:HTMLElement)=>n.hidden=true);await open(m,'Notes');await m.locator('.lpt-note-section[data-section=people] > summary').click();check(await m.locator('.lpt-notes').evaluate(n=>n.scrollWidth<=n.clientWidth+1),'Mobile Notes keeps its width');await m.locator('.harness-widget').screenshot({path:'.test-artifacts/hearts-mobile.png'});
 console.log(`Heart browser checks passed: ${checks}`);
}catch(e){console.error('Last passing check:',lastCheck);throw e;}finally{await browser.close();server.stop(true);}
