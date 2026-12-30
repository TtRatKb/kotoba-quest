import {expressions} from './content/language/expressions.mjs';
export const tracks = Object.freeze(['intermediate','natural','expressions','foundation']);
export const lexicalKey = (word,reading) => [word,reading].map(v=>String(v??'').normalize('NFKC').trim()).join('|');
export function parseCoreCatalog(html) {
  const marker='const EMBEDDED_CORE_PACK = ';
  const start=html.indexOf(marker), end=html.indexOf(';\n    const CORE_PACK',start);
  if(start<0||end<0) throw Error('Core catalog not recognized');
  const pack=JSON.parse(html.slice(start+marker.length,end));
  if(!Array.isArray(pack.entries))throw Error('Missing Core entries');
  return pack;
}
export function auditCatalog(pack){
  const entries=pack.entries;
  const counts=entries.reduce((m,c)=>m.set(lexicalKey(c.word,c.reading),(m.get(lexicalKey(c.word,c.reading))??0)+1),new Map());
  return {total:entries.length,uniqueIds:new Set(entries.map(c=>c.packEntryId)).size,uniqueLexemes:counts.size,
    duplicateLexemes:[...counts].filter(([,n])=>n>1).map(([key])=>key),
    missingContent:entries.filter(c=>!c.word||!c.reading||!Array.isArray(c.meanings)||!c.meanings.some(m=>String(m).trim())).length,
    genericExamples:entries.filter(c=>String(c.example??'').includes('という言葉を覚えました')).length};
}
export function matchCore(card,pack){
  if(!pack)return {status:'unknown',ids:[]};
  const matches=pack.entries.filter(c=>lexicalKey(c.word,c.reading)===lexicalKey(card.word,card.reading));
  return {status:matches.length===1?'exact':matches.length?'ambiguous':'no-exact-match',ids:matches.map(c=>c.packEntryId)};
}
// Session choices are explicitly ephemeral. Not learner competence or SRS evidence.
export function selectExpressions({track='recommended',theme='all',choices={},items=expressions}={}){
  return items.filter(c=>(track==='all'?true:track==='recommended'?c.track!=='foundation':track==='new'?c.source==='original-editorial-v2':c.track===track)
    &&(theme==='all'||c.theme===theme)&&choices[c.id]!=='excluded')
    .sort((a,b)=>Number(choices[b.id]==='priority')-Number(choices[a.id]==='priority'));
}
export function setChoice(choices,id,choice){
  if(!expressions.some(c=>c.id===id)||!['priority','excluded','normal'].includes(choice))return choices;
  const result={...choices};if(choice==='normal')delete result[id];else result[id]=choice;return result;
}
const normalize = v=>String(v??'').normalize('NFKC').trim().replace(/[。！？!?]+$/u,'');
export function evaluateCloze(card,value){
  if(!normalize(value))return 'empty';
  // This is an exact target-form comparison, never a judgment of Japanese ability.
  return normalize(value)===normalize(card.answer)?'target':'compare';
}
