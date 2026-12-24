// For each row in dropped.json (run dropped.py first), asks the app's own verdict code what it says today. Adds app_says and covered to dropped.json.
// Run from the repo root: node docs/source-audit/dropped-app.mjs
import './ts-hook.mjs'; import {readFileSync,writeFileSync} from 'node:fs';
const R=process.cwd()+'/';
const {verdictFor}=await import('file://'+R+'lib/verdict.ts'); const b=JSON.parse(readFileSync(R+'public-data/live/bundle.json','utf8'));
const D=JSON.parse(readFileSync(R+'docs/source-audit/dropped.json','utf8')); const c={};
const abbr={'C. crispus (L.)':'Carduus crispus','C. nutans (L.)':'Carduus nutans','P. cuspidatum':'Polygonum cuspidatum','L. Morrowii':'Lonicera morrowii','L.virgatum':'Lythrum virgatum','H. praealturm':'Hieracium praealtum','H. floridundum':'Hieracium floribundum'};
for(const d of D){const n=abbr[d.scientific_name]??d.scientific_name??d.source_entry;const v=verdictFor(n,d.state,b);
 const onlist=v.usda_symbol&&b.entries.some(e=>e.usda_symbol===v.usda_symbol&&e.state===d.state&&e.list_name===d.list_name);
 d.app_says=v.rung; d.plant_code=v.usda_symbol??null; d.covered=!!onlist; const law=d.legal_effect!=='advisory'; const k=(law?'LAW-LIST ':'ADVICE ')+(onlist?'covered by another row':'app says '+v.rung); c[k]=(c[k]??0)+1;
 if(!onlist&&law) console.log(d.state,'|',d.list_name.slice(0,45),'|',d.legal_effect,'|',n,'| app:',v.rung,v.usda_symbol??'','|',v.top?.list_name?.slice(0,40)??'');}
console.log(c); writeFileSync(R+'docs/source-audit/dropped.json',JSON.stringify(D,null,1));
