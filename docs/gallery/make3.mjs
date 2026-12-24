// The Devpost gallery, Dec 23 2026 set:  REPO=<app folder> node scripts/make3.mjs  -> out3/thumbnail.png/.jpg, card-01..12.png (1500x1000), contact-sheet.jpg
// Some cards only: ONLY=card-04,card-07    Pictures: raw3/ (live3.mjs). Numbers: numbers.mjs. Never type a number here.
// Every run measures the text: anything outside Devpost's safe middle (x 188-1312, y 125-875) or running into other text stops the script.
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path';
import { numbers, ROOT, REPO } from './numbers.mjs';
const { chromium }=createRequire(path.join(process.env.PW??path.resolve(ROOT,'../../../CodeTheCure'),'package.json'))('playwright');
const N=await numbers(), A=N.audit, OUT=ROOT+(process.env.HEAD==='B'?'/out3/option-b':'/out3'); fs.mkdirSync(OUT,{recursive:true});
const F=(n)=>'file://'+ROOT+'/fonts/'+n, R=(n)=>'file://'+ROOT+'/raw3/'+n+'.png';
const size=(n)=>{const b=fs.readFileSync(`${ROOT}/raw3/${n}.png`);return [b.readUInt32BE(16),b.readUInt32BE(20)];};
const CUT=JSON.parse(fs.readFileSync(ROOT+'/raw3/cuts.json','utf8'));
const readOn=new Date(A.read+'T12:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
// The headline. A counts every plant on any list. B leaves out the plants that are only on Cal-IPC's watch list. HEAD=B node scripts/make3.mjs (captions3.mjs takes HEAD too)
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
.seeds{position:absolute;display:grid}.seeds i{display:block;border-radius:55% 45% 50% 50%/62% 58% 42% 38%}
`;
const page=(body,cls='',bg='<div class=glow></div>')=>`<!doctype html><meta charset=utf-8><style>${CSS}</style><body class="${cls}">${cls?'':bg}${body}`;
const T=(cls,l,t,w,html,st='')=>`<div class="${cls} t" style="left:${l}px;top:${t}px;width:${w}px;${st}">${html}</div>`;
// a part of a picture. x,y,w,h = the part, in page pixels (pictures are taken at 3x); drawn W wide at l,t
const crop=(f,[x,y,w,h],l,t,W,st='border-radius:20px')=>{const k=W/w,[pw]=size(f);return `<div class=shot style="left:${l}px;top:${t}px;width:${W}px;height:${h*k}px;${st}"><img src="${R(f)}" style="width:${pw/3*k}px;left:${-x*k}px;top:${-y*k}px"></div>`;};
const whole=(f)=>{const [w,h]=size(f);return [0,0,w/3,h/3];};
// n seeds; colors = [[count,color],...]
const seeds=(l,t,cols,w,h,gap,colors)=>{let i=0;return `<div class=seeds style="left:${l}px;top:${t}px;grid-template-columns:repeat(${cols},${w}px);gap:${gap}px">`+colors.map(([n,c])=>Array.from({length:n},()=>`<i style="width:${w}px;height:${h}px;background:${c};transform:rotate(${((i++*47)%64)-32}deg)"></i>`).join('')).join('')+'</div>';};
const LAW='#FF5A36', ADVICE='#F0D27A', GOLD='#F2C230', DIM='#2C7A52', PAPER='#F1EBD2';
const name=(l,t)=>`<div class="chip t" style="left:${l}px;top:${t}px"><div class=dot></div>Bad Seed</div>`;
const cards={
 thumbnail:page(crop('thumbshop',[372,0,448,620],756,136,524,'border-radius:26px;transform:rotate(-3deg)')
  +T('num',184,150,560,HEAD.n,'font-size:380px')
  +T('h',190,478,540,`${HEAD.short}<br><b>Is one in your cart?</b>`,'font-size:60px')+name(190,790)),
 'card-01':page(`<img src="file://${REPO}/public/clips/pod.webp" style="position:absolute;left:700px;top:130px;width:880px">`
  +T('num',182,140,700,HEAD.n)
  +T('h',192,492,1110,`${HEAD.long}<br><b>Is one in your cart?</b>`,'font-size:88px;line-height:1')+name(192,800),'gold'),
 'card-02':page(T('h',188,125,1124,'The answer shows up on the shop page, <b>next to the plant.</b>','font-size:64px')+crop('shop',whole('shop'),188,275,1124)),
 'card-03':page(T('h',188,125,1124,'Same tree for sale. Pick Pennsylvania <b>and it quotes the sale ban.</b>','font-size:64px')
  +crop('card-ca',[0,0,360,CUT['card-ca']+5],188,288,526)+crop('card-pa',[0,0,360,CUT['card-pa']+5],786,288,526)
  +T('sm',188,785,1124,'California also bars selling it as nursery stock (3 CCR 3060.3). My card doesn’t quote that rule yet. The demo shop is made up.')),
 'card-04':page(T('h',188,125,1124,'Click Fix my cart and a listed plant is swapped <b>for a native one, when I have one.</b>','font-size:64px')
  +crop('fixcart',whole('fixcart'),188,285,940)+T('sm',188,762,1124,'If I have no swap, I take the plant out and say so. “Native” means USDA lists the plant as native to your state. You copy the new list; Bad Seed never touches the shop’s cart.')),
 'card-05':page(T('h',188,125,1124,`Some of the ${N.plants} are on a law list. <b>Some are only advice.</b> I keep them apart.`,'font-size:64px')
  +T('num',184,290,400,N.caLaw,`font-size:190px;color:${LAW}`)+`<div class="tag t" style="left:188px;top:455px;background:${LAW}">On a noxious weed list, which is law</div>`
  +T('num',774,290,400,N.caAdvice,`font-size:190px;color:${ADVICE}`)+`<div class="tag t" style="left:778px;top:455px;background:${ADVICE}">On advice lists, not a noxious weed law</div>`
  +seeds(188,526,26,13,17,7.5,[[N.caLaw,LAW]])+seeds(778,526,26,13,17,7.5,[[N.caAdvice-N.watchOnly,ADVICE],[N.watchOnly,'#8C8B55']])
  +T('sm',778,808,534,`The ${N.watchOnly} darker seeds are only on a watch list: high risk, but not invasive in ${N.stateName} yet.`,'font-size:25px;line-height:1.25')),
 'card-06':page(T('h',188,150,560,'Report a listing <b>in your own email.</b>','font-size:76px')
  +T('sm',188,350,560,'For a plant on a law list already in force, Bad Seed writes a draft with the plant, the list and the page. In California, Oregon and Washington it also fills in the state office’s email.<br><br>You change it and send it. Bad Seed never sends anything.')
  +crop('report',[0,CUT.report-6,328,size('report')[1]/3-CUT.report+6],868,132,444)),
 'card-07':page(T('num',182,140,900,`${A.found} of ${A.of}`,'font-size:250px')
  +T('h',188,352,1124,'listings leave open a state that bans selling the plant','font-size:60px')
  +T('sm',188,462,520,`<b>One shop: ${A.top.found} of ${A.top.of}</b>`)+seeds(188,520,13,24,32,14,[[A.top.found,GOLD],[A.top.of-A.top.found,DIM]])
  +T('sm',778,462,534,`<b>The other ${A.rest.shops} shops: ${A.rest.found} of ${A.rest.of}</b>`)+seeds(778,520,13,24,32,14,[[A.rest.found,GOLD],[A.rest.of-A.rest.found,DIM]])
  +T('sm',188,690,1124,`I read ${A.shops} online plant shops on ${readOn} and kept the ${A.of} listings whose page names a regulated plant. The ${A.found} are at ${A.atShops} of the ${A.shops} shops. ${A.soldOut} of the ${A.found} were sold out that day. I placed no order, so this shows what the pages allow, not what was delivered.`,'font-size:28px')),
 'card-08':page(T('h',188,125,1124,'Reading a shop title is the hard part. <b>I tested it, and here’s the score.</b>','font-size:64px')
  +[[N.realTitles,188,'real shop titles'],[N.madeUpTitles,778,'made-up titles']].map(([s,l,what])=>T('sm',l,285,534,`<b>${s.total} ${what}</b>`,'font-size:32px')
   +seeds(l,342,20,16,22,10.4,[[s.right,GOLD],[s.wrong,LAW],[s.cantTell,DIM]])
   +[[s.right,'right',GOLD],[s.wrong,'wrong',LAW],[s.cantTell,'can’t tell','#B4CBB6']].map(([n,w,c],i)=>T('num',l+[0,170,330][i],545,170,n,`font-size:120px;color:${c}`)+T('sm',l+[0,170,330][i]+2,652,190,w)).join('')).join('')
  +T('sm',188,728,1124,`This is the paste box’s reader. On the real titles, ${N.realTitles.missed} of the ${N.realTitles.cantTell} “can’t tell” were plants it missed. Half the real ones were picked because the shop’s text names a listed plant. I ran them once, before my latest list fixes, and an AI wrote those answers. The made-up set isn’t a clean test: I’d seen another reader’s mistakes on it.`,'font-size:26px')),
 'card-09':page(T('sm',188,135,1124,'I asked a plant scientist where and when to plant after cutting down a tree of heaven.',`color:${GOLD};font-weight:700;font-size:28px;white-space:nowrap`)
  +T('h',188,205,610,'“Tree of heaven does release some allelopathic compounds as a living tree, but if the tree is removed from the site, its impact (from any decomposing wood) will decrease.”','font-size:45px;line-height:1.12;font-stretch:88%;font-weight:700;text-wrap:pretty')
  +T('sm',188,590,600,'<b>Dr. Cynthia Huebner</b><br>Research Botanist, USDA Forest Service, Northern Research Station')
  +T('sm',188,738,600,`<b style="color:${GOLD}">What I changed:</b> the swap note for this tree now says to take the dead wood away first.`)
  +crop('note',[0,0,308,302],850,212,462,'border-radius:16px;height:469px;border-bottom:16px solid #F1EBD2')),
 'card-10':page(T('h',188,150,560,'It reads the page you have open. <b>It sends nothing.</b>','font-size:76px')
  +T('sm',188,430,540,'The check runs on your computer. It never opens other pages, clicks, or adds to a cart.')
  +T('sm',188,570,540,'It can’t see a page until you click its icon there. It has no standing access to any website.')
  +crop('popup',whole('popup'),800,240,512,'border-radius:20px')),
 'card-11':page(T('h',188,125,1124,'How this differs from RISCC’s state viewer','font-size:64px')
  +[['','RISCC’s viewer','Bad Seed'],['Where it works','On its own site. You pick a plant or a state.','On the shop page you have open.'],
    ['What you see','All the places for one plant, or all the plants for one place.','One state at a time: yours.'],
    ['Which lists','Regulated plant lists.','Law lists, plus advice lists, kept apart.'],
    ['The state’s own words','In a sheet the viewer links.',`In the card, when I have a sales line (${N.saleBanStates} states).`],
    ['After you look','Download the list as a CSV or TXT file.','A native swap, when I have one, and a report draft.']]
   .map(([a,r,m],i)=>{const y=i?282+(i-1)*118:222;return (i?`<div style="position:absolute;left:164px;top:${y-14}px;width:1172px;height:106px;border-radius:14px;background:${i%2?'#E6DDBC':'transparent'}"></div>`:'')
    +(a?T('sm',188,y,250,a,'color:#14180F;font-weight:700;font-size:27px'):'')+T('sm',455,y,390,r,`color:#14180F;font-size:27px;${i?'':'font-weight:700'}`)+T('sm',880,y,432,m,`color:#14180F;font-size:27px;font-weight:${i?600:700}`);}).join(''),'paper'),
 'card-12':page(T('h',188,125,560,'Every flag shows its list <b>and links the source.</b>','font-size:64px')
  +T('num',184,360,560,N.rows,'font-size:215px')
  +T('sm',188,560,520,`<b>list rows from ${N.lists} lists:</b> the federal noxious weed list, plus lists for ${N.places}`,'font-size:31px')
  +T('sm',188,730,520,`${N.plantLists} lists cover whole plants. ${N.seedLists} cover only weed seed in seed sold for planting. Plant names come from USDA PLANTS.`,'font-size:27px')
  +crop('coverage',whole('coverage'),770,130,542)),
};
const only=process.env.ONLY?.split(',')??Object.keys(cards); for(const n of only) if(!cards[n]) throw new Error('no card called '+n);
const SHOTS=JSON.parse(fs.readFileSync(ROOT+'/raw3/shots.json','utf8')); if(SHOTS.pages!==N.commit) throw new Error('run live3.mjs: the pages were not checked at '+N.commit);
const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1500,height:1000}}); let bad=0;
for(const n of only){const html=cards[n], f=`${ROOT}/raw3/${n}.html`; fs.writeFileSync(f,html);
  for(const [,s] of html.matchAll(/raw3\/([a-z-]+)\.png/g)) if(SHOTS[s]!==N.commit) throw new Error(`${n}: raw3/${s}.png is from ${SHOTS[s]??'an unknown version'}, the app is ${N.commit}. Run live3.mjs again.`);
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
// contact sheet: everything in out3, in order
const names=Object.keys(cards).filter((n)=>fs.existsSync(`${OUT}/${n}.png`)); await p.setViewportSize({width:2000,height:Math.ceil(names.length/3)*444});
fs.writeFileSync(ROOT+'/raw3/sheet.html',`<style>*{margin:0}body{display:grid;grid-template-columns:repeat(3,660px);gap:8px 10px;background:#777}img{display:block;width:660px;height:440px}</style>`+names.map((n)=>`<img src="file://${OUT}/${n}.png">`).join(''));
await p.goto('file://'+ROOT+'/raw3/sheet.html',{waitUntil:'load'}); await p.screenshot({path:OUT+'/contact-sheet.jpg',type:'jpeg',quality:86}); await b.close(); process.exitCode=bad;
