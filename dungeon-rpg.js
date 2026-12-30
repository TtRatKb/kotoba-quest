import {createCamp,setBuild,equip,learn,respec,editDeck,launch,claimClear,finishRun} from './dungeon-rpg-profile.mjs';
import {playCard,endTurn,continueExpedition,abandon} from './dungeon-tactical-engine.mjs';
import {requestQuestion,submitQuestion} from './dungeon-tactical-language.mjs';
import {classicAnswer,nextClassic,continueClassic} from './dungeon-rpg-classic.mjs';
import {renderCamp,renderTrial} from './dungeon-rpg-view.mjs';
const root=document.getElementById('rpg');
let profile=createCamp(),run=null;
function render(focus='',preserve=false){
 const draft=preserve?root.querySelector('#tc-input')?.value:undefined;
 root.innerHTML=run?renderTrial(profile,run):renderCamp(profile);
 if(draft!==undefined&&root.querySelector('#tc-input'))root.querySelector('#tc-input').value=draft;
 const el=focus&&root.querySelector(focus);(el&&!el.disabled?el:root).focus({preventScroll:true});
}
function change(next,focus=''){if(next===profile)return;profile=next;render(focus);}
function update(next,focus=''){
 if(next===run)return;
 const sameQuestion=next.question&&next.question===run.question;run=next;profile=claimClear(profile,run);render(focus,sameQuestion);
}
root.innerHTML=renderCamp(profile);
root.addEventListener('click',event=>{
 const button=event.target.closest('button');if(!button||button.disabled)return;
 const d=button.dataset;
 if(!run){
  if(d.build){change(setBuild(profile,d.build),'[data-build="'+d.build+'"]');return;}
  if(d.equip){change(equip(profile,d.equip),'[data-equip="'+d.equip+'"]');return;}
  if(d.skill){change(learn(profile,d.skill));return;}
  if(d.add){change(editDeck(profile,d.add,1),'[data-add="'+d.add+'"]');return;}
  if(d.remove){change(editDeck(profile,d.remove,-1),'[data-remove="'+d.remove+'"]');return;}
  if(d.action==='respec'){change(respec(profile));return;}
  if(d.mode){const started=launch(profile,d.mode);if(started){profile=started.profile;run=started.run;render(d.mode==='classic'?'#classic-input':'.tc-playing-card:not(:disabled)');root.scrollIntoView({block:'start'});}return;}
  return;
 }
 if(d.card!==undefined){update(playCard(run,Number(d.card)),'.tc-playing-card:not(:disabled)');return;}
 if(d.draft){update(continueExpedition(run,d.draft));return;}
 switch(d.action){
 case 'end':update(endTurn(run),'.tc-playing-card:not(:disabled)');break;
 case 'question':update(requestQuestion(run),'#tc-input');break;
 case 'skip':update(submitQuestion(run,'',true),'[data-action=end]');break;
 case 'continue':update(continueExpedition(run));break;
 case 'abandon':update(abandon(run),'[data-action=camp]');break;
 case 'classic-continue':update(continueClassic(run),'#classic-input');break;
 case 'classic-next':update(nextClassic(run),'#classic-input');break;
 case 'classic-skip':update(classicAnswer(run,'',true),'[data-action=classic-next]');break;
 case 'camp':{const next=finishRun(profile,run);if(next!==profile){profile=next;run=null;render();root.scrollIntoView({block:'start'});}break;}
 }
});
root.addEventListener('submit',event=>{
 if(!run)return;
 if(event.target.id==='classic-answer'){event.preventDefault();update(classicAnswer(run,root.querySelector('#classic-input')?.value),'[data-action=classic-next]');}
 if(event.target.id==='tc-answer'){event.preventDefault();update(submitQuestion(run,root.querySelector('#tc-input')?.value),'[data-action=end]');}
});
