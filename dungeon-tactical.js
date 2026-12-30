import {createExpedition,playCard,endTurn,continueExpedition,abandon} from './dungeon-tactical-engine.mjs';
import {requestQuestion,submitQuestion} from './dungeon-tactical-language.mjs';
import {renderCombat} from './dungeon-tactical-view.mjs';
const root=document.getElementById('combat');
const mode=new URLSearchParams(window.location.search).get('mode')==='language'?'language':'tactical';
let state=createExpedition(mode);
function update(next,focus=''){
 if(next===state)return;
 const draft=root.querySelector('#tc-input')?.value;
 const open=root.querySelector('details')?.open;
 const question=state.question;state=next;root.innerHTML=renderCombat(state);
 if(open&&root.querySelector('details'))root.querySelector('details').open=true;
 const input=root.querySelector('#tc-input');if(input&&question===state.question&&draft!==undefined)input.value=draft;
 const focusNode=focus&&root.querySelector(focus);(focusNode&&!focusNode.disabled?focusNode:root).focus({preventScroll:true});
}
root.innerHTML=renderCombat(state);
root.addEventListener('click',event=>{
 const button=event.target.closest('button');if(!button||button.disabled)return;
 if(button.dataset.card!==undefined){const i=Number(button.dataset.card);update(playCard(state,i),'.tc-playing-card:not(:disabled)');return;}
 if(button.dataset.draft){update(continueExpedition(state,button.dataset.draft));return;}
 switch(button.dataset.action){
 case 'end':update(endTurn(state),'.tc-playing-card:not(:disabled)');break;
 case 'question':update(requestQuestion(state),'#tc-input');break;
 case 'skip':update(submitQuestion(state,'',true),'[data-action=end]');break;
 case 'continue':update(continueExpedition(state));break;
 case 'abandon':update(abandon(state));break;
 case 'restart':update(createExpedition(mode));break;
 }
});
root.addEventListener('submit',event=>{
 if(event.target.id!=='tc-answer')return;
 event.preventDefault();update(submitQuestion(state,root.querySelector('#tc-input')?.value),'[data-action=end]');
});
