import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {BUILDS,SKILLS,ITEMS,initModifiers,modifyAction,resetRound} from '../dungeon-rpg-effects.mjs';
import {CARDS,FOES,canPlay,intent,playCard,endTurn,continueExpedition,abandon} from '../dungeon-tactical-engine.mjs';
import {currentQuestion,requestQuestion,submitQuestion} from '../dungeon-tactical-language.mjs';
import {classicQuestion,classicAnswer,nextClassic,continueClassic} from '../dungeon-rpg-classic.mjs';
import {createCamp,setBuild,equip,canLearn,learn,respec,editDeck,validDeck,launch,claimClear,finishRun} from '../dungeon-rpg-profile.mjs';
import {renderCamp,renderTrial} from '../dungeon-rpg-view.mjs';
const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const src=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
function win(p,mode,seed=4,rewardRandom=()=>.99){
 const random=rng(seed),started=launch(p,mode,random);assert(started);
 p=started.profile;let s=started.run;
 for(let i=0;i<240&&['battle','draft'].includes(s.phase);i++){
  if(s.phase==='draft'){p=claimClear(p,s,rewardRandom);s=s.mode==='classic'?continueClassic(s):continueExpedition(s,'arc',random);continue;}
  if(s.mode==='classic'){s=s.feedback?nextClassic(s):classicAnswer(s,classicQuestion(s).accepted[0]);continue;}
  if(s.mode==='language'&&s.hand.some(id=>CARDS[id].charged)&&!s.questionUsed){s=requestQuestion(s);if(currentQuestion(s))s=submitQuestion(s,currentQuestion(s).accepted[0]);}
  const need=Math.max(0,(intent(s).attack||0)-(s.enemy.weak?4:0)-s.shield);
  const choices=s.hand.map((id,i)=>({i,c:CARDS[id]})).filter(({i})=>canPlay(s,i));
  const lethal=choices.find(({c})=>Math.floor((c.damage||0)*(s.enemy.vulnerable?1.5:1))>=s.enemy.hp+s.enemy.shield);
  const score=({c})=>((c.damage||0)+Math.min(need,c.block||0)*1.15+(c.vulnerable?3:0)+(c.weak&&need?3:0))/c.cost;
  choices.sort((a,b)=>score(b)-score(a));const selected=lethal||choices[0];
  s=selected&&((selected.c.damage||0)>0||need>0)?playCard(s,selected.i,random):endTurn(s,random);
 }
 assert.equal(s.phase,'victory',mode+' '+p.build);p=claimClear(p,s,rewardRandom);assert.equal(claimClear(p,s,rewardRandom),p);return {p:finishRun(p,s),run:s};
}
test('all archetypes have actual distinct effects and deterministic tactical victories',()=>{
 for(const id of Object.keys(BUILDS)){
  const r=initModifiers({build:id,skills:[],equipment:{}});
  const first=modifyAction(r,{damage:10,heavy:true,control:true,block:9}),second=modifyAction(r,{damage:10}),third=modifyAction(r,{damage:10});
  const cases={momentum:third.damage===15,absorption:first.block===12&&first.energy===1,overcharge:first.damage===16,control:first.vulnerable===1&&first.weak===1,precision:first.damage===12&&first.pierce===3,hybrid:second.block===4&&first.damage===11};
  assert(cases[id],id);assert.equal(win(setBuild(createCamp(),id),'tactical').run.phase,'victory');
 }
});
test('skills have prerequisites, real battle stats, reversible points and no changes during run',()=>{
 let p=createCamp();assert(!canLearn(p,'vitality'));p=learn(p,'defense');p=learn(p,'vitality');assert.equal(p.skillPoints,0);assert.equal(learn(p,'force'),p);
 const {profile,run}=launch(p,'classic');assert.equal(run.maxHp,70);assert.equal(run.shield,6);assert.equal(respec(profile),profile);assert.equal(equip(profile,'inkblade'),profile);assert.equal(setBuild(profile,'control'),profile);
 const refunded=respec(p);assert.equal(refunded.skillPoints,2);assert.equal(refunded.skills.length,0);
 const r=initModifiers({build:'momentum',skills:['force','execution','defense','vitality','finesse','rhythm'],equipment:{}});
 let e=modifyAction(r,{damage:10,block:5,heavy:true});assert.equal(e.damage,15);assert.equal(e.block,7);assert.equal(e.pierce,2);modifyAction(r,{damage:10});e=modifyAction(r,{damage:10});assert.equal(e.damage,20);
});
test('equipment and Momentum Gauntlets trigger in BOTH live card combat and Classic direct-hit trial',()=>{
 let p=createCamp();p={...p,items:[...p.items,'momentumgauntlets']};p=equip(p,'momentumgauntlets');assert.equal(p.equipment.weapon,'momentumgauntlets');
 let s=launch(p,'tactical',rng(3)).run;s.hand=['strike','strike','strike'];s.deck=[...s.hand];s.draw=[];s.discard=[];
 s=playCard(s,0);assert.equal(s.enemy.hp,FOES[0].hp-8);s=playCard(s,0);s=playCard(s,0);assert.equal(s.enemy.hp,FOES[0].hp-8-8-19);assert.match(s.log[0],/Gauntlets \+6/);
 let c=launch(p,'classic').run;c.enemy.shield=0;
 for(let i=0;i<2;i++){c=classicAnswer(c,classicQuestion(c).accepted[0]);assert.equal(c.feedback.damage,10);c=nextClassic(c);}
 c=classicAnswer(c,classicQuestion(c).accepted[0]);assert.equal(c.feedback.damage,21);assert.match(c.log[0],/Gauntlets \+6/);
 const lang=launch(p,'language',rng(3)).run;assert.equal(lang.rpg.equipment.weapon,'momentumgauntlets');
});
test('all rare items actually affect mechanics and absorption cannot refund twice in a round',()=>{
 for(const id of ['starbreaker','moonstone','quartzlens']){
  const r=initModifiers({build:'absorption',skills:[],equipment:{[ITEMS[id].slot]:id}});const a=modifyAction(r,{damage:10,block:9,heavy:true});const b=modifyAction(r,{block:9});
  assert.equal(a.energy,1);assert.equal(b.energy,0);resetRound(r);assert.equal(modifyAction(r,{block:9}).energy,1);
  if(id==='starbreaker')assert.equal(a.damage,18);
  if(id==='moonstone')assert.equal(a.block,15);
  if(id==='quartzlens')assert.equal(a.pierce,5);
 }
 const p={...createCamp(),items:['inkblade','paperward','moonstone'],equipment:{weapon:'inkblade',charm:'moonstone'}};
 assert.equal(launch(p,'tactical',rng(1)).run.shield,12);assert.equal(launch(p,'classic').run.shield,12);
 const precise=launch(setBuild(createCamp(),'precision'),'tactical',rng(2)).run;precise.hand=['strike'];precise.enemy.shield=2;const struck=playCard(precise,0);assert.equal(struck.enemy.hp,FOES[0].hp-12);assert.equal(struck.enemy.shield,2);
});
test('real cleared expeditions share XP, level, cards and identical rare-drop eligibility across modes',()=>{
 let p=createCamp();
 for(const mode of ['classic','tactical','language']){
  const previous=p;p=win(p,mode,4,()=>0).p;
  assert.equal(p.totalXP,previous.totalXP+70);assert.equal(p.receipts.length,previous.receipts.length+2);assert.equal(p.items.length,previous.items.length+1);
  assert.equal(p.receipts.at(-1).xp,40);assert.equal(p.receipts.at(-2).xp,30);assert.equal(p.receipts.at(-1).mode,mode);
 }
 assert.equal(p.level,3);assert.equal(p.skillPoints,4);assert.equal(new Set(p.items).size,p.items.length);assert.equal(p.bossClears,3);
 const earned=p.receipts.at(-1).card;const edited=editDeck(p,earned,1);assert.equal(edited.deck.length,p.deck.length+1);assert.equal(launch(edited,'language',rng(4)).run.deck.length,edited.deck.length);
});
test('fourth boss without rare guarantees an unowned item, no double claim, no award before real clear',()=>{
 let p=createCamp();for(let i=0;i<4;i++){p=win(p,'classic',i+1,()=>.99).p;if(i<3)assert.equal(p.items.length,2);}
 assert.equal(p.items.length,3);assert.equal(p.pity,0);assert.equal(p.bossClears,4);
 const {profile,run}=launch(p,'tactical',rng(3));assert.equal(claimClear(profile,run,()=>0),profile);assert.equal(claimClear(profile,{...run,trialId:'other',phase:'victory',encounter:1,enemy:{hp:0}},()=>0),profile);
 const lost=abandon(run);const back=finishRun(profile,lost);assert.deepEqual(back.items,p.items);assert.deepEqual(back.cards,p.cards);assert.equal(back.totalXP,p.totalXP);assert.equal(back.skillPoints,p.skillPoints);assert.equal(back.active,null);
});
test('deck ownership, size and basic attack/shield limits enforce real choices; no free rare gear',()=>{
 let p=createCamp();assert(validDeck(p));assert.equal(editDeck(p,'arc',1),p);assert.equal(equip(p,'starbreaker'),p);
 p=editDeck(p,'ward',-1);p=editDeck(p,'riposte',-1);assert(validDeck(p));assert.equal(editDeck(p,'ward',-1),p);
 const invalid={...p,deck:['strike','strike','strike','strike','overcharge','expose','overcharge','expose']};assert(!validDeck(invalid));assert.equal(launch(invalid,'tactical'),null);assert(launch(invalid,'classic'));
});
test('defeat after a clear keeps already earned XP, cards and equipment; no learning writes',()=>{
 let p=createCamp(),{profile,run}=launch(p,'classic');
 while(run.phase==='battle')run=run.feedback?nextClassic(run):classicAnswer(run,classicQuestion(run).accepted[0]);
 assert.equal(run.phase,'draft');profile=claimClear(profile,run);assert.equal(profile.totalXP,30);run=continueClassic(run);
 for(let i=0;i<80&&run.phase==='battle';i++)run=run.feedback?nextClassic(run):classicAnswer(run,'unrelated');
 assert.equal(run.phase,'defeat');const after=finishRun(profile,run);assert.equal(after.totalXP,30);assert.equal(after.cards.suppress,1);assert.deepEqual(after.items,p.items);
 for(const f of ['dungeon-camp.html','dungeon-rpg.js','dungeon-rpg-profile.mjs','dungeon-rpg-classic.mjs','dungeon-rpg-effects.mjs','dungeon-rpg-view.mjs'])assert.doesNotMatch(src(f),/\b(?:localStorage|sessionStorage|indexedDB|fetch|postMessage|setDoc|updateDoc|publish|commitReview|sendBeacon)\b|dungeon-(?:source|bridge|engine)\.js/);
});
test('render has real skill states, gear, deck, all three trials, receipts and camp return',()=>{
 const p=createCamp(),html=renderCamp(p);
 assert.match(html,/data-build="momentum"/);assert.match(html,/data-skill="vitality" disabled/);assert.match(html,/data-equip="momentumgauntlets"[^>]+disabled/);assert.match(html,/data-add="arc"[^>]+disabled/);
 for(const mode of ['classic','tactical','language'])assert(html.includes('data-mode="'+mode+'"'));
 let started=launch(p,'classic'),run=started.run;while(run.phase==='battle')run=run.feedback?nextClassic(run):classicAnswer(run,classicQuestion(run).accepted[0]);
 const awarded=claimClear(started.profile,run,()=>0);const rendered=renderTrial(awarded,run);assert.match(rendered,/Earned this expedition/);assert.match(rendered,/\+30 XP/);assert.match(rendered,/data-action="classic-continue"/);
 const terminal=abandon(run);assert.match(renderTrial(awarded,terminal),/Return to build camp/);
});
test('actual UI event wiring: build, skill, launch, abandon, return and switch mode',async()=>{
 const root={innerHTML:'',handlers:{},focus(){},scrollIntoView(){},querySelector(){return null;},addEventListener(k,fn){this.handlers[k]=fn;}};
 const prevDoc=globalThis.document;globalThis.document={getElementById:()=>root};
 const click=dataset=>root.handlers.click({target:{closest:()=>({dataset})}});
 try{
  await import('../dungeon-rpg.js?smoke');
  assert.match(root.innerHTML,/Build Camp/);click({build:'precision'});assert.match(root.innerHTML,/data-build="precision" aria-pressed="true"/);
  click({skill:'force'});assert.match(root.innerHTML,/data-skill="force" disabled/);
  click({mode:'classic'});assert.match(root.innerHTML,/Recall to strike/);click({action:'classic-skip'});assert.match(root.innerHTML,/Model answer/);
  click({action:'abandon'});click({action:'camp'});assert.match(root.innerHTML,/Build Camp/);assert.match(root.innerHTML,/data-build="precision" aria-pressed="true"/);
  click({mode:'tactical'});assert.match(root.innerHTML,/Your hand/);assert.match(root.innerHTML,/Skills: Force/);
  click({action:'abandon'});click({action:'camp'});click({mode:'language'});assert.match(root.innerHTML,/Charge a special attack/);
 }finally{globalThis.document=prevDoc;}
});
