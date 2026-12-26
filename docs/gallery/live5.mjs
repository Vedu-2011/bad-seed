// raw5/*.png for make5.mjs: live4.mjs, but the pictures come from the Netlify preview of join-fixes and the popup from that branch's extension zip (raw5/ext-join).
// It never loads the live site: B can be a preview or a local build only.      node scripts/live5.mjs [name ...]
import { createRequire } from 'node:module';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { numbers, ROOT, REPO } from './numbers5.mjs';
const B=process.env.B??'https://join-fixes--bad-seed-previews.netlify.app'; if(/vercel\.app/.test(B)) throw new Error('never the live site');
const { chromium }=createRequire(path.join(process.env.PW??path.resolve(ROOT,'../../../CodeTheCure'),'package.json'))('playwright');
const OUT=path.join(ROOT,'raw5'); fs.mkdirSync(OUT,{recursive:true});
const N=await numbers();
const LOG=path.join(OUT,'shots.json'); const log=fs.existsSync(LOG)?JSON.parse(fs.readFileSync(LOG,'utf8')):{};
const b=await chromium.launch();
const open=async(url,w=1280,h=860)=>{const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:3});const p=await c.newPage();
  p.on('pageerror',(e)=>{throw new Error('PAGE ERROR '+url+' '+e);});
  await p.goto(B+url,{waitUntil:'load'}); if(!/Bad Seed|Demo Garden Shop, not a real store/.test(await p.title())) throw new Error(`${B} is not Bad Seed`);
  await p.waitForTimeout(1500); return p;};
