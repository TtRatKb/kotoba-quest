/* Independent calibration samples, not copies of lesson/checkpoint prompts. */
import {ALL_PLACEMENT_ITEMS as BASE} from './placement-r6.mjs';
import {ALL_OBJECTIVE_BY_ID} from './curriculum-r6b.mjs';
export const R6B_BANK_VERSION='journey-placement-v3';
const source={origin:'original-journey-editorial',rights:'original-project-content',version:R6B_BANK_VERSION,review:'editorial-self-reviewed-not-calibrated'};
const tr=(de,en)=>({de,en}),items=[];
function add(key,skill,band,direction,config){
 const objectiveId='journey:'+key,o=ALL_OBJECTIVE_BY_ID[objectiveId];
 if(!o||o.band!==band||!o.skills.includes(skill))throw Error('Invalid placement objective '+key);
 const id='jp-place-v3-'+band.toLowerCase()+'-'+skill;
 items.push({id,familyId:id,objectiveId,skill,subskill:skill,band,direction,source,canDo:o.canDo,...config});
}
const rec=tr('Was bedeutet der markierte Ausdruck?','What does the marked expression mean?');
const prod=tr('Ergänze die passende japanische Form.','Supply the matching Japanese form.');
const read=tr('Schreibe die markierte Lesung in Hiragana.','Write the marked reading in hiragana.');
function choice(key,skill,band,prompt,stimulus,de,en){
 add(key,skill,band,'jp-understand',{type:'choice',prompt,...(skill==='listening'?{audioText:stimulus}:{stimulus}),options:de.map((x,i)=>tr(x,en[i])),correct:0});
}
function typed(key,skill,band,prompt,stimulus,accepted,direction='produce-jp',subskill=skill){
 add(key,skill,band,direction,{type:'typed',prompt,stimulus,accepted,model:accepted[0],subskill});
}
choice('relationships:misunderstanding','vocabularyReception','N3',rec,'説明の仕方によっては【誤解】が生まれる。',['Missverständnis','Erwartung','Vertrauen','Zustimmung'],['misunderstanding','expectation','trust','agreement']);
typed('relationships:reserve','vocabularyProduction','N3',prod,tr('困ったときは＿＿必要はありません。 (sich zurückhalten, Grundform)','困ったときは＿＿必要はありません。 (hold back, dictionary form)'),['遠慮する','えんりょする']);
typed('relationships:honest','kanji','N3',read,'自分の気持ちを【素直】に表現する。',['すなお'],'read-jp');
typed('relationships:not-necessarily','grammar','N3',prod,tr('長く待った人が怒っている＿＿。 (nicht unbedingt, ～とは限らない)','長く待った人が怒っている＿＿。 (not necessarily, ～とは限らない)'),['とは限らない','とはかぎらない'],'jp-form','grammar');
choice('relationships:read-conflict','reading','N3',tr('Was war der Grund für den Streit?','What caused the argument?'),'二人は旅行の日程について話し合った。一人は費用が心配だったが、もう一人は旅行自体に反対していると思い込んでいた。予算の話をしてみると、二人とも旅行には行きたいことが分かった。',['Sorge um die Kosten wurde falsch verstanden.','Beide wollten nicht reisen.','Das Reiseziel war unbekannt.','Die Reise war schon bezahlt.'],['Concern about cost was misunderstood.','Neither wanted to travel.','The destination was unknown.','The trip was already paid for.']);
choice('relationships:listen-conflict','listening','N3',tr('Was möchte die zweite Person eigentlich?','What does the second person actually want?'),'「何かアドバイスしようか。」「ありがとう。でも、今日はどうしたらいいか決めたいわけじゃないの。少しだけ話を聞いてくれると助かる。」',['Dass jemand zuhört.','Einen konkreten Rat.','Eine schnelle Entscheidung.','Dass das Gespräch endet.'],['Someone to listen.','Specific advice.','A quick decision.','To end the conversation.']);
choice('education:retention','vocabularyReception','N2',rec,'研修後の技能の【定着】を半年後に調べる。',['Festigung','Übertragung','Unterbrechung','Auswahl'],['retention','transfer','interruption','selection']);
typed('media:verify','vocabularyProduction','N2',prod,tr('推測を＿＿十分な証拠は得られていない。 (untermauern, Grundform)','推測を＿＿十分な証拠は得られていない。 (substantiate, dictionary form)'),['裏付ける','うらづける']);
typed('media:tendency','kanji','N2',read,'長期的な【傾向】を読み取る。',['けいこう'],'read-jp');
typed('education:no-choice','grammar','N2',prod,tr('条件が整わず、調査を延期＿＿。（する） (keine andere Wahl)','条件が整わず、調査を延期＿＿。（する） (no choice)'),['せざるを得ない','せざるをえない'],'jp-form','conjugation');
choice('media:read-media','reading','N2',tr('Was ist für die Bewertung zusätzlich notwendig?','What else is necessary for evaluation?'),'オンライン講座を公開したところ、登録者数は予想を上回った。ただし、登録後に一度も受講しなかった人も含まれている。講座がどの程度活用されたのかを知るには、登録数とは別の指標が必要になる。',['Daten zur tatsächlichen Teilnahme.','Die Prognose der Registrierungen.','Nur die Höhe der Gebühren.','Die Zahl der Veröffentlichungen.'],['Data on actual participation.','The registration forecast.','Only the fee amount.','The number of releases.']);
choice('education:listen-learning','listening','N2',tr('Welche Maßnahme schlägt die Person vor?','What measure does the speaker propose?'),'研修直後のテストでは多くの参加者が高得点を取りましたが、それで知識が定着したとは言えません。しばらく経ってから、同じ内容を別の状況で使えるかどうか確かめる必要があります。',['Später die Anwendung in einem neuen Kontext prüfen.','Den sofortigen Test abschaffen.','Den gleichen Test direkt wiederholen.','Nur die Zufriedenheit messen.'],['Check application in a new context later.','Abolish the immediate test.','Repeat the same test immediately.','Only measure satisfaction.']);
const freeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
export const R6B_PLACEMENT_ITEMS=freeze(items);
export const ALL_PLACEMENT_ITEMS=Object.freeze([...BASE,...R6B_PLACEMENT_ITEMS]);
export const ALL_PLACEMENT_BY_ID=Object.freeze(Object.fromEntries(ALL_PLACEMENT_ITEMS.map(i=>[i.id,i])));
