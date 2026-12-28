/** node cards.mjs <open|test|end> <seconds> : draws a card frame by frame (exact, no dropped frames) → clips/card-<id>.mp4 */
import {createRequire} from "node:module";import {readFileSync,writeFileSync} from "node:fs";import {spawn} from "node:child_process";import {once} from "node:events";
const {chromium}=createRequire(process.env.HOME+"/Hackathons/CodeTheCure/package.json")("playwright");
const [id,len,only]=process.argv.slice(2);const D=process.env.HOME+"/Hackathons/_data/cracklehacks/video/v6/";
writeFileSync(D+"tmp/cards-"+id+".html",readFileSync(new URL("cards.html",import.meta.url),"utf8").replaceAll("FONTS","file://"+process.env.HOME+"/Hackathons/_worktrees/badseed--reader-fix/public/design/fonts"));
const b=await chromium.launch({args:["--mute-audio"]});const p=await b.newPage({viewport:{width:1920,height:1080}});await p.goto("file://"+D+"tmp/cards-"+id+".html");
await p.evaluate(async id=>{document.getElementById(id).classList.add("on");await document.fonts.load("800 40px B");await document.fonts.load("500 40px H");await document.fonts.ready;document.getAnimations().forEach(a=>a.pause())},id);
const seek=t=>p.evaluate(t=>document.getAnimations().forEach(a=>{a.currentTime=t*1000}),t);
if(only){for(const t of only.split(",")){await seek(+t);await p.screenshot({path:D+`tmp/look-${id}-${t}.jpg`,type:"jpeg"})}await b.close();process.exit()}
const ff=spawn("ffmpeg",["-y","-loglevel","error","-f","image2pipe","-framerate","30","-c:v","mjpeg","-i","-","-threads","2","-c:v","libx264","-preset","medium","-crf","14","-pix_fmt","yuv420p",D+`clips/card-${id}.mp4`],{stdio:["pipe","inherit","inherit"]});
const N=Math.round(len*30);for(let i=0;i<N;i++){await seek(i/30);if(!ff.stdin.write(await p.screenshot({type:"jpeg",quality:95})))await once(ff.stdin,"drain")}
ff.stdin.end();await once(ff,"close");await b.close();console.log(id,N,"frames");
