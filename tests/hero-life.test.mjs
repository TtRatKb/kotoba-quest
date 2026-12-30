import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {CONTACTS,SIDE_STORIES} from '../content/hero/side-stories-v1.mjs';
import {createHeroLife,localDay,dailyRotation,dailyPlans,setDay,setSupport,openScene,leaveScene,chooseReply,finishScene,setDraft,toggleModel,sceneStatus,transcript,stripReadings,jpMarkup,findScene} from '../hero-life-core.mjs';
import {renderHeroLife} from '../hero-life-view.mjs';
const day='2026-12-30';
const src=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const complete=(s,id,choice)=>finishScene(chooseReply(openScene(s,id),choice));
test('content has unique ids, short actual Japanese choices/replies, translations, valid followups and independent friendship',()=>{
 assert.equal(SIDE_STORIES.length,12);assert.equal(new Set(SIDE_STORIES.map(s=>s.id)).size,12);
 const counts={};
 for(const s of SIDE_STORIES){
  counts[s.kind]=(counts[s.kind]||0)+1;assert(CONTACTS[s.thread]);assert(s.opening.length>=1&&s.opening.length<=4);
  assert(s.choices.length>=2);assert.equal(new Set(s.choices.map(c=>c.id)).size,s.choices.length);assert(s.practice.source&&s.practice.model&&s.practice.translation);
  const check=line=>{assert(CONTACTS[line.speaker]);assert(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(line.ja));assert(line.de);assert(!stripReadings(line.ja).includes('[['));};
  for(const l of s.opening)check(l);
  for(const c of s.choices){check(c.reply);assert(c.replies.length>=1&&c.replies.length<=3);c.replies.forEach(check);assert(c.memory);const result=complete(createHeroLife(day),s.id,c.id);assert.equal(result.memories[0].text,c.memory);}
  if(s.follow){const prior=findScene(s.follow.source);assert(prior);for(const [choice,lines] of Object.entries(s.follow.variants)){assert(prior.choices.some(c=>c.id===choice));lines.forEach(check);}}
 }
 assert.deepEqual(counts,{important:3,private:4,group:1,outing:4});assert(SIDE_STORIES.some(s=>s.thread==='mina'&&s.kind==='outing'));
 assert(SIDE_STORIES.filter(s=>s.kind==='outing').every(s=>s.choices.some(c=>c.replies.some(l=>l.speaker==='scene'))));
});
test('daily messages AND optional plans rotate, no expiry or inaccessible important/optional event',()=>{
 const first=dailyRotation(day),second=dailyRotation('2026-12-31');assert.equal(first.length,3);assert.notDeepEqual(first.map(s=>s.id),second.map(s=>s.id));
 assert.notEqual(dailyPlans(day)[0].id,dailyPlans('2026-12-31')[0].id);
 const observed=new Set();for(let i=1;i<=5;i++)dailyRotation('2026-12-0'+i).forEach(s=>observed.add(s.id));assert.equal(observed.size,5);
 const s=createHeroLife(day),past=openScene(s,first[0].id),later=setDay(past,'2027-01-03');assert.equal(later.opened,first[0].id);assert.deepEqual(later.sessions,past.sessions);
 for(const scene of SIDE_STORIES)assert.equal(openScene(later,scene.id).opened,scene.id);
 const archive=renderHeroLife(later,{tab:'archive'});for(const scene of SIDE_STORIES)assert(archive.includes('data-scene="'+scene.id+'"'));
 const inbox=renderHeroLife(createHeroLife(day));for(const scene of SIDE_STORIES.filter(x=>x.kind==='important'))assert(inbox.includes('data-scene="'+scene.id+'"'));
 assert.equal(localDay(new Date(2026,11,30,23,55)),day);
});
test('actual branches differ, memory is observable and completion is idempotent',()=>{
 const base=openScene(createHeroLife(day),'k5-bakugo-coat'),before=structuredClone(base);
 const accept=chooseReply(base,'accept'),decline=chooseReply(base,'decline');
 assert.notDeepEqual(transcript(accept),transcript(decline));assert.deepEqual(base,before);
 assert.equal(chooseReply(accept,'decline'),accept);assert.equal(chooseReply(base,'invalid'),base);assert.equal(finishScene(base),base);assert.equal(accept.memories.length,0);
 const done=finishScene(accept);assert.equal(done.memories.length,1);assert.equal(done.memories[0].choice,'accept');assert.equal(sceneStatus(done,done.opened),'Complete');assert.equal(finishScene(done),done);
 const reopened=openScene(leaveScene(done),done.opened);assert.equal(reopened.sessions[done.opened].choice,'accept');assert.equal(chooseReply(reopened,'decline'),reopened);
});
test('later scenes react to completed decisions, no gate or assumption about unseen prior scenes',()=>{
 const base=createHeroLife(day),id='k5-agency-notes';
 const early=openScene(complete(base,'k5-agency-roster','early'),id);
 const async=openScene(complete(base,'k5-agency-roster','async'),id);
 const neutral=openScene(base,id);
 assert.notDeepEqual(transcript(early),transcript(async));assert.notDeepEqual(transcript(early),transcript(neutral));
 const incomplete=openScene(chooseReply(openScene(base,'k5-agency-roster'),'early'),id);
 assert.deepEqual(transcript(incomplete),transcript(neutral));
 const priorAfter=complete(neutral,'k5-agency-roster','early');assert.deepEqual(transcript(openScene(priorAfter,id)),transcript(neutral));
 const outingId='k5-kirishima-walk',joined=openScene(complete(base,'k5-kirishima-lunch','yes'),outingId);
 assert.notDeepEqual(transcript(joined),transcript(openScene(base,outingId)));
});
test('friendship, one-on-one, group, solo and refusal are valid equally; no romantic score or forced outcome',()=>{
 const s=createHeroLife(day);
 for(const id of ['k5-kirishima-walk','k5-bakugo-coffee','k5-group-dinner','k5-mina-colours']){
  const scene=findScene(id);for(const c of scene.choices){
   const done=complete(s,id,c.id);assert.equal(done.memories.length,1);assert.equal(done.memories[0].text,c.memory);assert.equal(sceneStatus(done,id),'Complete');
  }
 }
 const before=complete(s,'k5-kirishima-walk','rest');assert.equal(openScene(before,'k5-bakugo-coffee').opened,'k5-bakugo-coffee');
 assert.doesNotMatch(JSON.stringify(before),/loveMeter|bondScore|romanceScore|storyEnergy|XP|stage/i);
});
test('optional language supports do not alter plot, preserve independent practice draft and escape content',()=>{
 let s=openScene(createHeroLife(day),'k5-agency-roster'),original=transcript(s);
 s=setDraft(s,'<script>日本語</script>');s=toggleModel(s);s=setSupport(s,'furigana',false);s=setSupport(s,'translations',true);
 assert.deepEqual(transcript(s),original);assert.equal(s.sessions[s.opened].choice,null);assert.equal(s.memories.length,0);
 const html=renderHeroLife(s);assert.match(html,/&lt;script&gt;日本語&lt;\/script&gt;/);assert.match(html,/Hide model/);assert.doesNotMatch(html,/<ruby>/);assert.match(html,/lang="de"/);
 const render=renderHeroLife(openScene(createHeroLife(day),'k5-agency-roster'),{canSpeak:true});assert.match(render,/<ruby>/);assert.doesNotMatch(render,/class="hl-de"/);
 assert.equal(jpMarkup('[[漢字|かんじ]] <x>',false),'漢字 &lt;x&gt;');assert.match(jpMarkup('[[<x>|<y>]]'),/&lt;x&gt;<rt>&lt;y&gt;/);assert.equal(stripReadings('[[漢字|かんじ]]'),'漢字');
 assert.equal(openScene(leaveScene(s),s.opened).sessions[s.opened].draft,'<script>日本語</script>');
 const plain=complete(createHeroLife(day),'k5-agency-roster','early'),withPractice=finishScene(chooseReply(s,'early'));assert.deepEqual(plain.memories,withPractice.memories);
});
test('read-only safety boundaries, all modes and links available, no canonical state access',()=>{
 for(const f of ['hero-life.html','hero-life.js','hero-life-core.mjs','hero-life-view.mjs','content/hero/side-stories-v1.mjs'])assert.doesNotMatch(src(f),/\b(?:localStorage|sessionStorage|indexedDB|fetch|postMessage|setDoc|updateDoc|publish|commitReview|sendBeacon)\b|dungeon-(?:source|bridge|engine)\.js/);
 assert(src('daily-experience-view.mjs').includes('href="./hero-life.html"'));
 const html=renderHeroLife(createHeroLife(day));for(const link of ['daily.html','cloud.html','dungeon-modes.html'])assert(html.includes('href="./'+link+'"'));
 assert.match(html,/Audio unavailable/);assert.match(html,/no energy, rewards or learning data/);
});
test('simulated actual UI wiring: reply, pause, draft, resume, finish, archive and memory without storage',async()=>{
 const root={innerHTML:'',handlers:{},focus(){},querySelector(){return null;},querySelectorAll(){return [];},addEventListener(k,fn){this.handlers[k]=fn;}};
 const prevDoc=globalThis.document,prevWin=globalThis.window;
 globalThis.document={getElementById:()=>root,addEventListener(){}};
 globalThis.window={addEventListener(){}};
 const click=dataset=>root.handlers.click({target:{closest:()=>({dataset})}});
 try{
  await import('../hero-life.js?smoke');
  assert.match(root.innerHTML,/Hero Life/);
  click({scene:'k5-agency-roster'});assert.match(root.innerHTML,/Your reply/);
  root.handlers.input({target:{id:'hl-draft',value:'私の答え'}});click({action:'model'});assert.match(root.innerHTML,/私の答え/);
  click({reply:'later'});assert.match(root.innerHTML,/Finish conversation/);
  click({action:'back'});assert.doesNotMatch(root.innerHTML,/Finish conversation/);
  click({scene:'k5-agency-roster'});assert.match(root.innerHTML,/私の答え/);assert.match(root.innerHTML,/Finish conversation/);
  click({action:'finish'});click({action:'memories'});assert.match(root.innerHTML,/You asked to move the meeting/);
  click({tab:'archive'});click({scene:'k5-agency-notes'});assert.match(root.innerHTML,/まだ<ruby>確認/);
 }finally{globalThis.document=prevDoc;globalThis.window=prevWin;}
});

