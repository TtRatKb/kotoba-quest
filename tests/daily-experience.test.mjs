import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildTrainingPlan,snapshotDue,trainingProfiles} from '../daily-experience.mjs';
import {dailyExperienceHome} from '../daily-experience-view.mjs';
import {assessCompletion} from '../daily-completion.mjs';
const source=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const now=Date.parse('2026-12-30T12:00:00Z'),day='2026-12-30';
const cards=[
 {id:'a',source:'core',word:'覚える',reading:'おぼえる',meanings:['sich merken'],stage:2},
 {id:'b',source:'mining',word:'学ぶ',reading:'まなぶ',meanings:['lernen'],stage:4},
 {id:'c',source:'core',word:'習う',reading:'ならう',meanings:['Unterricht nehmen'],stage:2},
 {id:'d',source:'core',word:'着く',reading:'つく',meanings:['ankommen'],stage:3},
 {id:'e',source:'core',word:'早い',reading:'はやい',meanings:['früh'],stage:9},
];
const save={vocabulary:cards.map((c,i)=>({...c,sourceType:c.source,availableAt:[now-10,now-20,now+1,null,now-1][i]})),story:{id:'preserve'},kanjiPilot:{kanji:{x:{stage:3}}}};
const compact=x=>JSON.stringify(x);
test('due snapshot uses exact raw identity, valid timestamp and stage, preserves all records and reports unknowns',()=>{
 const before=compact({save,cards});
 const due=snapshotDue(save,cards,now);
 assert.equal(due.known,true);assert.deepEqual(due.rows.map(r=>r.id),['b','a']);
 assert.deepEqual(due.matched.map(c=>c.id),['b','a']);assert.equal(due.unknown,1);
 assert.equal(compact({save,cards}),before);
 const wrong=cards.map(c=>c.id==='b'?{...c,reading:'別'}:c);
 assert.equal(snapshotDue(save,wrong,now).rows[0].matched,false);
 const duplicate={...save,vocabulary:[...save.vocabulary,save.vocabulary[0]]};
 assert.equal(snapshotDue(duplicate,cards,now).rows.some(r=>r.id==='a'),false);
 assert.equal(snapshotDue(null,cards,now).known,false);
 assert.equal(snapshotDue(save,[...cards,cards[0]],now).rows.find(r=>r.id==='a').matched,false);
});
test('all duration profiles create bounded, unique, actual tasks without account state',()=>{
 for(const profile of Object.keys(trainingProfiles)){
  const s=buildTrainingPlan({profile,day,now});
  assert.equal(s.mode,'training');assert.equal(s.tasks.length,trainingProfiles[profile].limit);
  assert.equal(new Set(s.tasks.map(t=>t.id)).size,s.tasks.length);
  assert(s.tasks.some(t=>t.kind==='open'));
  assert(s.tasks.some(t=>t.label==='Situation · grammar'));
  assert(s.tasks.some(t=>t.id.startsWith('k2-revision-')));
  assert(!s.tasks.some(t=>t.audioText));
  assert.deepEqual(s,buildTrainingPlan({profile,day,now}));
  assert.equal(assessCompletion(s,[]).qualified,false);
 }
 assert(buildTrainingPlan({profile:'daily',day,now,audio:true}).tasks.some(t=>t.audioText));
 assert.throws(()=>buildTrainingPlan({profile:'invalid'}));
});
test('come back prioritises oldest matched due cards, caps familiar load and never changes queue or adds new material',()=>{
 const before=compact({cards,save});
 const plan=buildTrainingPlan({profile:'deep',comeback:true,cards,save,day,now,audio:true});
 assert.equal(plan.tasks[0].id,'known-mining:b');
 assert.equal(plan.tasks[1].id,'known-core:a');
 assert(plan.tasks.every(t=>t.id.startsWith('known-')));
 assert(plan.tasks.length<=6);
 assert.equal(compact({cards,save}),before);
 assert.equal(snapshotDue(save,cards,now).rows.length,2);
 const independent=buildTrainingPlan({profile:'deep',comeback:true,day,now});
 assert(independent.editorialFallback);assert.equal(independent.tasks.length,4);
 assert.equal(independent.dueAvailable,false);
});
test('dashboard renders three choices, truthful missing-data and paused state, navigation and escaped actual queue rows',()=>{
 const base={trainingProfile:'daily',comeback:true,mainApp:'./cloud.html',source:{learned:cards},save,pausedTraining:null};
 const safe=x=>String(x).replaceAll('<','&lt;').replaceAll('>','&gt;');
 const render=state=>dailyExperienceHome({state,day,now,streak:{doneToday:false},safe});
 const html=render(base);
 for(const p of ['quick','daily','deep'])assert(html.includes('data-k2-profile="'+p+'"'));
 for(const link of ['hero-life.html','japanese-mastery.html','conversation-studio.html','dungeon-modes.html','language-lab-conversation.html','language-lab.html','voice-cards.html','cloud.html'])assert(html.includes('href="./'+link+'"'));
 assert.match(html,/2 identifiable due words/);assert.match(html,/Local snapshot only/);
 assert.match(html,/data-k2-comeback checked/);assert.match(html,/Start Daily/);
 assert.match(render({...base,save:null}),/Review snapshot unavailable/);
 const paused={session:{profile:'quick',tasks:[{},{}]},index:1};
 const pause=render({...base,pausedTraining:paused});
 assert.match(pause,/Resume training/);assert.doesNotMatch(pause,/data-k2-start/);
 assert.match(render({...base,save:{vocabulary:[{...save.vocabulary[0],word:'<script>'}]}}),/&lt;script&gt;/);
});
test('new training path is structurally uncredited; old modes, daily completion, and storage boundaries remain',()=>{
 for(const f of ['daily-experience.mjs','daily-experience-view.mjs','content/language/daily-revisions-v1.mjs'])assert.doesNotMatch(source(f),/\b(?:localStorage|sessionStorage|indexedDB|fetch|postMessage|setDoc|updateDoc|commitReview|sendBeacon)\b/i);
 const ui=source('daily.js');
 assert.match(ui,/!\['practice','play','extension','training'\]\.includes\(state.session.mode\)/);
 for(const mode of ['daily','daily-short','refresh','discovery','play','play-demo'])assert(ui.includes('data-start="'+mode+'"'));
 assert.match(ui,/state\.pausedTraining=\{session:state\.session,index:state\.index,result:state\.result,answers:state\.answers,play:state\.play,draft\}/);
});
test('simulated UI starts actual plan, preserves draft and task on pause/resume, skips and ends without day credit',async()=>{
  class El{
    constructor(){this.handlers={};this.classList={toggle(){},add(){}};this.style={setProperty(){}};this.value='';this.textContent='';this.scrollTop=0;}
    setAttribute(){} addEventListener(name,fn){this.handlers[name]=fn;}
    emit(name,e){this.handlers[name]?.(e);}
    appendChild(){} focus(){} remove(){} getBoundingClientRect(){return {top:0};}
  }
  const root=new El(),header=new El(),feedback=new El(),input=new El(),card=new El(),controls=new El(),dock=new El(),content=new El(),next=new El();
  const back=new El(),body=new El(),html=new El(),doc=new El();
  root._html='';Object.defineProperty(root,'innerHTML',{get(){return this._html;},set(value){this._html=value;input.value='';}});
  root.querySelector=s=>({
    '.question':card,'.session-control':controls,'.effects-slot':dock,'.session-content':content,'.feedback':feedback,'[data-next]':next,'#dailyAnswer':root.innerHTML.includes('id="dailyAnswer"')?input:null
  }[s]||null);
  root.querySelectorAll=()=>[];card.querySelector=s=>s==='.answer-form'&&root.innerHTML.includes('dailyAnswerForm')?new El():s==='.actions'&&root.innerHTML.includes('data-next')?new El():null;
  Object.assign(doc,{getElementById:id=>id==='dailyRoot'?root:feedback,querySelector:s=>s==='.header'?header:back,body,documentElement:html});
  const oldDoc=globalThis.document,oldWin=globalThis.window;
  const win=new El();Object.assign(win,{location:{search:''},innerHeight:800,scrollTo(){},setTimeout(){},KotobaDungeonSource:{load:async()=>({learned:cards,catalog:[]}),readSave:async()=>({data:save})}});
  globalThis.document=doc;globalThis.window=win;
  const click=(selector,dataset={})=>root.emit('click',{target:{closest:s=>s===selector?{dataset}:null}});
  try{
    await import('../daily.js?experience-smoke');
    await new Promise(r=>setImmediate(r));
    assert.match(root.innerHTML,/Today's Training/);
    click('[data-k2-profile]',{k2Profile:'quick'});
    assert.match(root.innerHTML,/Start Quick/);
    click('[data-k2-start]');
    assert.match(root.innerHTML,/Quick · Training/);assert.match(root.innerHTML,/1 \/ 6/);
    input.value='mein Entwurf';
    click('[data-k2-pause]');
    assert.match(root.innerHTML,/Resume training/);
    click('[data-k2-resume]');
    assert.match(root.innerHTML,/1 \/ 6/);assert.equal(input.value,'mein Entwurf');
    click('[data-k2-skip]');assert.match(root.innerHTML,/2 \/ 6/);
    click('[data-k2-end]');assert.match(root.innerHTML,/Training finished/);assert.match(root.innerHTML,/1 skipped/);
    assert.match(root.innerHTML,/Nothing is saved or credited/);
    click('[data-home]');assert.match(root.innerHTML,/Today.?(?:’|')s Training|Today's Training/);
    assert.doesNotMatch(root.innerHTML,/Today’s classic quest completed on this page/);
    assert.match(root.innerHTML,/data-start="daily-short"/);
  }finally{globalThis.document=oldDoc;globalThis.window=oldWin;}
});
