import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {createProfile,exportProfile,prepareSession} from '../journey/profile/profile.mjs';

test('Journey dependency graph stays inside its own modules, no browser/legacy storage or network clients',()=>{
 const base=new URL('../',import.meta.url);
 const walk=dir=>readdirSync(new URL(dir,base),{withFileTypes:true}).flatMap(f=>f.isDirectory()?walk(dir+'/'+f.name):[dir+'/'+f.name]);
 const files=walk('journey').filter(f=>f.endsWith('.mjs'));
 const html=readFileSync(new URL('journey.html',base),'utf8');
 assert.match(html,/rel="manifest" href="\.\/kotoba\.webmanifest"/);
 assert.match(html,/src="\.\/journey\/ui\/app\.mjs"/);
 assert.doesNotMatch(html,/<iframe|service-worker|firebase|<script(?![^>]*journey\/ui\/app)/i);
 for(const file of files){
  const source=readFileSync(new URL(file,base),'utf8');
  assert.doesNotMatch(source,/\b(?:localStorage|sessionStorage|indexedDB|firebase|Storage\.prototype|fetch|XMLHttpRequest|sendBeacon|serviceWorker|WebSocket)\b/,file);
  for(const [,target] of source.matchAll(/\bfrom\s+['"]([^'"]+)['"]/g)){
   assert.ok(target.startsWith('.'),target);
   assert.ok(resolve('/repo',file,'..',target).startsWith('/repo/journey/'),target);
  }
 }
});

test('simulated DOM: navigation, locale, preparation, import refusal/consent, and resume with exact ID',async()=>{
 class FakeNode{
  constructor(tag,text=''){this.tag=tag;this.text=text;this.children=[];this.attrs={};this.handlers={};this.disabled=false;this.checked=false;}
  setAttribute(k,v){this.attrs[k]=v;if(k==='disabled')this.disabled=true;if(k==='checked')this.checked=true;}
  append(...nodes){this.children.push(...nodes);}
  replaceChildren(...nodes){this.children=nodes;}
  get textContent(){return this.text+this.children.map(n=>typeof n==='string'?n:n.textContent).join('');}
  set textContent(v){this.text=v;this.children=[];}
  addEventListener(type,fn){this.handlers[type]=fn;}
  contains(n){return this===n||this.children.some(x=>x instanceof FakeNode&&x.contains(n));}
  focus(){}
  remove(){}
  click(){}
  find(predicate){if(predicate(this))return this;for(const child of this.children){if(child instanceof FakeNode){const found=child.find(predicate);if(found)return found;}}return null;}
 }
 const saved=Object.fromEntries(['document','window','Node','location','history','localStorage','indexedDB'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
 const root=new FakeNode('div'),skip=new FakeNode('a'),body=new FakeNode('body');root.setAttribute('id','journey-app');skip.setAttribute('id','skip-link');body.append(root,skip);
 const id=key=>body.find(n=>n.attrs.id===key);
 const handlers={},storageCalls=[];
 const location={hash:'#home'};
 const document={documentElement:{},body,querySelector:s=>id(s.slice(1)),getElementById:id,createElement:t=>new FakeNode(t),createTextNode:t=>new FakeNode('#text',t)};
 Object.assign(globalThis,{Node:FakeNode,document,window:{addEventListener:(k,fn)=>handlers[k]=fn,scrollTo(){}},location,history:{replaceState:(_,__,hash)=>{location.hash=hash}}});
 for(const key of ['localStorage','indexedDB'])Object.defineProperty(globalThis,key,{configurable:true,get(){storageCalls.push(key);throw Error('Legacy access');}});
 const goto=route=>{location.hash='#'+route;handlers.hashchange();};
 const change=(key,value)=>id(key).handlers.change({target:{value,checked:value}});
 const text=()=>root.textContent;
 try{
  await import('../journey/ui/app.mjs');
  assert.match(text(),/Dein neuer Lernweg/);assert.match(text(),/Noch nicht erhoben/);
  goto('placement');assert.match(text(),/Kurze Einstufung/);
  const start=root.find(n=>n.attrs['data-variant']==='detailed');start.handlers.click();handlers.hashchange();
  assert.match(text(),/Placement-Session/);assert.match(text(),/Läuft/);
  const sessionId=root.find(n=>n.className==='mono').textContent;
  const firstQuestion=id('item-prompt').textContent;assert.ok(root.find(n=>n.tag==='form'));
  const answer=root.find(n=>n.attrs.name==='answer');answer.handlers.change();
  const form=root.find(n=>n.tag==='form');form.handlers.submit({preventDefault(){}});assert.match(text(),/1 Aufgaben bearbeitet/);
  assert.notEqual(id('item-prompt').textContent,firstQuestion);
  id('toggle-session').handlers.click();assert.match(text(),/Pausiert/);
  goto('settings');change('ui-language','en');assert.match(text(),/Settings/);assert.equal(document.documentElement.lang,'en');
  change('answer-language','en');change('adventure-visible',false);assert.equal(root.find(n=>n.attrs.href==='#adventure'),null);
  goto('adventure');assert.equal(location.hash,'#home');assert.match(text(),/Your new learning journey/);
  goto('session');assert.match(text(),/Paused/);assert.equal(root.find(n=>n.className==='mono').textContent,sessionId);
  id('toggle-session').handlers.click();assert.match(text(),/In progress/);
  goto('settings');
  const load=async file=>id('profile-file').handlers.change({target:{files:[{size:file.length,text:async()=>file}]}});
  await load('{"legacy":true}');assert.match(text(),/not a valid Journey profile/);assert.equal(id('accept-import'),null);
  let p=createProfile();p=prepareSession(p,'quick');const importedId=p.activeSession.sessionId;
  await load(exportProfile(p));assert.equal(id('accept-import').disabled,true);assert.match(text(),/Different profile ID/);
  id('import-consent').handlers.change({target:{checked:true}});assert.equal(id('accept-import').disabled,false);
  id('accept-import').handlers.click();assert.equal(document.documentElement.lang,'de');assert.match(text(),new RegExp(p.profileId));
  goto('session');assert.equal(root.find(n=>n.className==='mono').textContent,importedId);
  id('end-session').handlers.click();assert.ok(id('confirm-end'));id('cancel-end').handlers.click();assert.ok(id('end-session'));
  id('end-session').handlers.click();id('confirm-end').handlers.click();handlers.hashchange();assert.match(text(),/Dein Einstufungsergebnis/);
  assert.match(text(),/Aufgaben und Modelle des letzten Tests/);
  goto('learn');assert.match(text(),/Über Bücher sprechen/);id('start-unit').handlers.click();handlers.hashchange();assert.match(text(),/Lernziele und Beispiele/);
  id('begin-learning').handlers.click();id('dont-know').handlers.click();assert.match(text(),/Rückmeldung/);id('learning-next').handlers.click();
  let n=0;while(location.hash==='#session'&&n++<100){if(id('learning-next'))id('learning-next').handlers.click();else id('skip-question').handlers.click();}
  handlers.hashchange();assert.equal(location.hash,'#progress');assert.match(text(),/Unit durchlaufen/);
  goto('practice');assert.match(text(),/Derzeit keine fälligen Journey-Reviews/);assert.deepEqual(storageCalls,[]);
 }finally{
  for(const [key,descriptor] of Object.entries(saved)){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];}
 }
});
