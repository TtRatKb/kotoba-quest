import {contextPack} from './content/language/core-context-v1.mjs';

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

// In-memory practice only. No "correct" or "wrong" score, canonical review or reward.
export function contextualSession(cards){
  let index=0, revealed=false, seen=0, skipped=0, finished=cards.length===0;
  return {
    state:()=>({card:finished?null:cards[index], index, total:cards.length,revealed,seen,skipped,finished}),
    reveal(){if(!finished)revealed=true;},
    advance(){if(finished)return;if(revealed)seen++;else skipped++;index++;revealed=false;finished=index>=cards.length;},
    end(){if(!finished&&revealed)seen++;finished=true;}
  };
}
