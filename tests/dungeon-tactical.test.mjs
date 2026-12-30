import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {CARDS,STARTER,DRAFT,FOES,createExpedition,playCard,canPlay,intent,endTurn,continueExpedition,abandon} from '../dungeon-tactical-engine.mjs';
import {QUESTIONS,currentQuestion,requestQuestion,submitQuestion} from '../dungeon-tactical-language.mjs';
import {renderCombat} from '../dungeon-tactical-view.mjs';
const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const src=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const inventory=s=>[...s.hand,...s.draw,...s.discard].sort();
function setup(mode='tactical',hand=['strike','ward','overcharge','expose','riposte']){
 const s=createExpedition(mode,rng(1));s.hand=hand;s.draw=[];s.discard=[];s.deck=[...hand];return s;
}
test('real hand/draw/discard, legal energy, reshuffle, status and telegraphed turns',()=>{
 const s=setup();const initial=structuredClone(s);
 let a=playCard(s,3);assert.equal(a.enemy.hp,FOES[0].hp-4);assert.equal(a.enemy.vulnerable,2);
 a=playCard(a,0);assert.equal(a.enemy.hp,FOES[0].hp-16);assert.equal(a.enemy.vulnerable,1);
 a=playCard(a,0);assert.equal(a.shield,9);assert.equal(a.energy,0);
 assert.equal(playCard(a,0),a);assert.equal(playCard(a,-1),a);
 assert.deepEqual(inventory(a),[...s.deck].sort());assert.deepEqual(s,initial);
 let b=endTurn(a,rng(3));assert.equal(b.hp,60-5);assert.equal(b.energy,3);assert.equal(b.shield,0);assert.equal(b.round,2);assert.equal(b.hand.length,5);assert.equal(intent(b).block,7);
 assert.deepEqual(inventory(b),[...s.deck].sort());
});
test('weak reduces a real incoming attack and shield expires; shield protects enemy',()=>{
 let s=setup('tactical',['suppress','strike','ward']);s=playCard(s,0);assert.equal(s.enemy.weak,1);
 s=playCard(s,1);s=endTurn(s,rng(1));assert.equal(s.hp,59);assert.equal(s.enemy.weak,0);
 s=endTurn(s,rng(2));assert.equal(s.enemy.shield,7);
 const i=s.hand.indexOf('strike');const hp=s.enemy.hp;s=playCard(s,i);assert.equal(s.enemy.hp,hp-1);assert.equal(s.enemy.shield,0);
});
test('actual two encounters can be won without language; deck draft and no-draft work',()=>{
 // Deterministic greedy policy, not a balance claim. No question actions anywhere.
 const random=rng(4);let s=createExpedition('tactical',random),drafted=false;
 for(let i=0;i<200&&['battle','draft'].includes(s.phase);i++){
  if(s.phase==='draft'){assert.equal(s.encounter,0);assert.equal(s.deck.length,STARTER.length);assert.equal(continueExpedition(s,'unknown'),s);const skipped=continueExpedition(s,null,random);assert.equal(skipped.deck.length,STARTER.length);s=continueExpedition(s,'arc',random);drafted=true;assert.equal(s.deck.length,STARTER.length+1);continue;}
  const need=Math.max(0,(intent(s).attack||0)-(s.enemy.weak?4:0)-s.shield);
  const choices=s.hand.map((id,i)=>({i,c:CARDS[id]})).filter(({i})=>canPlay(s,i));
  const lethal=choices.find(({c})=>Math.floor((c.damage||0)*(s.enemy.vulnerable?1.5:1))>=s.enemy.hp+s.enemy.shield);
  const score=({c})=>((c.damage||0)+Math.min(need,c.block||0)*1.15+(c.vulnerable?3:0)+(c.weak&&need?3:0))/c.cost;
  choices.sort((a,b)=>score(b)-score(a));const selected=lethal||choices[0];
  s=selected&&((selected.c.damage||0)>0||need>0)?playCard(s,selected.i,random):endTurn(s,random);
  assert.deepEqual(inventory(s),[...s.deck].sort());
 }
 assert.equal(s.phase,'victory');assert(drafted);assert.equal(s.rewarded.length,0);assert.equal(s.seen.length,0);
});
test('Language route completes two real encounters with charged cards and basic actions',()=>{
 const random=rng(4);let s=createExpedition('language',random),charged=0;
 for(let i=0;i<200&&['battle','draft'].includes(s.phase);i++){
  if(s.phase==='draft'){s=continueExpedition(s,'arc',random);continue;}
  if(s.hand.some(id=>CARDS[id].charged)&&!s.questionUsed){s=requestQuestion(s);if(currentQuestion(s))s=submitQuestion(s,currentQuestion(s).accepted[0]);}
  const need=Math.max(0,(intent(s).attack||0)-(s.enemy.weak?4:0)-s.shield);
  const choices=s.hand.map((id,i)=>({i,c:CARDS[id]})).filter(({i})=>canPlay(s,i));
  const lethal=choices.find(({c})=>Math.floor((c.damage||0)*(s.enemy.vulnerable?1.5:1))>=s.enemy.hp+s.enemy.shield);
  const score=({c})=>((c.damage||0)+Math.min(need,c.block||0)*1.15+(c.vulnerable?3:0)+(c.weak&&need?3:0))/c.cost;
  choices.sort((a,b)=>score(b)-score(a));const selected=lethal||choices[0];
  if(selected&&((selected.c.damage||0)>0||need>0)){if(selected.c.charged)charged++;s=playCard(s,selected.i,random);}else s=endTurn(s,random);
 }
 assert.equal(s.phase,'victory');assert(charged>0);assert(s.rewarded.length>0);
});
test('real defeat and exit are only run outcomes; fresh run has original deck',()=>{
 let s=createExpedition('tactical',rng(2));for(let i=0;i<20&&s.phase==='battle';i++)s=endTurn(s,rng(i));
 assert.equal(s.phase,'defeat');assert.equal(s.hp,0);assert.equal(endTurn(s),s);assert.equal(playCard(s,0),s);assert.match(renderCombat(s),/Nothing permanent is lost/);
 const fresh=createExpedition('tactical',rng(2));assert.equal(fresh.hp,60);assert.deepEqual(fresh.deck,STARTER);assert.equal(abandon(fresh).phase,'ended');
});
test('optional unique boosts, later retry with feedback and no HP/energy loss',()=>{
 assert(QUESTIONS.length>=8);assert(QUESTIONS.some(q=>q.kind==='reading'));assert(QUESTIONS.some(q=>q.kind==='meaning'));assert(QUESTIONS.some(q=>q.kind==='production'));
 let s=setup();const start=s;s=requestQuestion(s);const missed=currentQuestion(s);assert(missed);
 s=submitQuestion(s,'unrelated');assert.equal(s.hp,start.hp);assert.equal(s.energy,start.energy);assert(!s.boost);assert.equal(s.feedback.model,missed.model);assert.equal(requestQuestion(s),s);
 for(let i=0;i<2;i++){s=endTurn(s,rng(i));s=requestQuestion(s);assert.notEqual(s.question,missed.id);s=submitQuestion(s,currentQuestion(s).accepted[0]);assert(s.boost);assert.equal(requestQuestion(s),s);}
 s=endTurn(s,rng(2));s=requestQuestion(s);assert.equal(s.question,missed.id);s=submitQuestion(s,missed.accepted[0]);assert(s.boost);assert.equal(s.rewarded.filter(x=>x===missed.id).length,1);
 s.hand=['strike','strike'];let before=s.enemy.hp;s=playCard(s,0);assert.equal(s.enemy.hp,before-14);assert(!s.boost);assert.equal(requestQuestion(s),s);before=s.enemy.hp;s=playCard(s,0);assert.equal(s.enemy.hp,before-8);
});
test('Language Combat is different: charge required and consumed, basic cards and end turn always legal',()=>{
 let s=setup('language',['overcharge','strike','ward','arc']);
 assert(!canPlay(s,0));assert(canPlay(s,1));assert.equal(playCard(s,0),s);
 s=requestQuestion(s);s=submitQuestion(s,currentQuestion(s).accepted[0]);assert(s.charge);assert(!s.boost);assert(canPlay(s,0));
 s=playCard(s,0);assert(!s.charge);assert(!canPlay(s,2));assert.equal(s.enemy.hp,FOES[0].hp-19);
 const next=endTurn(s,rng(2));assert.equal(next.phase,'battle');assert(!next.questionUsed);
 let skipped=requestQuestion(next);skipped=submitQuestion(skipped,'',true);assert(!skipped.charge);assert.equal(skipped.hp,next.hp);assert.equal(skipped.energy,next.energy);assert(skipped.feedback.skip);
});
test('Classic engine real direct hit, both directions, saved run and records stay intact in isolated fake storage',()=>{
 const fixture={version:1,meta:{shards:4,gold:81,xp:7,level:3,wins:2,runs:6,bestFloor:3,perks:{heart:1,strike:0},training:{heart:0,strike:0},equipment:{blade:1,ward:1,focus:1,hourglass:0},trainingPoints:1,settings:{answerMode:'typed',autoKana:true},history:[{id:'old-run',won:true}]},run:null,weak:{old:3}};
 let raw=JSON.stringify(fixture),writes=0;
 const win={};const context={window:win,localStorage:{getItem:k=>{assert.equal(k,'kotobaQuestDungeonV1');return raw;},setItem:(k,v)=>{assert.equal(k,'kotobaQuestDungeonV1');raw=v;writes++;}}};
 vm.runInNewContext(src('dungeon-engine.js'),context);const e=win.KotobaDungeonEngine;assert.equal(writes,0);assert.equal(e.snapshot().meta.gold,81);assert.equal(e.snapshot().meta.history[0].id,'old-run');
 const deck=[{id:'1',word:'読む',reading:'よむ',meanings:['lesen'],stage:2},{id:'2',word:'飲む',reading:'のむ',meanings:['trinken'],stage:3},{id:'3',word:'書く',reading:'かく',meanings:['schreiben'],stage:5}];
 e.setDeck(deck);for(const type of ['jpMeaning','deJapanese']){const q=e.getQuestion(deck[0],type);assert.equal(q.type,type);assert(e._test.isCorrect(q,type==='jpMeaning'?'lesen':'よむ'));}
 assert(e.start({source:'core'}));const r=e.snapshot().run;const result=e.answer(r.question.correct);assert(result.correct);assert(result.damage>0);assert.equal(e.snapshot().run.enemy.hp,Math.max(0,r.enemy.hp-result.damage));assert.equal(e.snapshot().meta.history[0].id,'old-run');assert.equal(e.snapshot().meta.equipment.blade,1);assert.equal(e.snapshot().run.source,'core');assert(writes>=2);
 const before=raw;const tactical=playCard(createExpedition('tactical',rng(2)),0);assert(tactical);assert.equal(raw,before);
 const loaded={};vm.runInNewContext(src('dungeon-engine.js'),{...context,window:loaded});assert.equal(loaded.KotobaDungeonEngine.snapshot().run.id,r.id);assert.equal(raw,before);
});
test('navigation and render expose actual state and enforce isolated new modes',()=>{
 const hub=src('dungeon-modes.html'),classic=src('dungeon.html');for(const url of ['dungeon.html','dungeon-tactical.html','dungeon-tactical.html?mode=language'])assert(hub.includes('href="./'+url+'"'));
 assert(classic.includes('href="./dungeon-modes.html"'));assert(classic.includes('dungeon-engine.js'));
 for(const f of ['dungeon-modes.html','dungeon-tactical.html','dungeon-tactical.js','dungeon-tactical-engine.mjs','dungeon-tactical-language.mjs','dungeon-tactical-view.mjs']){
  assert.doesNotMatch(src(f),/\b(?:localStorage|sessionStorage|indexedDB|fetch|postMessage|setDoc|updateDoc|publish|commitReview|sendBeacon)\b/);
  assert.doesNotMatch(src(f),/dungeon-(?:source|bridge|engine)\.js/);
 }
 const s=setup('language');const html=renderCombat(s);assert.match(html,/Your hand/);assert.match(html,/Next move/);assert.match(html,/data-card="2" disabled/);assert.match(html,/data-action="end"/);assert.match(renderCombat(requestQuestion(s)),/id="tc-answer"/);
 const draft={...s,phase:'draft'};assert.equal((renderCombat(draft).match(/data-draft=/g)||[]).length,DRAFT.length);
});
test('UI wiring smoke: play, end turn, request, typed feedback and abandon',async()=>{
 const root={innerHTML:'',handlers:{},focus(){},querySelector(selector){return selector==='#tc-input'&&this.innerHTML.includes('tc-input')?{value:'',focus(){}}:null;},addEventListener(k,fn){this.handlers[k]=fn;}};
 const prevDoc=globalThis.document,prevWin=globalThis.window;
 globalThis.document={getElementById:()=>root};globalThis.window={location:{search:''}};
 const click=(dataset)=>root.handlers.click({target:{closest:()=>({dataset})}});
 try{
  await import('../dungeon-tactical.js?smoke');
  assert.match(root.innerHTML,/Energy <b>3\/3/);
  const index=root.innerHTML.match(/data-card="(\d+)" (?!disabled)/)[1];
  click({card:index});assert.doesNotMatch(root.innerHTML,/Energy <b>3\/3/);
  click({action:'end'});assert.match(root.innerHTML,/Round 2/);
  click({action:'question'});assert.match(root.innerHTML,/tc-answer/);
  click({action:'skip'});assert.match(root.innerHTML,/Model answer/);
  click({action:'abandon'});assert.match(root.innerHTML,/Expedition ended/);
  click({action:'restart'});assert.match(root.innerHTML,/Round 1/);
 }finally{globalThis.document=prevDoc;globalThis.window=prevWin;}
});
