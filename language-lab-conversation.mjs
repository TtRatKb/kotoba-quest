/* Pure session state. Scripted continuation uses the model, not an interpretation of text. */
export function startConversation(scene){
  if(!scene?.turns?.length)throw new Error('Empty conversation');
  return {scene,index:0,phase:'answer',entries:[],draft:'',skipped:false,ended:false};
}
export function revealTurn(session,value,{skip=false}={}){
  if(session.phase!=='answer')return session;
  const draft=String(value??'').trim();
  if(!skip&&!draft)return session;
  return {...session,phase:'compare',draft,skipped:skip};
}
export function advanceTurn(session,rating){
  if(session.phase!=='compare')return session;
  if(session.skipped?rating!=='skipped':!['recalled','practice'].includes(rating))return session;
  const entries=[...session.entries,{index:session.index,draft:session.draft,rating}];
  const index=session.index+1;
  return {...session,index,entries,phase:index===session.scene.turns.length?'complete':'answer',draft:'',skipped:false};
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
