import {registerHooks} from 'node:module'; import {existsSync} from 'node:fs'; import {fileURLToPath} from 'node:url';
registerHooks({resolve(s,c,n){ if(s.startsWith('./')&&!/\.\w+$/.test(s)&&c.parentURL){const u=new URL(s+'.ts',c.parentURL); if(existsSync(fileURLToPath(u))) return {url:u.href,shortCircuit:true,format:'module-typescript'}} 
 if(s.endsWith('.json')){const u=new URL(s,c.parentURL);return {url:u.href,shortCircuit:true,format:'json',importAttributes:{type:'json'}}} return n(s,c)}});
