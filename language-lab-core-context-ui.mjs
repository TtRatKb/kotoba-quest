import {parseCoreCatalog} from './language-lab.mjs';
import {verifiedContextCards,contextualSession} from './language-lab-core-context.mjs';
const $=id=>document.getElementById(id);
const txt=(id,value)=>{$(id).textContent=value;};
export function initContextPractice(cards){
  let session=contextualSession(cards);
  function renderMark(){
    const r=session.retryState();
    $('context-mark').hidden=!r.canMark;
    $('context-mark-info').hidden=!r.canMark;
    $('context-mark').setAttribute('aria-pressed',String(r.marked));
    txt('context-mark',r.marked?'Remove mark':'Mark for another context');
    txt('context-mark-info',r.marked?'Marked for an optional later round. Continue when ready.':'Unsure? Mark this word for a new example after other practice.');
  }
  function render(){
    const s=session.state(),r=session.retryState();
    $('context-question').hidden=s.finished;
    $('context-finished').hidden=!s.finished;
    if(s.finished){
      txt('context-summary',s.seen+' model answers viewed · '+s.skipped+' skipped · '+(s.total-s.seen-s.skipped)+' not completed.');
      $('context-retry-start').hidden=!r.available;
      txt('context-retry-start','Practise marked words ('+r.available+')');
      const info=r.phase==='retry'
        ?'Optional round finished. '+(r.initialSummary.markedCount-r.initialSummary.offered)+' marked words were not offered in this round.'
        :r.markedCount
          ?r.available+' of '+r.markedCount+' marked words available in a new context. At most four, with at least two other viewed examples in between. '+r.deferred+' not offered this session.'
          :'';
      txt('context-retry-info',info);$('context-retry-info').hidden=!info;
      return;
    }
    const c=s.card;
    txt('context-progress',(r.phase==='retry'?'New context · ':'')+(s.index+1)+' / '+s.total);
    txt('context-cue',c.cue);txt('context-cloze',c.cloze.replace('___','＿＿＿'));
    $('context-answer').value='';$('context-own').textContent='';
    for(const id of ['context-word','context-example','context-translation','context-note'])txt(id,'');
    $('context-solution').hidden=true;$('context-form').hidden=false;
    $('context-next').textContent='Skip';renderMark();
  }
  $('context-answer').addEventListener('keydown',e=>{
    if(e.key==='Enter'&&(e.isComposing||e.keyCode===229))e.preventDefault();
  });
  $('context-form').addEventListener('submit',e=>{
    e.preventDefault();const s=session.state();if(s.finished||s.revealed)return;
    session.reveal();const c=s.card;
    txt('context-own',$('context-answer').value.trim()||'—');
    txt('context-word',c.word+'（'+c.reading+'）');
    txt('context-example',c.example);txt('context-translation',c.translation);txt('context-note',c.note);
    $('context-solution').hidden=false;$('context-form').hidden=true;$('context-next').textContent='Next';
    renderMark();(session.retryState().canMark?$('context-mark'):$('context-next')).focus();
  });
  $('context-mark').addEventListener('click',()=>{session.toggleMark();renderMark();});
  $('context-retry-start').addEventListener('click',()=>{if(session.startRetry()){render();$('context-answer').focus();}});
  $('context-next').addEventListener('click',()=>{session.advance();render();if(!session.state().finished)$('context-answer').focus();});
  $('context-end').addEventListener('click',()=>{session.end();render();});
  $('context-restart').addEventListener('click',()=>{session=contextualSession(cards);render();$('context-answer').focus();});
  render();$('context-panel').hidden=false;
}
async function load(){
  try{
    // Public catalog text only; do not execute the host or attach credentials.
    const response=await fetch('./index.html',{cache:'no-store',credentials:'omit'});
    if(!response.ok)throw Error('catalog unavailable');
    const cards=verifiedContextCards(parseCoreCatalog(await response.text()));
    if(!cards.length)throw Error('catalog identity mismatch');
    $('context-status').hidden=true;initContextPractice(cards);
  }catch{
    txt('context-status','Core catalog could not be verified. Practice is unavailable; reload to try again.');
  }
}
load();
