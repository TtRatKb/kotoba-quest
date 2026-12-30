import {transferPairs} from './content/language/conversation-transfer-v1.mjs';
import {ratePractice,practiceSummary} from './language-practice.mjs';
const pairs=new Map(transferPairs.map(p=>[p.key,p]));
// Completed turns only; a self-reported difficulty suggests a target, not a diagnosis of a specific word.
export function planConversationTransfer(session,{all=false}={}){
  if(session?.phase!=='complete')return [];
  const cards=[];
  for(const entry of session.entries){
    const pair=pairs.get(session.scene.turns[entry.index]?.reviewKey);
    if(!pair)continue;
    if(all||entry.listening?.rating==='practice')cards.push(pair.comprehension);
    if(all||entry.rating==='practice')cards.push(pair.production);
  }
  return [...new Map(cards.map(c=>[c.id,c])).values()].slice(0,6);
}
export function startConversationTransfer(cards){
  const tasks=cards.map(card=>({id:card.id+'@'+card.strand,card,strand:card.strand,retry:false}));
  return {tasks,index:0,evidence:{},results:[],retryCount:0,initialCount:tasks.length,finished:!tasks.length};
}
export {ratePractice as rateConversationTransfer,practiceSummary as transferSummary};
