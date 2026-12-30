/* Pure session state. Scripted continuation uses the model, not an interpretation of text. */
const freshListening=()=>({heard:false,assisted:false,rating:null});
export function startConversation(scene,mode='read'){
  if(!scene?.turns?.length)throw new Error('Empty conversation');
  return {scene,mode:mode==='listen'?'listen':'read',index:0,phase:'answer',entries:[],draft:'',skipped:false,ended:false,listening:freshListening()};
}
export function completePlayback(session){
  if(session.phase!=='answer'||session.mode!=='listen')return session;
  return {...session,listening:{...session.listening,heard:true}};
}
export function revealListeningSupport(session){
  if(session.phase!=='answer'||session.mode!=='listen')return session;
  return {...session,listening:{...session.listening,assisted:true}};
}
export function rateListening(session,rating){
  const l=session.listening;
  if(session.phase!=='answer'||session.mode!=='listen'||!l.heard||l.assisted||l.rating!==null||
    !['understood','practice','unchecked'].includes(rating))return session;
  return {...session,listening:{...l,rating}};
}
export function responseReady(session){
  return session.mode==='read'||session.listening.assisted||session.listening.rating!==null;
}
export function revealTurn(session,value,{skip=false}={}){
  if(session.phase!=='answer'||!responseReady(session))return session;
  const draft=String(value??'').trim();
  if(!skip&&!draft)return session;
  return {...session,phase:'compare',draft,skipped:skip};
}
export function advanceTurn(session,rating){
  if(session.phase!=='compare')return session;
  if(session.skipped?rating!=='skipped':!['recalled','practice'].includes(rating))return session;
  const entries=[...session.entries,{index:session.index,draft:session.draft,rating,listening:session.mode==='listen'?{...session.listening}:null}];
  const index=session.index+1;
  return {...session,index,entries,phase:index===session.scene.turns.length?'complete':'answer',draft:'',skipped:false,listening:freshListening()};
}
export function endConversation(session){
  if(session.phase==='complete')return session;
  return {...session,phase:'complete',ended:true,draft:'',skipped:false};
}
export function conversationSummary(session){
  return {attempted:session.entries.filter(e=>e.rating!=='skipped').length,
    recalled:session.entries.filter(e=>e.rating==='recalled').length,
    practice:session.entries.filter(e=>e.rating==='practice').length,
    skipped:session.entries.filter(e=>e.rating==='skipped').length,
    unfinished:session.scene.turns.length-session.entries.length};
}

export function listeningSummary(session){
  const entries=session.entries.map(e=>e.listening).filter(Boolean);
  return {understood:entries.filter(e=>e.rating==='understood').length,
    practice:entries.filter(e=>e.rating==='practice').length,
    assisted:entries.filter(e=>e.assisted).length,
    unchecked:entries.filter(e=>e.rating===null||e.rating==='unchecked').length};
}
