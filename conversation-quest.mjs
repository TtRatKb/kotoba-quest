/* Strictly bounded exchange documents. Imported text is only data, no executable actions. */
export const QUEST_SCHEMA='kotoba-conversation-quest-v1';
export const FEEDBACK_SCHEMA='kotoba-conversation-feedback-v1';
export const MAX_JSON=65536;
const levels=['N4','N3','N2','mixed'],formats=['text','voice','writing'];
const skills=['speaking','listening','writing','reading','grammar','vocabulary'];
const statuses=['observed','uncertain','not_observed'];
const validId=s=>typeof s==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9_-]{7,79}$/.test(s);
const str=(v,max)=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const arr=(v,max,check,min=0)=>Array.isArray(v)&&v.length>=min&&v.length<=max&&v.every(check);
function parse(text){
 if(typeof text!=='string'||new TextEncoder().encode(text).length>MAX_JSON)throw Error('Document too large (64 KiB maximum).');
 try{return JSON.parse(text);}catch{throw Error('Invalid JSON. Paste the JSON only, without Markdown fences.');}
}
export function validateQuest(q){
 if(!exact(q,['schema','id','situation','character','level','format','goals','expressions','feedbackInstruction'])||q.schema!==QUEST_SCHEMA||!validId(q.id)||!str(q.situation,1200)||!str(q.character,200)||!levels.includes(q.level)||!formats.includes(q.format)||!arr(q.goals,8,x=>str(x,350),1)||!arr(q.expressions,12,x=>str(x,350))||!str(q.feedbackInstruction,2000))throw Error('Quest schema or field values are invalid.');
 return {schema:q.schema,id:q.id,situation:q.situation,character:q.character,level:q.level,format:q.format,goals:[...q.goals],expressions:[...q.expressions],feedbackInstruction:q.feedbackInstruction};
}
export function parseQuest(text){return validateQuest(parse(text));}
export function makeQuest({id,situation,character,level='N3',format='voice',goals,expressions=[]}){
 return validateQuest({schema:QUEST_SCHEMA,id,situation,character,level,format,goals,expressions,feedbackInstruction:'Roleplay or review the writing. Give the learner time to respond. Use Japanese suited to the requested target, ask natural follow-up questions, and distinguish observed evidence from uncertainty. Correct selectively with alternatives and actionable practice. Do not equate transcription with pronunciation quality, invent evidence, assign JLPT certification, or set SRS stages. Return the specified feedback JSON when requested.'});
}
export function feedbackTemplate(q){
 return {schema:FEEDBACK_SCHEMA,questId:q.id,feedbackId:'replace-with-unique-id',summary:'Brief qualitative feedback',observations:[{skill:'speaking',status:'not_observed',evidence:'Not assessed'}],corrections:[],suggestions:[{focus:'One concrete focus',exercise:'A practical next exercise'}]};
}
export function promptForChatGPT(q){
 q=validateQuest(q);
 return `Help me practise Japanese with this Kotoba Quest task. This is a learning target, not a certified level. Use ${q.format==='voice'?'a voice conversation if available; otherwise let me answer by text':q.format==='writing'?'a short writing task; wait for me to provide a draft voluntarily':'a text conversation with natural follow-ups'}. Do not assume I have completed a task until I answer. When I say "export feedback", return only valid JSON with the following shape, matching questId exactly. Use a unique feedbackId (8–80 letters/digits/underscores/hyphens). Allowed skills: speaking, listening, writing, reading, grammar, vocabulary. Allowed statuses: observed, uncertain, not_observed. Corrections must have original, revision, explanation; suggestions must have focus, exercise. No scores or SRS changes. If a skill is not observed, say so.\n\nQUEST:\n${JSON.stringify(q,null,2)}\n\nFEEDBACK SHAPE (replace placeholders; no invented evidence):\n${JSON.stringify(feedbackTemplate(q),null,2)}`;
}
export function parseFeedback(text){
 const f=parse(text);
 if(!exact(f,['schema','questId','feedbackId','summary','observations','corrections','suggestions'])||f.schema!==FEEDBACK_SCHEMA||!validId(f.questId)||!validId(f.feedbackId)||f.feedbackId==='replace-with-unique-id'||!str(f.summary,2000)||
 !arr(f.observations,24,o=>exact(o,['skill','status','evidence'])&&skills.includes(o.skill)&&statuses.includes(o.status)&&str(o.evidence,1000),1)||
 !arr(f.corrections,20,c=>exact(c,['original','revision','explanation'])&&str(c.original,1000)&&str(c.revision,1000)&&str(c.explanation,1000))||
 !arr(f.suggestions,20,s=>exact(s,['focus','exercise'])&&str(s.focus,350)&&str(s.exercise,1000)))throw Error('Feedback schema or field values are invalid. No scores, SRS stages or unknown fields are accepted.');
 return structuredClone(f);
}
export function createExchange(){return {quests:{},accepted:[],preview:null};}
export function registerQuest(state,q){q=validateQuest(q);const old=Object.hasOwn(state.quests,q.id)?state.quests[q.id]:null;
 if(old){if(JSON.stringify(old)!==JSON.stringify(q))throw Error('Quest ID already exists with different content.');return state;}
 if(Object.keys(state.quests).length>=50)throw Error('This page already contains 50 quests. Save your quest files and open a fresh session.');
 return {...state,quests:{...state.quests,[q.id]:q}};
}
export function inspectFeedback(state,text){
 const f=parseFeedback(text);
 if(!Object.hasOwn(state.quests,f.questId))throw Error('Unknown quest. Load the original quest JSON first.');
 if(state.accepted.some(a=>a.questId===f.questId||a.feedbackId===f.feedbackId))throw Error('Feedback for this quest or feedback ID has already been accepted in this page.');
 return {...state,preview:f};
}
export function acceptFeedback(state,consent){
 const f=state.preview;
 if(!f||consent!==true||!Object.hasOwn(state.quests,f.questId)||state.accepted.some(a=>a.questId===f.questId||a.feedbackId===f.feedbackId))return state;
 return {...state,accepted:[...state.accepted,structuredClone(f)],preview:null};
}
export function discardPreview(state){return {...state,preview:null};}
