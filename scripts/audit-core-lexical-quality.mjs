/* Read-only static catalog audit. No app execution, save access, migration or mutation. */
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {parseCoreCatalog} from '../language-lab.mjs';

const norm=value=>String(value??'').normalize('NFKC').trim();
// Heuristic only: katakana to hiragana, not a pronunciation/semantic equivalence test.
const kanaFold=value=>norm(value).replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60));
const split=value=>String(value??'').split(/\s*[;；]\s*/g).map(s=>s.trim()).filter(Boolean);
// Mirrors the displayed first part in index.html:primaryProductionCue, not the answer grader.
export const displayedCue=e=>split(e.productionCue)[0]||((Array.isArray(e.meanings)?e.meanings.flatMap(split):split(e.meanings))[0]||'');
const record=e=>({id:e.packEntryId,word:e.word,reading:e.reading,level:e.level,meanings:e.meanings,pos:e.pos,cue:displayedCue(e)});
const groups=(entries,key)=>{
  const map=new Map();
  for(const entry of entries){
    const value=key(entry);if(!value)continue;
    if(!map.has(value))map.set(value,[]);map.get(value).push(entry);
  }
  return [...map.entries()].filter(([,members])=>members.length>1).map(([key,members])=>({key,entries:members.map(record)}));
};
const count=groups=>({groups:groups.length,entries:groups.reduce((n,g)=>n+g.entries.length,0)});
const empty=value=>value===undefined||value===null||String(value).trim()==='';
export function auditCoreLexicalQuality(pack){
  const entries=pack.entries;
  if(!Array.isArray(entries))throw new Error('Missing Core entries');
  const sameLexicalKey=groups(entries,e=>norm(e.word)+'|'+norm(e.reading));
  const kanaEquivalent=groups(entries,e=>kanaFold(e.word)+'|'+kanaFold(e.reading));
  const sameSpelling=groups(entries,e=>norm(e.word));
  const sameReading=groups(entries,e=>norm(e.reading));
  const sameCue=groups(entries,displayedCue);
  const sameCueIgnoreCase=groups(entries,e=>norm(displayedCue(e)).toLocaleLowerCase('de-DE'));
  const cueDistinctReadings=sameCue.filter(g=>new Set(g.entries.map(e=>kanaFold(e.reading))).size>1);
  const generic=entries.filter(e=>String(e.example??'').includes('という言葉を覚えました'));
  const missingFields=Object.fromEntries(['word','reading','packEntryId','pos','productionCue','example','exampleTranslation','register','frequency','collocation'].map(key=>[key,entries.filter(e=>empty(e[key])).length]));
  const summary={packVersion:pack.version,total:entries.length,uniqueIds:new Set(entries.map(e=>e.packEntryId)).size,
    exactLexicalCollisions:count(sameLexicalKey),kanaEquivalentCandidates:count(kanaEquivalent),
    sameSpelling:count(sameSpelling),sameReading:count(sameReading),identicalDisplayedCue:count(sameCue),
    identicalCueDistinctFoldedReadings:count(cueDistinctReadings),caseInsensitiveCue:count(sameCueIgnoreCase),
    genericExamples:generic.length,otherExamples:entries.length-generic.length,missingFields,
    missingMeaning:entries.filter(e=>!Array.isArray(e.meanings)||!e.meanings.some(m=>!empty(m))).length,
    nonKanaReadings:entries.filter(e=>!/^[\p{Script=Hiragana}\p{Script=Katakana}ー・\s]+$/u.test(norm(e.reading))).map(record),
    cueDiffersFromJoinedMeanings:entries.filter(e=>e.productionCue!==e.meanings?.join('; ')).length};
  return {summary,details:{sameLexicalKey,kanaEquivalent,sameSpelling,sameReading,sameCue,cueDistinctReadings,sameCueIgnoreCase}};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const pack=parseCoreCatalog(readFileSync(new URL('../index.html',import.meta.url),'utf8'));
  const result=auditCoreLexicalQuality(pack);
  console.log(JSON.stringify(process.argv.includes('--details')?result:result.summary,null,2));
}
