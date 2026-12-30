import {conversations} from './content/language/conversations-v1.mjs';
import {startConversation,revealTurn,advanceTurn,endConversation,conversationSummary} from './language-lab-conversation.mjs';

export function initConversations(){
  const $=id=>document.getElementById('conversation-'+id);
  const text=(id,value)=>{$(id).textContent=value;};
  let session=null,composing=false;
  function element(tag,textContent,cls,lang){
    const node=document.createElement(tag);node.textContent=textContent;
    if(cls)node.className=cls;if(lang)node.setAttribute('lang',lang);return node;
  }
  function bubble(label,content,own=false){
    const node=element('div','','conversation-bubble'+(own?' conversation-own':''));
    node.replaceChildren(element('span',label,'muted'),element('p',content,'','ja'));return node;
  }
  function renderHistory(){
    $('history').replaceChildren(...session.entries.flatMap(entry=>{
      const turn=session.scene.turns[entry.index];
      const nodes=[bubble(session.scene.role,turn.partner)];
      if(entry.draft)nodes.push(bubble('Your response',entry.draft,true));
      nodes.push(bubble('Model response · script continues from here',turn.model,true));
      return nodes;
    }));
  }
  function render(){
    const scene=session.scene;renderHistory();
    text('title',scene.title);text('goal',scene.goal);
    $('launch').hidden=true;$('panel').hidden=false;
    const complete=session.phase==='complete';$('current').hidden=complete;$('summary').hidden=!complete;$('end').hidden=complete;
    composing=false;
    // Clear previous values even when hidden, so future answers are not exposed in the UI.
    for(const id of ['model','model-de','note','meaning','closing-jp','closing-de'])text(id,'');
    $('feedback').hidden=true;$('meaning').hidden=true;$('hint').hidden=false;
    $('answer').value='';$('answer').readOnly=false;$('reveal').disabled=false;$('skip').disabled=false;$('error').hidden=true;
    if(complete){
      const summary=conversationSummary(session);
      text('progress',session.ended?'Ended':'Complete');
      text('summary-title',session.ended?'Conversation ended':'Conversation complete');
      text('summary-text',summary.attempted+' self-checked · '+summary.recalled+' could say it · '+summary.practice+' need practice · '+summary.skipped+' skipped · '+summary.unfinished+' unfinished');
      $('closing').hidden=session.ended;
      if(!session.ended){text('closing-role',scene.role);text('closing-jp',scene.closing);text('closing-de',scene.closingDE);}
      $('repeat').focus?.();return;
    }
    const turn=scene.turns[session.index];
    text('progress','Turn '+(session.index+1)+' of '+scene.turns.length);
    text('role',scene.role);text('partner',turn.partner);text('intent',turn.intent);
    $('answer').focus?.();
  }
  function start(scene){session=startConversation(scene);render();}
  $('scenes').replaceChildren(...conversations.map(scene=>{
    const button=element('button','','secondary');button.type='button';
    button.replaceChildren(element('strong',scene.title),element('small',scene.goal));
    button.addEventListener('click',()=>start(scene));return button;
  }));
  function showMeaning(){
    if(!session||session.phase==='complete')return;
    text('meaning',session.scene.turns[session.index].partnerDE);$('meaning').hidden=false;$('hint').hidden=true;
  }
  $('hint').addEventListener('click',showMeaning);
  $('answer').addEventListener('compositionstart',()=>{composing=true;});
  $('answer').addEventListener('compositionend',()=>{composing=false;});
  function reveal(skip){
    if(!session||session.phase!=='answer'||composing)return;
    const next=revealTurn(session,skip?'':$('answer').value,{skip});
    if(next===session){$('error').hidden=false;return;}
    session=next;const turn=session.scene.turns[session.index];
    const draft=session.draft;
    $('answer').value=draft;$('answer').readOnly=true;$('error').hidden=true;
    $('reveal').disabled=true;$('skip').disabled=true;
    showMeaning();text('model',turn.model);text('model-de',turn.modelDE);text('note',turn.note);
    $('feedback').hidden=false;$('ratings').hidden=skip;$('continue').hidden=!skip;
    $(skip?'continue':'recalled').focus?.();
  }
  $('form').addEventListener('submit',e=>{e.preventDefault();reveal(false);});
  $('skip').addEventListener('click',()=>reveal(true));
  function advance(rating){
    if(!session)return;const next=advanceTurn(session,rating);if(next===session)return;
    session=next;render();
  }
  $('recalled').addEventListener('click',()=>advance('recalled'));
  $('practice').addEventListener('click',()=>advance('practice'));
  $('continue').addEventListener('click',()=>advance('skipped'));
  $('end').addEventListener('click',()=>{if(session){session=endConversation(session);render();}});
  $('repeat').addEventListener('click',()=>{if(session)start(session.scene);});
  $('back').addEventListener('click',()=>{session=null;$('history').replaceChildren();$('panel').hidden=true;$('launch').hidden=false;$('scenes').children[0]?.focus?.();});
}
initConversations();
