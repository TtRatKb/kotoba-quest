// R0: static source only; never boot the application or open user storage.
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {parseCoreCatalog,lexicalKey} from '../language-lab.mjs';
import {auditCoreLexicalQuality} from './audit-core-lexical-quality.mjs';
import {expressions} from '../content/language/expressions.mjs';
import {situations} from '../content/language/situations-v1.mjs';
import {conversations} from '../content/language/conversations-v1.mjs';
import {transferPairs} from '../content/language/conversation-transfer-v1.mjs';
import {contextPack} from '../content/language/core-context-v1.mjs';
import {retryContexts} from '../content/language/core-context-retry-v1.mjs';
import {DAILY_CONTEXTS_V1} from '../content/daily/contexts-v1.mjs';
import {FORMS,CHALLENGES} from '../content/mastery/forms-v1.mjs';
import {SIDE_STORIES} from '../content/hero/side-stories-v1.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const cloud=read('cloud.html'), pack=parseCoreCatalog(read('index.html'));
const group=(rows,key)=>Object.fromEntries([...rows.reduce((m,r)=>{const k=key(r)??'unlabelled';m.set(k,(m.get(k)||0)+1);return m;},new Map())].sort(([a],[b])=>String(a).localeCompare(String(b),'en',{numeric:true})));
const ids=(rows,key='id')=>({total:rows.length,missingId:rows.filter(r=>!r[key]).length,duplicateId:rows.length-new Set(rows.map(r=>r[key])).size});
const missing=(rows,key)=>rows.filter(r=>!r[key]||!r[key].length).length;
const section=(marker,name)=>{const from=cloud.indexOf(marker);const start=cloud.indexOf('const '+name+' = [',from);const end=cloud.indexOf(name==='LESSONS'?'\n      ].map':'\n      ];',start);if(from<0||start<0||end<0)throw Error(marker+' '+name);return cloud.slice(start,end)+'\n      ];';};
const pure=(code,name)=>runInNewContext(code+'\n'+name,{}, {timeout:3000});
const literal=(name,after='')=>{const start=cloud.indexOf('const '+name+' = ',cloud.indexOf(after));if(start<0)throw Error(name);const line=cloud.slice(start,cloud.indexOf('\n',start));return JSON.parse(line.slice(line.indexOf(' = ')+3).replace(/;\s*$/,''));};
const grammar=pure(section('function grammarPathBootstrap()', 'POINTS'),'POINTS');
const pstart=cloud.indexOf('function particlePathBootstrap()');
const phead=cloud.indexOf('const R = (surface, reading =',pstart);
const pend=cloud.indexOf('const POINTS = [',phead);
const particles=pure(cloud.slice(phead,pend)+section('function particlePathBootstrap()','POINTS'),'POINTS');
const kanji=literal('KANJI','function kanjiPilotBootstrap()');
const components=literal('COMPONENTS','function kanjiPilotBootstrap()');
const storyGrammar=literal('STORY_GRAMMAR_CURRICULUM');
const n4='function n4AdaptiveRecapBootstrap()';
const catalog=literal('CATALOG',n4), questions=literal('QUESTIONS',n4), bridge=literal('BRIDGE_CATALOG',n4), bridgeQ=literal('BRIDGE_QUESTIONS',n4);
const listening=pure(section('function listeningLabBootstrap()','LESSONS'),'LESSONS');
const shadow=pure(section('function productionLabBootstrap()','SHADOWING'),'SHADOWING');
const writing=pure(section('function productionLabBootstrap()','WRITING'),'WRITING');
const coreKeys=new Set(pack.entries.map(r=>lexicalKey(r.word,r.reading)));
const mastery=Object.values(FORMS).flat();
const builtIn=literal('BUILT_IN','function core2000PackBootstrap()');
const builtKeys=new Set(builtIn.map(r=>lexicalKey(r[0],r[1])));
const story=literal('BUILT_IN_PACK','function storyReaderBootstrap()');
const guidedStart=cloud.indexOf('const GUIDED_GRAMMAR_CHOICES = {');
const guidedEnd=cloud.indexOf('\n};',guidedStart);
const guided=pure(cloud.slice(guidedStart,guidedEnd)+'\n};','GUIDED_GRAMMAR_CHOICES');
const refs=new Map(storyGrammar.map(r=>[r.openId,r.jlpt]));
const result={
 core:{...auditCoreLexicalQuality(pack).summary,jlptLabels:group(pack.entries,r=>r.jlpt),levelCount:new Set(pack.entries.map(r=>r.level)).size,packMetadata:Object.keys(pack),audioFields:pack.entries.filter(r=>r.audio||r.audioUrl).length},
 legacyBuiltIn:{total:builtIn.length,uniqueLexemes:builtKeys.size,overlapCore:[...builtKeys].filter(k=>coreKeys.has(k)).length,missingMeaning:builtIn.filter(r=>!r[2]).length},
 kanji:{...ids(kanji),bands:group(kanji,r=>r.jlpt),missingMeanings:missing(kanji,'meanings'),missingReadings:missing(kanji,'readings'),duplicateCharacters:kanji.length-new Set(kanji.map(r=>r.char)).size,components:ids(components)},
 grammar:{...ids(grammar),courseLevels:group(grammar,r=>r.level),explicitBands:group(grammar,r=>r.jlpt),storyCrossrefBands:group(grammar,r=>refs.get(r.id)),storyIndex:ids(storyGrammar),storyBands:group(storyGrammar,r=>r.jlpt),formationExamples:grammar.reduce((n,r)=>n+(r.formation?.length||0),0),missingFormation:missing(grammar,'formation'),missingTarget:grammar.flatMap(r=>r.formation??[]).filter(r=>!r.highlight).length,sourceLabels:group(grammar,r=>r.deepDive?.sourceLabel?'attributed':'unlabelled'),guidedChoiceKeys:Object.keys(guided).length},
 particles:{...ids(particles),courseLevels:group(particles,r=>r.level),examples:particles.reduce((n,r)=>n+r.examples.length,0),missingAccepted:missing(particles,'accepted')},
 n4:{catalog:ids(catalog),active:catalog.filter(r=>r.active&&!r.aliasOf).length,bridge:ids(bridge),questions:ids(questions),bridgeQuestions:ids(bridgeQ),missingCorrect:[...questions,...bridgeQ].filter(r=>!Number.isInteger(r.correct)||!r.choices?.[r.correct]).length},
 language:{expressions:ids(expressions),tracks:group(expressions,r=>r.track),exactCoreMatches:expressions.filter(r=>coreKeys.has(lexicalKey(r.word,r.reading))).length,duplicateLexeme:expressions.length-new Set(expressions.map(r=>lexicalKey(r.word,r.reading))).size,missingTarget:missing(expressions,'answer'),situations:ids(situations),conversations:ids(conversations),turns:conversations.reduce((n,r)=>n+r.turns.length,0),transferTasks:transferPairs.length*2,coreContext:contextPack.cards.length,retryContext:Object.keys(retryContexts).length,dailyContexts:ids(DAILY_CONTEXTS_V1.records)},
 immersion:{listening:ids(listening),bands:group(listening,r=>r.level),questions:listening.reduce((n,r)=>n+r.questions.length,0),externalMedia:group(listening,r=>r.media.type),shadowing:ids(shadow),shadowingBands:group(shadow,r=>r.level),writing:ids(writing),writingBands:group(writing,r=>r.level),heroScenes:ids(SIDE_STORIES),storyPackKeys:Object.keys(story),storyChapters:story.chapters?.length??null,storyScenes:story.scenes?.length??null},
 mastery:{...ids(mastery),skills:group(mastery,r=>r.skill),kinds:group(mastery,r=>r.kind),bands:group(mastery,r=>r.jlpt),challenges:ids(CHALLENGES)}
};
console.log(JSON.stringify(result,null,2));
