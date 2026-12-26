// node scripts/captions5.mjs -> out5/captions.md. One Devpost caption per picture (140 letters at most), and where each number comes from.
// The cards that say the same as out4 keep out4's caption word for word. Only 07, 08 and 11 are new.
import fs from 'node:fs'; import { execFileSync } from 'node:child_process'; import { numbers, ROOT, REPO } from './numbers5.mjs';
const N=await numbers(), A=N.audit, Q=N.second, P=N.fresh.pasteBox, C=N.fresh.claude, day=(d)=>new Date(d+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
const commit=execFileSync('git',['-C',REPO,'rev-parse','--short','HEAD'],{encoding:'utf8'}).trim();
const st=(n)=>N.states.find((s)=>s.name===n), show=(s)=>`${s.name} ${s.low<s.found?`${s.low} to ${s.found}`:s.found} of ${s.of}`;
const S2='`public/data/audit-second-check.json`', F='`public/benchmark/fresh-200-baselines.json`', R='`data/research/stats.json`';
const fresh={
 'card-07':[`Of ${A.of} listings for regulated plants, ${A.found} leave open a state that bans the sale. At ${Q.shops} other shops: ${Q.found} of ${Q.of}, checked by AI only.`,[
  [`${A.found} of ${A.of}, ${A.shops} shops, ${A.soldOut} sold out, read ${day(A.read)}`,'`public/data/audit-public.json`, `public/data/audit-by-shop.json`'],
  [`${A.rate}%, ${A.range.join(' to ')}`,`${S2}, \`first_check\``],
  [`grouped by plant ${A.byPlant.join(' to ')}`,`${S2}, \`ranges_95.first_check_redraw_plants\`, and \`docs/impact/shop-interval.json\``],
  [`${Q.found} of ${Q.of}, ${Q.rate}%, ${Q.range.join(' to ')}, read ${day(Q.read)}`,`${S2}, \`headline\``],
  [`grouped by shop ${Q.byShop.join(' to ')}`,`${S2}, \`ranges_95.redraw_sellers\``],
  [`${Q.shops} shops, ${Q.biggest.listings} from one of them, ${Q.noStateList} pages with no state list`,`${S2}, \`sellers.read\`, \`biggest_seller\`, \`outcomes.no_state_list\``],
  [`${A.listed.found} of ${A.listed.of} and ${Q.listed.found} of ${Q.listed.of} on pages that list states`,`${S2}, \`pages_with_a_state_list\``],
  ['not a blind test: all 11 pages were saved on Dec 23','the /audit page, “How I did the second check”'],
  ['Claude read the state rules (first check), AI + rules (second)','the /audit page. Never add the two checks together']]],
 'card-08':[`${P.total} real shop titles: my paste box got ${P.right} right, plain Claude ${C.right}. Mine was wrong on ${P.wrong} and said “Can’t tell” on ${P.cantTell}.`,[
  [`${P.right} / ${P.variety} / ${P.wrong} / ${P.cantTell}`,`${F}, \`readers.live_paste_box.plants\` (right, wrong variety, wrong, can’t tell)`],
  [`${C.right} / ${C.variety} / ${C.wrong} / ${C.cantTell}`,`${F}, \`readers.plain_claude.plants\`; model claude-opus-5-6, one short prompt`],
  [`${P.rate}% (${P.range.join(' to ')}) and ${C.rate}% (${C.range.join(' to ')}); by shop ${P.byShop.join(' to ')} and ${C.byShop.join(' to ')}`,`${F}, \`range_95_by_title.right\` and \`range_95_by_shop.right\``],
  ['8 shops, half picked because the plant is on a list','`docs/story/DEVPOST.md`, the 200-title line, and /method'],
  ['code made the answer key, no botanist',`${F}, \`answers_written_by\``]]],
 'card-11':[`Plants on 8 states’ lists that I found for sale with shipping there: from ${st('Wisconsin').found} of ${st('Wisconsin').of} in Wisconsin to ${st('Michigan').found} of ${st('Michigan').of} in Michigan.`,[
  [N.states.map(show).join(', '),`${R}, \`states[].headline\`, printed on /data`],
  [`${N.sellers} sellers, read ${day(N.statesRead)}`,`${R}, \`sellers_checked\`, \`read_date_pt\``],
  [`${N.nyLabel} of New York’s ${st('New York').found}, ${N.mnSpecial} of Minnesota’s ${st('Minnesota').found}`,`${R}, \`plants_counted_by_kind\``],
  [`Wisconsin ${N.named.Wisconsin} and Minnesota ${N.named.Minnesota} without shops that only name states they won’t ship to`,`${R}, \`if_exclusion_lists_not_counted\``],
  ['the rings, and California’s seed','the notes for each state on /data: a ring is a plant that counts only if the rule is read my way']]],
};
let old=fs.readFileSync(ROOT+'/out4/captions.md','utf8').split(/^## /m).slice(1).map((b)=>{const [h,c,...rest]=b.trimEnd().split('\n');return {name:h.replace('.png',''),cap:c,rest:rest.join('\n').trim()};});
if(old.length!==13) throw new Error('out4 captions: '+old.length);
const cards=old.map((o)=>fresh[o.name]?{name:o.name,cap:fresh[o.name][0],rest:fresh[o.name][1].map(([k,v])=>`- **${k}**: ${v}`).join('\n'),isNew:true}
 :{...o,rest:o.rest.replace('The live home page prints 457.','The home page prints 457.').replace('the live home page at phone size, Dec 24, 2026.','the home page at phone size, from the join-fixes preview, Dec 25, 2026.')});
for(const c of cards){ if([...c.cap].length>140) throw new Error(`${c.name}: caption is ${[...c.cap].length} letters`); console.log(c.name,[...c.cap].length,c.isNew?'NEW '+c.cap:''); }
for(const [n,w] of [['thumbnail',N.plants],['card-05',N.caLaw],['card-05',N.caAdvice],['card-12',N.rows],['card-12',N.lists]]) if(!cards.find((c)=>c.name===n).cap.includes(String(w))) throw new Error(`${n}: old caption no longer says ${w}`);
fs.writeFileSync(ROOT+'/out5/captions.md',`# Devpost gallery captions

Made by \`scripts/captions5.mjs\` from the app at commit ${commit} (branch join-fixes). The pictures and page numbers were checked on Dec 25, 2026 against the Netlify preview of that branch at cd54113, not the live site; no data file and nothing in the pictures changed between the two. Three captions are new: cards 07, 08 and 11. The others are the same words as out4. File names are inside the bad-seed repo. Upload in this order, and only after join-fixes is live (see UPLOAD-ORDER.md).

`+cards.map((c)=>`## ${c.name}.png\n${c.cap}\n\n${c.rest}\n`).join('\n'));
