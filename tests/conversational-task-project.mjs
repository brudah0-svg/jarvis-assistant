import vm from 'node:vm';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const html=fs.readFileSync(new URL('../cloudflare/ui/command-v4-unified.html',import.meta.url),'utf8');
const source=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(s=>s.includes('parseJarvisCoreCommand'));
new vm.Script(source);
const projects=[{id:'a',name:'Casa',status:'active'},{id:'b',name:'Officina',status:'active'}];
const writes=[], menu={value:''};
const c=vm.createContext({pendingVoiceAction:null,dialogueActive:true,state:{availability:{tasks:true,projects:true},tasks:[],projects},$:()=>menu,loadAll:async()=>{},post:async(path,data)=>{assert.equal(path,'/api/tasks');writes.push(data);return {task:{id:'1'}}}});
vm.runInContext(source.slice(source.indexOf('function normalizePersonalRequest'),source.indexOf('function showSitePreviewInChat'))+source.slice(source.indexOf('async function runJarvisCoreCommand'),source.indexOf("$('chatForm').onsubmit=async")),c);
const run=text=>c.runJarvisCoreCommand(c.parseJarvisCoreCommand(text));
const start=()=>run('Aggiungi alla mia lista chiamare Marco');
for(const choice of ['Officina','il secondo','2']){
 assert.match(await start(),/1. Casa, 2. Officina/);
 assert.match(await run(choice),/Confermi/);assert.equal(writes.length,0);
 await run('Sì');assert.equal(writes.length,1);assert.equal(writes.pop().project_id,'b');
}
await start();assert.match(await run('7'),/1. Casa/);await run('annulla');assert.equal(writes.length,0);
await start();assert.equal(c.parseJarvisCoreCommand('Sì'),null);assert.equal(writes.length,0);
await start();await run('Casa');menu.value='b';assert.match(await run('Sì'),/cambiato/);assert.equal(writes.length,0);menu.value='';
await start();c.pendingVoiceAction.expiresAt=0;assert.equal(c.parseJarvisCoreCommand('Casa'),null);
await start();await run('Officina');projects.pop();assert.match(await run('Sì'),/non valido/);assert.equal(writes.length,0);
assert.match(await start(),/Confermi/);
console.log('Project choice, confirmation, cancellation, expiry, changed selection, archived project and single project passed');
