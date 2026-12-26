// Same as numbers.mjs, plus MODS=<a node_modules folder that has esbuild>.
// Every number on a gallery card comes from here, and this reads the app's own data with the app's own code.
// Prints them:  node scripts/numbers.mjs      Repo to read: REPO=<folder> (default: the cracklehacks--shots worktree)
import { createRequire } from 'node:module';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { execFileSync } from 'node:child_process'; import { fileURLToPath, pathToFileURL } from 'node:url';
export const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export const REPO=process.env.REPO??path.resolve(ROOT,'../../../_worktrees/cracklehacks--shots');
// packages: the repo's own, or (when that worktree was cleaned) the ones in the project's home folder
const MODS=[process.env.MODS??'',path.join(REPO,'node_modules'),path.resolve(ROOT,'../../../CrackleHacks/node_modules')].find((d)=>fs.existsSync(path.join(d,'esbuild')));
if(!MODS) throw new Error('esbuild not found: run npm ci in '+REPO);
const need=createRequire(path.join(MODS,'x.js'));
const json=(f)=>JSON.parse(fs.readFileSync(path.join(REPO,f),'utf8'));
const fmt=(n)=>n.toLocaleString('en-US');

export async function numbers(){
  const {build}=need('esbuild');
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bs-numbers-')); const out=path.join(dir,'app.mjs');
  // same functions the site calls: statsFor (home), loadStates + countStates (/method)
  await build({stdin:{contents:`export {statsFor,coverageFor,splitFor} from './lib/stats'; export {isSeedOnly,effectOf} from './lib/copy'; export {pickerStates,countStates} from './lib/states';
    export {loadBundle,loadStates} from './lib/data'; export {todayISO,currentRows} from './lib/dates';`,resolveDir:REPO,loader:'ts'},
    bundle:true,nodePaths:[MODS],platform:'node',format:'esm',outfile:out,logLevel:'error',tsconfig:path.join(REPO,'tsconfig.json')});
  const cwd=process.cwd(); process.chdir(REPO); // lib/data.ts reads public-data/ from the current folder, as soon as it is imported
  let app,b,states; try{app=await import(pathToFileURL(out).href);b=app.loadBundle();states=app.loadStates();}finally{process.chdir(cwd);}
  fs.rmSync(dir,{recursive:true,force:true});
  if(b.is_sample) throw new Error('sample data loaded, not the live lists');
  const ca=app.statsFor(b,app.pickerStates(states),app.todayISO()).CA;
  // law vs advice in California: the same rows statsFor counts (that state's + federal, current, not seed-only). A plant on any law list counts as law.
  const used=app.currentRows(b.entries,app.todayISO()).filter((e)=>!app.isSeedOnly(e)); const caRows=used.filter((e)=>e.state==='CA'||e.state==='US');
  const law=new Set(caRows.filter((e)=>app.effectOf(e)!=='advisory').map((e)=>e.usda_symbol));
  const all=new Set(caRows.map((e)=>e.usda_symbol));
  // plants whose only California listing is Cal-IPC's watch list ("not currently invasive in California"). They are left out of the headline.
  // Counted here from Cal-IPC's own saved file, then compared with the marks the app uses, so one checks the other.
  const csv=(t)=>{const o=[];let r=[],c='',q=false;for(let i=0;i<t.length;i++){const x=t[i];if(q){if(x==='"'){if(t[i+1]==='"'){c+='"';i++;}else q=false;}else c+=x;}else if(x==='"')q=true;else if(x===','){r.push(c);c='';}else if(x==='\n'){r.push(c);o.push(r);r=[];c='';}else if(x!=='\r')c+=x;}if(c||r.length){r.push(c);o.push(r);}return o;};
  const [head,...plantsCsv]=csv(fs.readFileSync(path.resolve(ROOT,'../lists/raw/L004.source'),'utf8').replace(/^\uFEFF/,'')); const tidy=(s)=>s.replace(/\s+/g,' ').trim().toLowerCase();
  const rating=new Map(plantsCsv.filter((r)=>r.length>5).map((r)=>[tidy(r[head.indexOf('Latin binomial')]),r[head.indexOf('Rating')].trim()]));
  const notWatch=new Set(caRows.filter((e)=>{if(!e.list_name.startsWith('Cal-IPC')) return true; const k=rating.get(tidy(e.listed_as)); if(!k) throw new Error('no Cal-IPC rating for '+e.listed_as); return k!=='Watch';}).map((e)=>e.usda_symbol));
  const watchOnly=[...all].filter((x)=>!notWatch.has(x)).length, advice=new Set([...notWatch].filter((x)=>!law.has(x)));
  // of the advice plants, the ones that count only because of the state's Weed Pest Ratings: on nothing else, or also on the watch list
  const ipc=new Set(caRows.filter((e)=>e.list_name.startsWith('Cal-IPC')).map((e)=>e.usda_symbol)), ipcNotWatch=new Set(caRows.filter((e)=>e.list_name.startsWith('Cal-IPC')&&rating.get(tidy(e.listed_as))!=='Watch').map((e)=>e.usda_symbol));
  const byRating=[...advice].filter((x)=>!ipcNotWatch.has(x)), ratings={all:byRating.length,alone:byRating.filter((x)=>!ipc.has(x)).length,withWatch:byRating.filter((x)=>ipc.has(x)).length};
  const split=app.splitFor(b,'CA',app.todayISO());
  if(law.size+advice.size!==ca.plants||all.size-watchOnly!==ca.plants||split.watchOnly!==watchOnly||split.own+split.federalOnly!==ca.plants) throw new Error(`California does not add up: law ${law.size}, advice ${advice.size}, watch ${watchOnly}, all ${all.size}, app ${ca.plants} ${JSON.stringify(split)}`);
  // states where the card quotes a line about sales (same rule as /method)
  const saleBanStates=new Set(b.entries.filter((e)=>e.legal_effect==='sale_ban'&&e.sale_quote).map((e)=>e.state)).size;
  // card 8 footnote. Seed-only list = every row is only about weed seed in seed sold for planting (the app's isSeedOnly).
  // Whole-plant lists come from the /method table on the card (law + advice columns) plus the federal list. Both must add up to all lists.
  const listsOf=(rows)=>new Set(rows.map((e)=>e.state+'|'+e.list_name));
  const allLists=listsOf(b.entries), plant=listsOf(b.entries.filter((e)=>!app.isSeedOnly(e)));
  const seedLists=[...allLists].filter((l)=>!plant.has(l)).length;
  const plantLists=app.coverageFor(b,app.todayISO()).reduce((n,s)=>n+s.law+s.advice,0)+[...plant].filter((l)=>l.startsWith('US|')).length;
  if(plantLists!==plant.size||plantLists+seedLists!==allLists.size) throw new Error(`lists do not add up: ${plantLists} whole-plant (${plant.size} by rows) + ${seedLists} seed-only, but ${allLists.size} in all`);
  // the shop-audit name reader, rules only (AI off). set1 = partly disclosed, set2 = sealed, the clean test (see /method)
  const score=(f)=>{const t=json(f); if(t.ai_enabled||t.right+t.wrong+t.cant_tell!==t.total) throw new Error('unexpected score file '+f); return {right:t.right,wrong:t.wrong,cantTell:t.cant_tell,total:t.total,missed:t.missed_resolvable};};
  // the app's own paste-box reader, on real titles and on made-up ones
  const tally=(t)=>{if(t.right+t.wrong+t.cant_tell!==t.total) throw new Error('reader score does not add up');return {right:t.right,wrong:t.wrong,cantTell:t.cant_tell,total:t.total,missed:t.missed_resolvable};};
  // the shop audit, with and without the shop that gave the most pages
  const a=json('public/data/audit-public.json'), shops=json('public/data/audit-by-shop.json').shops; const sum=(l,k)=>l.reduce((n,x)=>n+x[k],0), hit=(l)=>l.filter((x)=>x.open_and_sale_ban_in_force>0).length;
  const top=shops.reduce((x,y)=>y.page_confirms_species>x.page_confirms_species?y:x), rest=shops.filter((x)=>x!==top);
  const audit={found:a.counts.open_and_sale_ban_in_force,of:a.counts.page_confirms_species,shops:a.counts.sellers_read,atShops:a.counts.sale_ban_listings_by_shop_count,read:a.read_date,
    soldOut:sum(shops,'open_and_sale_ban_in_force')-sum(shops,'of_those_in_stock'),
    top:{found:top.open_and_sale_ban_in_force,of:top.page_confirms_species},rest:{found:sum(rest,'open_and_sale_ban_in_force'),of:sum(rest,'page_confirms_species'),shops:rest.length,atShops:hit(rest)}};
  if(sum(shops,'page_confirms_species')!==audit.of||sum(shops,'open_and_sale_ban_in_force')!==audit.found||hit(shops)!==audit.atShops||shops.length!==audit.shops) throw new Error('the two audit files disagree');
  return {
    caLaw:law.size, caAdvice:advice.size, watchOnly, withWatch:all.size, split, ratings, saleBanStates, audit,
    realTitles:tally(json('public/benchmark/shop-titles.json').app_reader), madeUpTitles:tally(json('public/benchmark/app-heldout.json').paste_box),
    headline:{n:fmt(ca.plants),short:`plants on a noxious or invasive list for ${ca.name}.`,long:`plants are on a noxious or invasive list for ${ca.name}.`},
    // the last commit that changed the app itself (docs don't count), so a docs commit doesn't make the pictures old
    commit:execFileSync('git',['-C',REPO,'log','-1','--format=%h','--','.',':!docs']).toString().trim(), dataFile:'public-data/live/bundle.json', asOf:b.as_of,
    plants:fmt(ca.plants), stateName:ca.name, caLists:ca.lists,
    rows:fmt(b.entries.length), lists:fmt(allLists.size), plantLists:fmt(plantLists), seedLists:fmt(seedLists), places:app.countStates(states),
    set2:score('public/benchmark/resolver-frozen-sealed-v2.json'), set1:score('public/benchmark/resolver-heldout.json'),
  };
}
if(process.argv[1]===fileURLToPath(import.meta.url)) console.log(JSON.stringify(await numbers(),null,1));
