import {contextPack} from './content/language/core-context-v1.mjs';
import {retryContexts} from './content/language/core-context-retry-v1.mjs';

// Fail closed on catalog version, missing/duplicate IDs or changed lexical identities.
export function verifiedContextCards(pack,overlay=contextPack){
  if(pack?.id!==overlay.id||pack?.version!==overlay.version||!Array.isArray(pack.entries))return [];
  const byId=new Map();
  for(const entry of pack.entries){
    if(byId.has(entry.packEntryId))return [];
    byId.set(entry.packEntryId,entry);
  }
  const ids=new Set();
  for(const card of overlay.cards){
    const entry=byId.get(card.packEntryId);
    if(ids.has(card.packEntryId)||entry?.word!==card.word||entry?.reading!==card.reading)return [];
    ids.add(card.packEntryId);
  }
  return [...overlay.cards];
}

// A second model uses the same verified lexical identity, not a new vocabulary ID.
export function alternateContext(card){
  const variant=retryContexts[card.packEntryId];
  return variant?{...card,...variant}:null;
}
export const MAX_CONTEXT_RETRIES=4;
const MIN_INTERVENING=2;

// In-memory practice only. No "correct" or "wrong" score, canonical review or reward.
export function contextualSession(cards){
  let queue=[...cards],index=0,revealed=false,seen=0,skipped=0,finished=queue.length===0;
  let phase='initial',marked=false,endedEarly=false;
  const viewed=[],markedCards=[];
  let initialSummary=null;
  function eligible(){
    // At least two other viewed model answers after the mark; skipped prompts do not count.
    return markedCards.filter(({card,position})=>new Set(viewed.slice(position+1).filter(id=>id!==card.packEntryId)).size>=MIN_INTERVENING)
      .map(({card})=>alternateContext(card)).filter(Boolean);
  }
  function finalizeCurrent(){
    if(!revealed){skipped++;return;}
    seen++;
    if(phase==='initial'){
      viewed.push(queue[index].packEntryId);
      if(marked)markedCards.push({card:queue[index],position:viewed.length-1});
    }
  }
  return {
    state:()=>({card:finished?null:queue[index],index,total:queue.length,revealed,seen,skipped,finished}),
    retryState(){
      const available=phase==='initial'&&finished&&!endedEarly?Math.min(MAX_CONTEXT_RETRIES,eligible().length):0;
      return {phase,marked,markedCount:markedCards.length,canMark:phase==='initial'&&revealed&&!finished&&!!alternateContext(queue[index]),
        available,deferred:phase==='initial'&&finished?markedCards.length-available:0,initialSummary};
    },
    reveal(){if(!finished)revealed=true;},
    toggleMark(){if(phase==='initial'&&revealed&&!finished&&alternateContext(queue[index]))marked=!marked;},
    advance(){if(finished)return;finalizeCurrent();index++;revealed=false;marked=false;finished=index>=queue.length;},
    end(){if(finished)return;if(revealed)finalizeCurrent();marked=false;endedEarly=true;finished=true;},
    startRetry(){
      if(phase!=='initial'||!finished||endedEarly)return false;
      const next=eligible().slice(0,MAX_CONTEXT_RETRIES);
      if(!next.length)return false;
      initialSummary={total:queue.length,seen,skipped,markedCount:markedCards.length,offered:next.length};
      phase='retry';queue=next;index=0;revealed=false;seen=0;skipped=0;marked=false;finished=false;
      return true;
    }
  };
}
