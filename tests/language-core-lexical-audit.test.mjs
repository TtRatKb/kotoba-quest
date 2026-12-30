import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {auditCoreLexicalQuality,displayedCue} from '../scripts/audit-core-lexical-quality.mjs';
import {parseCoreCatalog} from '../language-lab.mjs';
const source=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');

test('static actual Core audit: complete inventory, variant candidates and missing pedagogical metadata',()=>{
  const pack=parseCoreCatalog(source('index.html')),before=JSON.stringify(pack);
  const {summary:s,details:d}=auditCoreLexicalQuality(pack);
  assert.equal(s.total,2000);assert.equal(s.uniqueIds,2000);
  assert.deepEqual(s.exactLexicalCollisions,{groups:0,entries:0});
  assert.deepEqual(s.kanaEquivalentCandidates,{groups:9,entries:18});
  assert.deepEqual(s.sameSpelling,{groups:11,entries:22});
  assert.deepEqual(s.sameReading,{groups:58,entries:120});
  assert.equal(s.genericExamples,1968);assert.equal(s.otherExamples,32);
  assert.equal(s.missingFields.register,2000);assert.equal(s.missingFields.frequency,2000);assert.equal(s.missingFields.collocation,2000);
  assert.equal(s.missingMeaning,0);assert.equal(s.nonKanaReadings.length,0);
  assert.deepEqual(d.kanaEquivalent.find(g=>g.entries[0].word==='ノート').entries.map(e=>e.id),['kc2k-0205','kc2k-1548']);
  assert(!d.kanaEquivalent.some(g=>g.entries.some(e=>e.word==='空く'||e.word==='毎月')));
  assert.equal(JSON.stringify(pack),before);
});
test('actual first displayed cue differs from full meaning list; report identical cue groups, not grading errors',()=>{
  const html=source('index.html');
  assert.match(html,/function primaryProductionCue\(item\)[\s\S]{0,160}if\(explicit.length\) return explicit\[0\]/);
  assert.match(html,/escapeHtml\(primaryProductionCue\(item\)/);
  assert.equal(displayedCue({productionCue:' Lernen ; weiterlernen ',meanings:['anders']}),'Lernen');
  assert.equal(displayedCue({productionCue:'',meanings:['lernen; merken']}),'lernen');
  const {summary:s,details:d}=auditCoreLexicalQuality(parseCoreCatalog(html));
  assert.deepEqual(s.identicalDisplayedCue,{groups:175,entries:372});
  assert.deepEqual(s.identicalCueDistinctFoldedReadings,{groups:164,entries:350});
  assert.deepEqual(s.caseInsensitiveCue,{groups:184,entries:396});
  assert.deepEqual(new Set(d.sameCue.find(g=>g.key==='lernen').entries.map(e=>e.word)),new Set(['習う','覚える','学ぶ']));
  assert.deepEqual(new Set(d.sameCue.find(g=>g.key==='ankommen').entries.map(e=>e.word)),new Set(['着く','到着する','届く']));
});
test('near-duplicate heuristic does not identify same spelling/different reading or homophones as identical',()=>{
  const build=(id,word,reading,cue)=>({packEntryId:id,word,reading,productionCue:cue,meanings:[cue]});
  const entries=[build('a','バス','ばす','Bus'),build('b','バス','バス','Bus'),build('c','空く','あく','frei'),build('d','空く','すく','frei'),build('e','紙','かみ','Papier'),build('f','髪','かみ','Haare')];
  const {details:d}=auditCoreLexicalQuality({entries});
  assert.deepEqual(d.kanaEquivalent.map(g=>g.entries.map(e=>e.id)),[['a','b']]);
  assert.deepEqual(d.sameReading.map(g=>g.entries.map(e=>e.id)),[['e','f']]);
  assert(d.cueDistinctReadings.some(g=>g.key==='frei'));
  assert.equal(d.sameLexicalKey.length,0);
});
test('editorial findings remain tied to exact existing ID, word and reading',()=>{
  const entries=parseCoreCatalog(source('index.html')).entries;
  const cases=[
    ['kc2k-1404','進める','すすめる','empfehlen'],['kc2k-1917','速く','はやく','früh'],
    ['kc2k-0360','直る','なおる','geheilt werden'],['kc2k-0388','空く','あく','sich öffnen']
  ];
  for(const [id,word,reading,meaning] of cases){
    const e=entries.find(x=>x.packEntryId===id);assert.equal(e.word,word);assert.equal(e.reading,reading);assert(e.meanings.includes(meaning));
  }
  assert.doesNotMatch(source('scripts/audit-core-lexical-quality.mjs'),/\b(?:writeFileSync|writeFile|localStorage|sessionStorage|indexedDB|firebase|fetch|postMessage|setDoc|updateDoc)\b/i);
});
