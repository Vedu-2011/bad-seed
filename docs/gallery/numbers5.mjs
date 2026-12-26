// The out5 numbers: everything numbers4.mjs counts, plus the second shop check, the 200 fresh shop titles and the 8 states.
// Prints them:  node scripts/numbers5.mjs      Repo to read: REPO=<folder> (default: the gallery-out5 worktree, cut from join-fixes)
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
process.env.REPO??=path.resolve(here,'../../../../_worktrees/badseed--gallery5');
const base=await import('./numbers4.mjs');
export const ROOT=base.ROOT, REPO=base.REPO;
const json=(f)=>JSON.parse(fs.readFileSync(path.join(REPO,f),'utf8'));
const must=(ok,why)=>{if(!ok) throw new Error(why);};
const pct=(n)=>n.toFixed(1);
// the usual 95% range for a count (Wilson), worked out again here so a typo in a file can't reach a card
const wilson=(k,n)=>{const z=1.959964,p=k/n,d=1+z*z/n,c=p+z*z/(2*n),r=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n));return [Math.max(0,(c-r)/d*100),Math.min(100,(c+r)/d*100)];};
const near=(a,b)=>a.every((x,i)=>Math.abs(x-b[i])<0.06);

export async function numbers(){
  const N=await base.numbers();
  // the first check's own rate and range, and the second check with both of its ranges
  const s=json('public/data/audit-second-check.json'), first=s.first_check, h=s.headline;
  must(first.hits===N.audit.found&&first.listings===N.audit.of&&near(first.wilson_95,wilson(first.hits,first.listings)),'first check disagrees');
  must(near(h.wilson_95,wilson(h.hits,h.listings)),'second check range is off');
  must(s.by_seller.reduce((n,x)=>n+x.listings,0)===h.listings&&s.by_seller.reduce((n,x)=>n+x.hits,0)===h.hits&&s.by_seller.filter((x)=>x.hits).length===s.sellers.with_a_hit,'second check does not add up by shop');
  must(Object.values(s.outcomes).reduce((a,b)=>a+b,0)===h.listings&&s.outcomes.hit===h.hits,'second check outcomes do not add up');
  N.audit.rate=pct(first.rate_pct); N.audit.range=first.wilson_95.map(pct); N.audit.byPlant=s.ranges_95.first_check_redraw_plants.map(pct);
  N.second={found:h.hits,of:h.listings,rate:pct(h.rate_pct),range:h.wilson_95.map(pct),byShop:s.ranges_95.redraw_sellers.map(pct),read:s.read_date,shops:s.sellers.read,atShops:s.sellers.with_a_hit,
    listed:{found:s.pages_with_a_state_list.this_check.hits,of:s.pages_with_a_state_list.this_check.listings},biggest:s.biggest_seller,noStateList:s.outcomes.no_state_list};
  N.audit.listed={found:s.pages_with_a_state_list.first_check.hits,of:s.pages_with_a_state_list.first_check.listings};
  // 200 fresh real shop titles: the paste box on the site, and plain Claude
  const file=json('public/benchmark/fresh-200-baselines.json'), f=file.readers;
  const read=(r)=>{const p=f[r].plants, w=(x)=>x.map((v)=>Math.round(v*100)); must(p.right+p.variety+p.wrong+p.cant_tell===p.total,'fresh 200 does not add up'); must(near(p.range_95_by_title.right.map((v)=>v*100),wilson(p.right,p.total)),'fresh 200 range is off');
    return {right:p.right,variety:p.variety,wrong:p.wrong,cantTell:p.cant_tell,total:p.total,rate:Math.round(p.right/p.total*100),range:w(p.range_95_by_title.right),byShop:w(p.range_95_by_shop.right)};};
  N.fresh={pasteBox:read('live_paste_box'),claude:read('plain_claude'),read:file.scored_at_utc.slice(0,10)}; must(N.fresh.pasteBox.total===N.fresh.claude.total,'not the same titles');
  // the 8 states: listed plants found for sale with shipping there. low = the count if an exemption is read the other way
  const d=json('data/research/stats.json');
  N.states=d.states.map((t)=>({name:t.state_name,found:t.plants_counted,low:t.open_question?.plants_low??t.plants_counted,of:t.listed_plants,kinds:t.plants_counted_by_kind}));
  for(const [i,t] of N.states.entries()) must(d.states[i].headline.startsWith(`${t.low<t.found?t.low+' to ':''}${t.found} of ${t.of} `)&&d.states[i].plants.length===t.found&&d.states[i].headline.endsWith(`out of ${d.sellers_checked} I checked.`),'state headline disagrees: '+t.name);
  // how many are left without shops that only name the states they won't ship to
  N.named=Object.fromEntries(d.states.map((t)=>[t.state_name,t.if_exclusion_lists_not_counted]));
  N.statesRead=d.read_date_pt; N.sellers=d.sellers_checked;
  const kind=(n,k)=>{const v=N.states.find((t)=>t.name===n).kinds[k]; must(v>0,`no "${k}" in ${n}`); return v;};
  N.mnSpecial=kind('Minnesota','Specially regulated'); N.nyLabel=kind('New York','Regulated (may be sold with a warning label)');
  return N;
}
if(process.argv[1]===fileURLToPath(import.meta.url)) console.log(JSON.stringify(await numbers(),null,1));
