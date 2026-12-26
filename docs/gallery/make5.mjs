// The Devpost gallery, Dec 25 2026 set (join-fixes):  node scripts/make5.mjs  -> out5/thumbnail.png/.jpg, card-01..12.png (1500x1000), contact-sheet.jpg
// Some cards only: ONLY=card-04,card-07    Pictures: raw5/ (live5.mjs). Numbers: numbers5.mjs. Never type a number here. out4 and raw4 are not touched.
// Every run measures the text: anything outside Devpost's safe middle (x 188-1312, y 125-875) or running into other text stops the script.
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path';
import { numbers, ROOT, REPO } from './numbers5.mjs';
const { chromium }=createRequire(path.join(process.env.PW??path.resolve(ROOT,'../../../CodeTheCure'),'package.json'))('playwright');
const N=await numbers(), A=N.audit, OUT=ROOT+'/out5'; fs.mkdirSync(OUT,{recursive:true});
const F=(n)=>'file://'+ROOT+'/fonts/'+n, R=(n)=>'file://'+ROOT+'/raw5/'+n+'.png';
const size=(n)=>{const b=fs.readFileSync(`${ROOT}/raw5/${n}.png`);return [b.readUInt32BE(16),b.readUInt32BE(20)];};
const CUT=JSON.parse(fs.readFileSync(ROOT+'/raw5/cuts.json','utf8'));
const day=(d)=>new Date(d+'T12:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}), Q=N.second, FP=N.fresh.pasteBox, FC=N.fresh.claude;
// The headline: noxious + invasive lists. Plants that are only on Cal-IPC's watch list are left out (planner's decision, Dec 23 2026).
const HEAD=N.headline;
const CSS=`
@font-face{font-family:Bric;src:url(${F('bricolage-latin.woff2')});font-weight:200 800;font-stretch:75% 100%}
@font-face{font-family:Hank;src:url(${F('hanken-latin.woff2')});font-weight:100 900}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1500px;height:1000px;overflow:hidden}
body{background:#0C2A1B;color:#F1EBD2;font-family:Hank,sans-serif;position:relative;-webkit-font-smoothing:antialiased}
body.gold{background:#F2C230;color:#14180F}body.gold .num{color:#14180F}body.gold .h b{color:#1A4C33}
body.paper{background:#F1EBD2;color:#14180F}
.glow{position:absolute;inset:0;background:radial-gradient(900px 700px at 100% 100%,rgba(242,194,48,.16),transparent 70%),radial-gradient(760px 640px at 0% 100%,rgba(44,122,82,.5),transparent 70%)}
.hero{position:absolute;inset:0;background:radial-gradient(820px 620px at 78% 34%,#2C7A52,transparent 72%),radial-gradient(700px 520px at 0% 100%,rgba(44,122,82,.7),transparent 70%)}
.num{position:absolute;font:800 400px/.78 Bric;font-stretch:75%;letter-spacing:.014em;color:#F2C230;white-space:nowrap}
.h{position:absolute;font:800 68px/1.04 Bric;font-stretch:78%;letter-spacing:-.015em;text-wrap:balance}
.h b{color:#F2C230;font-weight:800}
.sm{position:absolute;font:500 29px/1.32 Hank;color:#D3DDCB}.sm b{color:#F1EBD2;font-weight:700}
.shot{position:absolute;overflow:hidden;box-shadow:0 40px 90px rgba(0,0,0,.42),0 10px 26px rgba(0,0,0,.3)}
.shot img{display:block;position:absolute}
.chip{position:absolute;display:flex;align-items:center;gap:16px;background:#F1EBD2;color:#0C2A1B;border-radius:999px;padding:15px 30px 15px 20px;font:800 34px/1 Bric;font-stretch:80%}
.dot{width:26px;height:26px;border-radius:50%;background:#14180F;box-shadow:0 0 0 4px #F1EBD2,0 0 0 7px #14180F}
.tag{position:absolute;padding:9px 18px;border-radius:10px;font:700 25px/1.2 Hank;color:#14180F;white-space:nowrap}
.seeds{position:absolute;display:grid}.seeds i.ring{background:none!important;box-shadow:inset 0 0 0 2.5px #F2C230}
.seeds i{display:block;border-radius:55% 45% 50% 50%/62% 58% 42% 38%}
`;
const page=(body,cls='',bg='<div class=glow></div>')=>`<!doctype html><meta charset=utf-8><style>${CSS}</style><body class="${cls}">${cls?'':bg}${body}`;
const T=(cls,l,t,w,html,st='')=>`<div class="${cls} t" style="left:${l}px;top:${t}px;width:${w}px;${st}">${html}</div>`;
// a part of a picture. x,y,w,h = the part, in page pixels (pictures are taken at 3x); drawn W wide at l,t
const crop=(f,[x,y,w,h],l,t,W,st='border-radius:20px')=>{const k=W/w,[pw]=size(f);return `<div class=shot style="left:${l}px;top:${t}px;width:${W}px;height:${h*k}px;${st}"><img src="${R(f)}" style="width:${pw/3*k}px;left:${-x*k}px;top:${-y*k}px"></div>`;};
const whole=(f)=>{const [w,h]=size(f);return [0,0,w/3,h/3];};
// n seeds; colors = [[count,color],...]
const seeds=(l,t,cols,w,h,gap,colors)=>{let i=0;return `<div class=seeds style="left:${l}px;top:${t}px;grid-template-columns:repeat(${cols},${w}px);gap:${gap}px">`+colors.map(([n,c])=>Array.from({length:n},()=>`<i class="${c}" style="width:${w}px;height:${h}px;background:${c};transform:rotate(${((i++*47)%64)-32}deg)"></i>`).join('')).join('')+'</div>';};
const LAW='#FF5A36', ADVICE='#F0D27A', GOLD='#F2C230', DIM='#2C7A52', ADVICE2='#FBE9B4', PAPER='#F1EBD2';
const name=(l,t)=>`<div class="chip t" style="left:${l}px;top:${t}px"><div class=dot></div>Bad Seed</div>`;
const cards={
 thumbnail:page(crop('thumbshop',[372,0,448,620],756,136,524,'border-radius:26px;transform:rotate(-3deg)')
  +T('num',188,150,560,HEAD.n,'font-size:380px')
  +T('h',190,478,540,`${HEAD.short}<br><b>Is one in your cart?</b>`,'font-size:60px')+name(190,790)),
 'card-01':page(crop('home',[0,0,390,868],975,125,337,'border-radius:30px;box-shadow:0 26px 50px rgba(20,24,15,.28)')
  +T('num',188,140,700,HEAD.n)
  +T('h',192,492,1110,`${HEAD.long}<br><b>Is one in your cart?</b>`,'font-size:80px;line-height:1')+name(192,800),'gold'),
 'card-02':page(T('h',188,125,1124,'The answer shows up on the shop page, <b>next to the plant.</b>','font-size:64px')+crop('shop',whole('shop'),188,275,1124)),
 'card-03':page(T('h',188,125,1124,'Same tree for sale. Pick Pennsylvania <b>and it quotes the sale ban.</b>','font-size:64px')
  +crop('card-ca',[0,0,360,CUT['card-ca']+5],188,288,526)+crop('card-pa',[0,0,360,CUT['card-pa']+5],786,288,526)
  +T('sm',188,785,1124,'California also bars selling it as nursery stock (3 CCR 3060.3). My card doesn’t quote that rule yet. The demo shop is made up.')),
 'card-04':page(T('h',188,125,1124,'Click Fix my cart and a listed plant is swapped <b>for a native one, when I have one.</b>','font-size:64px')
  +crop('fixcart',whole('fixcart'),188,285,940)+T('sm',188,762,1124,'In California, butterfly bush is only on a watch list (advice). “Native” means USDA lists the plant as native to your state. If I have no swap, I take it out.')),
 'card-05':page(T('h',188,125,1124,`Some of ${N.stateName}’s ${N.plants} have their own line on a law list. <b>Some don’t.</b> I keep them apart.`,'font-size:64px')
  +T('num',188,290,400,N.caLaw,`font-size:190px;color:${LAW}`)+`<div class="tag t" style="left:188px;top:455px;background:${LAW}">Named on a noxious weed list, which is law</div>`
  +T('num',778,290,400,N.caAdvice,`font-size:190px;color:${ADVICE}`)+`<div class="tag t" style="left:778px;top:455px;background:${ADVICE}">No line of their own on a law list</div>`
  +seeds(188,526,26,13,17,7.5,[[N.caLaw,LAW]])+seeds(778,526,26,13,17,7.5,[[N.caAdvice,ADVICE]])
  +T('sm',778,746,534,`<b>I left out ${N.watchOnly} plants</b> only named on a watch list: high risk, but not invasive in ${N.stateName} now, says Cal-IPC, which keeps it.`,'font-size:27px')),
 'card-06':page(T('h',188,150,560,'Report a listing <b>in your own email.</b>','font-size:76px')
  +T('sm',188,350,560,'For a plant on a law list already in force, Bad Seed writes a draft with the plant, the list and the page. In California, Oregon and Washington it also fills in the state office’s email.<br><br>You change it and send it. Bad Seed never sends anything.')
  +crop('report',[0,CUT.report-6,328,size('report')[1]/3-CUT.report+6],868,132,444)),
 'card-07':page(T('h',188,125,1124,'Listings for regulated plants that leave open a state that bans the sale. <b>Two checks, kept apart.</b>','font-size:56px')
  +T('num',188,262,400,`${A.found} of ${A.of}`,'font-size:128px')+T('num',668,262,640,`${Q.found} of ${Q.of}`,'font-size:128px')
  +T('sm',188,370,470,`<b>First check: ${A.shops} shops, ${day(A.read)}</b><br>Claude, an AI, read the state rules`,'font-size:27px')+T('sm',668,370,644,`<b>Second check: ${Q.shops} other shops, ${day(Q.read)}</b><br>AI + rules, not checked by a person`,'font-size:27px')
  +seeds(188,454,18,14,20,7.5,[[A.found,GOLD],[A.of-A.found,DIM]])+seeds(668,454,30,14,20,7.5,[[Q.found,GOLD],[Q.of-Q.found,DIM]])
  +T('sm',188,652,475,`<b>${A.rate}%</b>, 95% range: ${A.range[0]} to ${A.range[1]}%<br><b>Widest, by plant: ${A.byPlant[0]} to ${A.byPlant[1]}%</b>`,'font-size:27px')+T('sm',668,652,644,`<b>${Q.rate}%</b>, 95% range: ${Q.range[0]} to ${Q.range[1]}%<br><b>Widest, by shop: ${Q.byShop[0]} to ${Q.byShop[1]}%</b>`,'font-size:27px')
  +T('sm',188,744,1124,`On pages that do list states, it’s ${A.listed.found} of ${A.listed.of} and ${Q.listed.found} of ${Q.listed.of}. ${Q.noStateList} of the ${Q.of} pages don’t say where they ship. I count those as no, so the real number could be higher. One shop gave ${Q.biggest.listings} of the ${Q.of} and ${['none','1','2'][Q.biggest.hits]} of the ${Q.found}. The second check wasn’t blind: I had saved all ${Q.found} pages two days before. In the first check, ${A.soldOut} of the ${A.found} were sold out. I placed no orders.`,'font-size:25px;line-height:1.28')),
 'card-08':page(T('h',188,125,1124,'Reading a shop title is the hard part.<br><b>Plain Claude does it better than my reader.</b>','font-size:60px')
  +[[FP,188,'Bad Seed’s paste box, no AI'],[FC,778,'Plain Claude, asked directly']].map(([s,l,what])=>T('sm',l,275,534,`<b>${what}</b>`,'font-size:31px')
   +seeds(l,332,25,13,18,8.2,[[s.right,GOLD],[s.variety,ADVICE2],[s.wrong,LAW],[s.cantTell,DIM]])
   +[[s.right,'right',GOLD],[s.variety,'wrong variety',ADVICE2],[s.wrong,'wrong',LAW],[s.cantTell,'can’t tell','#B4CBB6']].map(([n,w,c],i)=>T('num',l+[0,140,275,400][i],570,140,n,`font-size:84px;color:${c}`)+T('sm',l+[0,140,275,400][i]+2,648,[110,110,110,134][i],w,'font-size:25px;line-height:1.15')).join('')).join('')
  +T('sm',188,728,1124,`<b>${FP.rate}% right (95% range ${FP.range[0]} to ${FP.range[1]}) against ${FC.rate}% (${FC.range[0]} to ${FC.range[1]}).</b> Grouped by shop: ${FP.byShop[0]} to ${FP.byShop[1]}, and ${FC.byShop[0]} to ${FC.byShop[1]}. Both read the same ${FP.total} real titles from 8 shops on ${day(N.fresh.read)}. Half were picked because the plant is on a list. Code made the answer key from the scientific name each shop prints, and no botanist checked it.`,'font-size:26px')),
 'card-09':page(T('sm',188,135,1124,'I asked a plant scientist where and when to plant after cutting down a tree of heaven.',`color:${GOLD};font-weight:700;font-size:28px;white-space:nowrap`)
  +T('h',188,205,610,'“Tree of heaven does release some allelopathic compounds as a living tree, but if the tree is removed from the site, its impact (from any decomposing wood) will decrease.”','font-size:45px;line-height:1.12;font-stretch:88%;font-weight:700;text-wrap:pretty')
  +T('sm',188,590,600,'<b>Dr. Cynthia Huebner</b><br>Research Botanist, USDA Forest Service, Northern Research Station')
  +T('sm',188,738,600,`<b style="color:${GOLD}">What I changed:</b> the swap note for this tree now says to take the dead wood away first.`)
  +crop('note',[0,0,308,302],850,212,462,'border-radius:16px;height:469px;border-bottom:16px solid #F1EBD2')),
 'card-10':page(T('h',188,150,560,'It reads the page you have open. <b>It sends nothing.</b>','font-size:76px')
  +T('sm',188,430,540,'The check runs on your computer. It never opens other pages, clicks, or adds to a cart.')
  +T('sm',188,570,540,'It can’t see a page until you click its icon there. It has no standing access to any website.')
  +crop('popup',whole('popup'),800,240,512,'border-radius:20px')),
 'card-11':page(T('h',188,125,1124,`Listed plants I found for sale online,<br><b>with shipping to that state</b>`,'font-size:60px')
  +[...N.states].sort((a,b)=>b.found-a.found||b.low-a.low||a.name.localeCompare(b.name)).map((t,i)=>{const l=i<4?188:778,y=262+(i%4)*111;
    return T('sm',l,y,534,`<b>${t.name}: <span style="color:${GOLD}">${t.low<t.found?t.low+' to ':''}${t.found}</span> of ${t.of}</b>`,'font-size:31px;line-height:1.1')+seeds(l,y+42,44,8.6,12,3.5,[[t.low,GOLD],[t.found-t.low,'ring'],[t.of-t.found,DIM]]);}).join('')
  +T('sm',188,714,1124,`One seed is one plant on the state’s own list. A ring counts only on my reading of the rule. Same ${N.sellers} sellers for every state, read ${day(N.statesRead)}, so don’t add the states up. Some shops only name the states they won’t ship to. Without those, Wisconsin is ${N.named.Wisconsin} and Minnesota is ${N.named.Minnesota}. California’s ${N.states.find((t)=>t.name==='California').found} were all sold as seed, and I couldn’t settle whether its rule covers seed. ${N.nyLabel} of New York’s ${N.states.find((t)=>t.name==='New York').found} can be sold with a warning label, ${N.mnSpecial} of Minnesota’s ${N.states.find((t)=>t.name==='Minnesota').found} with extra rules. None of this shows a seller broke a law.`,'font-size:25px;line-height:1.28')),
 'card-12':page(T('h',188,125,560,'Every flag shows its list <b>and links the source.</b>','font-size:64px')
  +T('num',188,360,560,N.rows,'font-size:215px')
  +T('sm',188,560,520,`<b>list rows from ${N.lists} lists:</b> the federal noxious weed list, plus lists for ${N.places}`,'font-size:31px')
  +T('sm',188,730,520,`${N.plantLists} lists cover whole plants. ${N.seedLists} cover only weed seed in seed sold for planting. Most plant names come from USDA PLANTS.`,'font-size:27px')
  +crop('coverage',whole('coverage'),770,130,542)),
};
const only=process.env.ONLY?.split(',')??Object.keys(cards); for(const n of only) if(!cards[n]) throw new Error('no card called '+n);
const SHOTS=JSON.parse(fs.readFileSync(ROOT+'/raw5/shots.json','utf8')); 
const {execFileSync}=await import('node:child_process'), OTHER=/^(tests|docs)\/|^app\/audit\/page\.tsx$|^components\/method\/ScoreRanges\.tsx$|^lib\/second-check\.ts$/; // none of these is in a picture
const same=(c)=>c===N.commit||(!!c&&execFileSync('git',['-C',REPO,'diff','--name-only',c,'HEAD'],{encoding:'utf8'}).trim().split('\n').filter(Boolean).every((f)=>OTHER.test(f)));
if(!same(SHOTS.pages)) throw new Error('run live5.mjs: the pages were not checked at '+N.commit);
const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1500,height:1000}}); let bad=0;
for(const n of only){const html=cards[n], f=`${ROOT}/raw5/${n}.html`; fs.writeFileSync(f,html);
  for(const [,s] of html.matchAll(/raw5\/([a-z-]+)\.png/g)) if(!same(SHOTS[s])) throw new Error(`${n}: raw5/${s}.png is from ${SHOTS[s]??'an unknown version'}, the app is ${N.commit}. Run live5.mjs again.`);
  await p.goto('file://'+f,{waitUntil:'load'});
  const wrong=await p.evaluate(async()=>{const out=[]; const fonts=await Promise.all([document.fonts.load('800 40px Bric'),document.fonts.load('500 30px Hank')]); if(fonts.some((x)=>!x.length)) out.push('fonts missing');
    await Promise.all([...document.images].map((i)=>i.decode().catch(()=>out.push('picture missing '+i.src))));
    const r=[...document.querySelectorAll('.t')].map((e)=>{const g=document.createRange();g.selectNodeContents(e);let q=e.matches('.chip,.tag')?e.getBoundingClientRect():g.getBoundingClientRect();
      // a big number's line box is shorter than its digits: use the digits (cap height .73em, centred)
      if(e.matches('.num')){const s=parseFloat(getComputedStyle(e).fontSize),m=(q.top+q.bottom)/2;q=new DOMRect(q.x,m-s*.37,q.width,s*.74);} // letters are smaller than their line box: trim the empty room above and below headings, and a big digit's left gap
      if(e.matches('.h')){const s=parseFloat(getComputedStyle(e).fontSize);q=new DOMRect(q.x,q.y+s*.12,q.width,q.height-s*.24);} if(e.matches('.num')) q=new DOMRect(q.x+4,q.y,q.width-4,q.height);
      return {t:e.innerText.replace(/\s+/g,' ').slice(0,40),l:q.left,r:q.right,y:q.top,b:q.bottom};});
    for(const a of r) if(a.l<186||a.r>1313||a.y<124||a.b>876) out.push(`outside the safe middle: "${a.t}" ${[a.l,a.y,a.r,a.b].map(Math.round)}`);
    const pics=[...document.querySelectorAll('.shot,.seeds')].map((e)=>{const q=e.getBoundingClientRect();return {t:e.className,l:q.left,r:q.right,y:q.top,b:q.bottom};});
    for(const s of pics) if(s.b>876||s.y<100||s.r>1330) out.push(`picture out: ${s.t} ${[s.l,s.y,s.r,s.b].map(Math.round)}`);
    const all=[...r,...pics]; for(let i=0;i<r.length;i++) for(let j=i+1;j<all.length;j++){const a=r[i],c=all[j]; if(a.l<c.r-2&&c.l<a.r-2&&a.y<c.b-2&&c.y<a.b-2) out.push(`"${a.t}" runs into "${c.t}"`);}
    return out;});
  await p.screenshot({path:`${OUT}/${n}.png`}); if(wrong.length) bad=1; console.log(n,wrong.length?'\n  '+wrong.join('\n  '):'ok');
  if(n==='thumbnail') for(let q=92;;q-=4){if(q<50) throw new Error('thumbnail.jpg will not fit in 300 KB'); const j=await p.screenshot({type:'jpeg',quality:q}); if(j.length<300e3){fs.writeFileSync(OUT+'/thumbnail.jpg',j);break;}}
}
// contact sheet: everything in out5, in order
const names=Object.keys(cards).filter((n)=>fs.existsSync(`${OUT}/${n}.png`)); await p.setViewportSize({width:2000,height:Math.ceil(names.length/3)*444});
fs.writeFileSync(ROOT+'/raw5/sheet.html',`<style>*{margin:0}body{display:grid;grid-template-columns:repeat(3,660px);gap:8px 10px;background:#777}img{display:block;width:660px;height:440px}</style>`+names.map((n)=>`<img src="file://${OUT}/${n}.png">`).join(''));
await p.goto('file://'+ROOT+'/raw5/sheet.html',{waitUntil:'load'}); await p.screenshot({path:OUT+'/contact-sheet.jpg',type:'jpeg',quality:86}); await b.close(); process.exitCode=bad;