test('device speech uses only a local Japanese voice and editorial lines, never a draft',async()=>{
 const root={innerHTML:'',handlers:{},focus(){},querySelector(){return null;},querySelectorAll(){return [];},addEventListener(k,fn){this.handlers[k]=fn;}};
 const prevDoc=globalThis.document,prevWin=globalThis.window,uttered=[];
 const voices=[{lang:'ja-JP',localService:false},{lang:'de-DE',localService:true},{lang:'ja-JP',localService:true}];
 globalThis.document={getElementById:()=>root,addEventListener(){}};
 globalThis.window={addEventListener(){},SpeechSynthesisUtterance:class{constructor(text){this.text=text;}},speechSynthesis:{getVoices:()=>voices,cancel(){},speak(u){uttered.push(u);},addEventListener(){}}};
 const click=dataset=>root.handlers.click({target:{closest:()=>({dataset})}});
 try{
  await import('../hero-life.js?speech-smoke');click({scene:'k5-agency-roster'});root.handlers.input({target:{id:'hl-draft',value:'private draft'}});
  click({speech:'line-0'});assert.equal(uttered.length,1);assert.equal(uttered[0].voice,voices[2]);assert.equal(uttered[0].text,stripReadings(findScene('k5-agency-roster').opening[0].ja));assert.doesNotMatch(uttered[0].text,/private draft|\[\[/);
  click({speech:'model'});assert.equal(uttered.length,1);click({action:'model'});click({speech:'model'});assert.equal(uttered.length,2);
  voices.splice(2,1);click({speech:'line-0'});assert.equal(uttered.length,2);
 }finally{globalThis.document=prevDoc;globalThis.window=prevWin;}
});
