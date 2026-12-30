/* Closed-form editorial retrieval prompts, separate from canonical SRS and Classic. */
import {expressions} from './content/language/expressions-v1.mjs';
import {acceptedAnswers,checkTyped} from './daily-engine.mjs';
// Meaning or reading prompts use existing curated examples. Exclude grammar fragments.
const ids=['shouganai','toriaezu','yoyuu','moshiyokattara','sasuga','kikkake','moushiwake','mendou','tsuide'];
const wordRows=ids.map(id=>expressions.find(x=>x.id==='kql-v1-'+id)).filter(Boolean);
export const QUESTIONS=Object.freeze(wordRows.flatMap((c,i)=>{
  const id='lab:'+c.id;
  const useReading=i%3===2&&c.word!==c.reading;
  const reverse=i%3===1;
  return [Object.freeze({id,kind:useReading?'reading':reverse?'meaning':'production',
    prompt:useReading?c.word:reverse?c.word:c.meanings[0],
    instruction:useReading?'Recall the kana reading.':reverse?'Recall the German meaning.':'Recall the Japanese target expression (kanji or kana).',
    accepted:Object.freeze(useReading?acceptedAnswers({word:c.reading,reading:c.reading}):acceptedAnswers(c,reverse?'meaning':'japanese')),
    model:useReading?c.reading:reverse?c.meanings.join(' / '):c.word+'（'+c.reading+'）',
    example:c.example,translation:c.translation})];
}));
const byId=id=>QUESTIONS.find(q=>q.id===id);
export function currentQuestion(s){return byId(s.question);}
export function requestQuestion(state){
  if(state.phase!=='battle'||state.questionUsed||state.question||state.boost||state.charge)return state;
  const s=structuredClone(state);
  // One later retry for a missed target, separated by two other attempts when possible.
  const retry=s.retry.find(r=>s.seen.length>=r.after&&!s.rewarded.includes(r.id));
  const next=retry?byId(retry.id):QUESTIONS.find(q=>!s.attempts[q.id]);
  if(!next)return state;
  s.question=next.id;s.questionUsed=true;s.feedback=null;return s;
}
export function submitQuestion(state,input,skip=false){
  if(state.phase!=='battle'||!state.question||(!skip&&!String(input??'').trim()))return state;
  const q=currentQuestion(state);if(!q)return state;
  const s=structuredClone(state),ok=!skip&&checkTyped(q,input);s.question=null;s.attempts[q.id]=(s.attempts[q.id]||0)+1;s.seen.push(q.id);
  s.retry=s.retry.filter(r=>r.id!==q.id);
  if(ok&&!s.rewarded.includes(q.id)){s.rewarded.push(q.id);if(s.mode==='language')s.charge=true;else s.boost=true;}
  else if(!ok&&!skip&&s.attempts[q.id]===1)s.retry.push({id:q.id,after:s.seen.length+2});
  s.feedback={id:q.id,ok,skip,model:q.model,example:q.example,translation:q.translation};
  return s;
}
