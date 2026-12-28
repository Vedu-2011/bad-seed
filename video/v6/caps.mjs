/** node caps.mjs : one full-frame transparent PNG per caption state, from tmp/caps.json → tmp/caps/<id>.png */
import {createRequire} from "node:module";import {readFileSync,mkdirSync} from "node:fs";
const {chromium}=createRequire(process.env.HOME+"/Hackathons/CodeTheCure/package.json")("playwright");
const D=process.env.HOME+"/Hackathons/_data/cracklehacks/video/v6/",F="file://"+process.env.HOME+"/Hackathons/_worktrees/badseed--reader-fix/public/design/fonts/";
const css=`@font-face{font-family:B;src:url(${F}bricolage-latin.woff2) format("woff2");font-weight:200 800}@font-face{font-family:H;src:url(${F}hanken-latin.woff2) format("woff2");font-weight:100 900}
body{margin:0;background:transparent;color:#F1EBD2}.cap,.note{position:fixed;bottom:56px;padding:18px 28px 20px;border-radius:18px;background:rgba(26,76,51,.95);font:600 38px/1.28 H}
.note{background:#F2C230;color:#0C2A1B;font-weight:700}.l457{position:fixed;left:1640px;top:440px;width:262px}.l457 b{font:800 140px/.9 B;color:#F2C230;letter-spacing:-.03em;display:block}.l457 span{font:600 28px/1.3 H;display:block;margin-top:14px}
.pop{position:fixed;left:150px;top:150px;font:800 92px/1.02 B;width:720px;letter-spacing:-.02em}.pop i{font-style:normal;color:#F2C230}`;
const X={l457:`<div class="l457"><b>457</b><span>plants on 4 lists for California, one of them federal. Checked Dec 20, 2026.</span></div>`,pop:`<div class="pop">The Bad Seed <i>extension</i></div>`};
const esc=s=>s.replace(/&/g,"&amp;").replace(/</g,"&lt;");
mkdirSync(D+"tmp/caps",{recursive:true});const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});
await p.goto(F.replace("fonts/","")+"").catch(()=>{});await p.goto(new URL("cards.html",import.meta.url).href);
for(const c of JSON.parse(readFileSync(D+"tmp/caps.json","utf8"))){
 await p.evaluate(h=>{document.documentElement.innerHTML=h},`<style>${css}</style>${X[c.extra]||""}${c.text?`<div id="x" class="${c.kind}" style="left:${c.x}px;max-width:${c.w}px">${esc(c.text)}</div>`:""}`);
 await p.evaluate(async()=>{await document.fonts.load("600 38px H");await document.fonts.load("800 90px B");await document.fonts.ready});
 await p.screenshot({path:D+`tmp/caps/${c.id}.png`,omitBackground:true});
 if(c.text){const r=await p.locator("#x").boundingBox();console.log(c.id,Math.round(r.x+r.width),Math.round(r.height));}}
await b.close();