const must=async(loc,...words)=>{const t=(await loc.innerText()).replace(/\s+/g,' '); for(const w of words) if(!t.includes(w)) throw new Error(`expected "${w}" in "${t.slice(0,300)}"`);};
// where to cut a picture so no line is sliced; make3.mjs reads these
const CUTS=path.join(OUT,'cuts.json'), cuts=fs.existsSync(CUTS)?JSON.parse(fs.readFileSync(CUTS,'utf8')):{};
const firstRow=(p)=>p.locator(card).evaluate((c)=>{const t=[...c.querySelectorAll('div')].find((d)=>d.innerText.startsWith('Source: ')).parentElement; return t.getBoundingClientRect().bottom-c.getBoundingClientRect().top;});
const file=(n)=>({path:path.join(OUT,n+'.png')});
const TREE='/demo-shop/tree-of-heaven', card='#bad-seed-card';
const list=(s)=>'/result?state=CA&list='+encodeURIComponent(s);
const boxOf=(p,t)=>p.locator(`text=${t}`).first().locator('xpath=ancestor::*[self::section or self::article][1]');
const blur=(p)=>p.evaluate(()=>document.activeElement?.blur());
const shots={
  // the new home page (live since Dec 24 2026), as a phone sees it: headline, 457 and the first button
  home:async()=>{const p=await open('/',390,868); await must(p.locator('body'),'Catch the bad plant before you buy it.',`${N.plants} plants are on a noxious or invasive plant list in ${N.stateName}.`,'Try a sample garden','On California\'s noxious weed list'); await p.screenshot(file('home'));},
  thumbshop:async()=>{const p=await open(TREE,820,620); await must(p.locator(card),"On California's noxious weed list"); await p.addStyleTag({content:'header,nav{visibility:hidden!important}'}); /* the menu would show as a cut-off word behind the card */ await p.screenshot(file('thumbshop'));},
  shop:async()=>{const p=await open(TREE,900,480); await must(p.locator(card),"On California's noxious weed list",'Fix my cart'); await must(p.locator('body'),'made up, not a real store');
    const end=await p.locator(card).getByRole('button',{name:'Report this listing'}).evaluate((e)=>e.getBoundingClientRect().bottom); await p.setViewportSize({width:900,height:Math.round(end)+22}); await p.waitForTimeout(200); await p.screenshot(file('shop'));},
  'card-ca':async()=>{const p=await open(TREE,820,900); await must(p.locator(card),"On California's noxious weed list"); cuts['card-ca']=await firstRow(p); await p.locator(card).screenshot(file('card-ca'));},
  'card-pa':async()=>{const p=await open(TREE,820,900); await p.selectOption('#bad-seed-state','PA'); await p.waitForTimeout(500); await blur(p);
    await must(p.locator(card),'Banned from sale in Pennsylvania','cannot be sold, transported, planted, or otherwise propagated in Pennsylvania.'); cuts['card-pa']=await firstRow(p); await p.locator(card).screenshot(file('card-pa'));},
  fixcart:async()=>{const p=await open(list('Butterfly bush\nScotch broom\nCalifornia poppy'),660); await p.getByRole('button',{name:'Fix my cart'}).first().click(); await p.waitForTimeout(600); await blur(p);
    const x=boxOf(p,'Fix my cart'); await must(p.locator('main'),"On California's invasive plant watch list (advice, not a law)","On California's noxious weed list"); await must(x,'Deerbrush','Pacific ninebark','California poppy'); await x.screenshot(file('fixcart'));},
  // the page is served from this computer but under its public address, so the draft shows the link a visitor would get
  report:async()=>{const c=await b.newContext({viewport:{width:820,height:1400},deviceScaleFactor:3}); await c.route('https://bad-seed.vercel.app/**',async(r)=>{const u=new URL(r.request().url()); const x=await fetch(B+u.pathname+u.search); await r.fulfill({status:x.status,contentType:x.headers.get('content-type')??undefined,body:Buffer.from(await x.arrayBuffer())});});
    const p=await c.newPage(); await p.goto('https://bad-seed.vercel.app'+TREE,{waitUntil:'load'}); await p.waitForTimeout(1500); await p.locator(card).getByRole('button',{name:'Report this listing'}).click(); await p.waitForTimeout(500); await blur(p);
    const x=p.locator(card).getByText('A draft for you to change and send yourself. I never send it.').locator('xpath=..'); await must(x,'Office:','Copy draft');
    const t=await x.locator('textarea').evaluate((e)=>{const q=getComputedStyle(e),lh=parseFloat(q.lineHeight),n=1; e.style.minHeight='0';e.style.paddingBottom='0';e.style.height=n*lh+parseFloat(q.paddingTop)+'px';e.style.resize='none'; e.style.height=e.scrollHeight+4+'px'; return e.value;});  // the box pulled open to show the whole message
    if(!t.includes('https://bad-seed.vercel.app/demo-shop/tree-of-heaven')||/localhost/.test(t)) throw new Error('the draft shows the wrong address: '+t);
    cuts.report=await x.evaluate((e)=>[...e.children].find((d)=>d.innerText.startsWith('Message')).getBoundingClientRect().top-e.getBoundingClientRect().top); await x.screenshot(file('report'));},
  note:async()=>{const p=await open(TREE,820,1400); await p.locator(card).getByRole('button',{name:'Fix my cart'}).click(); await p.waitForTimeout(500);
    const x=p.locator(card).getByText('After you cut down a tree of heaven').locator('xpath=..'); await must(x,'Take the dead wood off the spot','Dr. Cynthia Huebner'); await x.screenshot(file('note'));},
  // the real extension, loaded into Playwright's own Chromium
  popup:async()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bs-ext-')), ext=path.join(OUT,'ext-join');
    const m=JSON.parse(fs.readFileSync(path.join(ext,'manifest.json'),'utf8')); if(m.host_permissions||m.content_scripts||m.permissions.join()!=='storage,activeTab,scripting') throw new Error('the extension asks for something new: '+JSON.stringify(m));
    const c=await chromium.launchPersistentContext(dir,{channel:'chromium',headless:true,viewport:{width:300,height:380},deviceScaleFactor:3,args:[`--disable-extensions-except=${ext}`,`--load-extension=${ext}`]});
    try{const p=await c.newPage(); await p.goto('chrome://extensions'); const id=await p.evaluate(async()=>(await chrome.developerPrivate.getExtensionsInfo()).find((e)=>e.name==='Bad Seed')?.id); if(!id) throw new Error('extension did not load');
      await p.goto(`chrome-extension://${id}/popup.html`); await p.waitForTimeout(500); await must(p.locator('body'),'Nothing is sent anywhere.','Check this page'); await p.locator('body').screenshot(file('popup'));
    }finally{await c.close();fs.rmSync(dir,{recursive:true,force:true});}},
  coverage:async()=>{const p=await open('/method',560,1000); await p.locator('details:has(table) summary').first().click(); await p.waitForTimeout(400);
    const ca=await p.locator('details table tr',{hasText:N.stateName}).innerText(); if(!ca.trim().endsWith(N.plants)) throw new Error(`table says ${ca}, data says ${N.plants}`);
    const t=await p.locator('details table').first().evaluate((e)=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y+scrollY,width:r.width,rows:[...e.rows].slice(0,13).at(-1).getBoundingClientRect().bottom-r.y};});
    await p.screenshot({...file('coverage'),fullPage:true,clip:{x:Math.max(0,t.x),y:t.y,width:t.width,height:t.rows}});},
  // no pictures: the numbers the live pages print must be the numbers on the cards
  pages:async()=>{const h=await open('/',1440,900); await h.waitForTimeout(3000); const n=(await h.locator('.hm-fact b').innerText()).trim(); if(n!==N.plants) throw new Error(`home shows ${n}`);
    const a=N.audit, p=await open('/audit'); await p.evaluate(()=>document.querySelectorAll('details').forEach((d)=>{d.open=true;}));
    await must(p.locator('main'),`${a.found} of ${a.of}`,`${a.atShops} of ${a.shops} shops`,`${a.soldOut} of the ${a.found} were sold out`,`${a.rest.found} of ${a.rest.of}`,`${a.rest.atShops} of ${a.rest.shops} shops`);
    const q=N.second; await must(p.locator('main'),`Second check: ${q.found} of ${q.of}`,`${q.range[0]}% to ${q.range[1]}%`,`Grouped by shop, the range is ${q.byShop[0]}% to ${q.byShop[1]}%`,`One shop gave ${q.biggest.listings} of the ${q.of} listings and ${q.biggest.hits} of the ${q.found}`,`${q.noStateList} of the ${q.of} pages don’t say which states they ship to`,'AI + rules, not checked by a person');
    const d=await open('/data'); await must(d.locator('main'),...N.states.map((t)=>`${t.low<t.found?t.low+' to ':''}${t.found} of ${t.of} `),'It doesn’t say any seller broke a law');
    const m=await open('/method'); await must(m.locator('main'),`${N.split.own} are on ${N.stateName}'s own lists.`,`+ ${N.split.federalOnly} more count because of the federal list.`,`I left out ${N.watchOnly} plants that are only named on a watch list.`,`${N.rows} list rows from ${N.lists} lists`,`Right now that's ${N.saleBanStates} states`,`I don't count the ${N.watchOnly} plants that are only named there`); const t=N.madeUpTitles; await must(m.locator('main'),`${t.right} ${t.wrong} ${t.cantTell}`);
    console.log('home, /audit, /data and /method print the same numbers');},
};
const want=process.argv.slice(2), names=want.length?want:Object.keys(shots); let bad=0;
// three at a time: every shot has its own page, and the logs are written once at the end
const todo=[...names]; await Promise.all([1,2,3].map(async()=>{for(let n;(n=todo.shift());){delete log[n]; try{await shots[n](); log[n]=N.commit; console.log('ok',n);}catch(e){bad=1; console.log('FAIL',n,String(e).slice(0,500));}}}));
fs.writeFileSync(CUTS,JSON.stringify(cuts,null,1)); fs.writeFileSync(LOG,JSON.stringify(log,null,1)); await b.close(); process.exitCode=bad;
