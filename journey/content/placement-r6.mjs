/* Independent calibration samples, not copies of lesson/checkpoint prompts. */
import {ITEMS as BASE} from './placement-bank.mjs';
import {ALL_OBJECTIVE_BY_ID} from './curriculum-r6.mjs';
export const R6_BANK_VERSION='journey-placement-v2';
const source={origin:'original-journey-editorial',rights:'original-project-content',version:R6_BANK_VERSION,review:'editorial-self-reviewed-not-calibrated'};
const tr=(de,en)=>({de,en}),items=[];
function add(key,skill,band,direction,config){
 const objectiveId='journey:'+key,o=ALL_OBJECTIVE_BY_ID[objectiveId];
 if(!o||o.band!==band||!o.skills.includes(skill))throw Error('Invalid placement objective '+key);
 const id='jp-place-v2-'+band.toLowerCase()+'-'+skill;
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
choice('first-day:store','vocabularyReception','N5',rec,'【店】でお茶を買いました。',['Laden','Büro','Küche','Schule'],['shop','office','kitchen','school']);
typed('first-day:buy','vocabularyProduction','N5',prod,tr('本を＿＿。 (kaufen, Grundform)','本を＿＿。 (buy, dictionary form)'),['買う','かう']);
typed('first-day:time','kanji','N5',read,'一緒に勉強する【時間】を決める。',['じかん'],'read-jp');
typed('first-day:te-request','grammar','N5',prod,tr('ドアを＿＿ください。 (閉める, bitte schließen)','ドアを＿＿ください。 (閉める, please close)'),['閉めて','しめて'],'jp-form','conjugation');
choice('first-day:read-hours','reading','N5',tr('Wann beginnt das Frühstück?','When does breakfast start?'),'朝ご飯は七時から九時までです。昼ご飯は十二時からです。',['7 Uhr','9 Uhr','12 Uhr','6 Uhr'],['7 am','9 am','noon','6 am']);
choice('first-day:listen-meet','listening','N5',tr('Wo soll man warten?','Where should you wait?'),'学校の入口で待っていてね。三時に行くから。',['Am Schuleingang','Im Zug','Im Supermarkt','Zu Hause'],['At the school entrance','On the train','At the supermarket','At home']);

choice('travel:transfer','vocabularyReception','N4',rec,'【乗り換え】の案内を見ました。',['Umstieg','Ankunft','Sitzplatz','Verspätung'],['transfer','arrival','seat','delay']);
typed('travel:delay','vocabularyProduction','N4',prod,tr('急な用事で授業に＿＿可能性がある。 (sich verspäten, Grundform)','急な用事で授業に＿＿可能性がある。 (be late, dictionary form)'),['遅れる','おくれる']);
typed('travel:arrival','kanji','N4',read,'列車の【到着】を知らせる放送があった。',['とうちゃく'],'read-jp');
typed('travel:decision','grammar','N4',prod,tr('荷物が多いので、タクシーで行く＿＿した。 (eigene Entscheidung)','荷物が多いので、タクシーで行く＿＿した。 (own decision)'),['ことに'],'jp-form','grammar');
choice('travel:read-route','reading','N4',tr('Wo kann man das Ticket kaufen?','Where can you buy the ticket?'),'今日、駅の窓口は休みです。切符は外の機械で買えます。分からない場合は係員に聞いてください。',['Am Automaten draußen','Am Schalter','Nur online','Im Zug'],['At the machine outside','At the counter','Online only','On the train']);
choice('travel:listen-route','listening','N4',tr('Welche Änderung wird angekündigt?','What change is announced?'),'午後のバスツアーは予定より三十分早く出発します。ホテルのロビーに一時半までに集まってください。',['Die Abfahrt ist früher','Die Tour wird abgesagt','Treffpunkt ist der Flughafen','Die Abfahrt ist später'],['Departure is earlier','The tour is cancelled','Meet at the airport','Departure is later']);

choice('work:adjust','vocabularyReception','N3',rec,'人数が変わったため、計画の【調整】を行う。',['Anpassung','Ablehnung','Abschluss','Auswertung'],['adjustment','rejection','completion','analysis']);
typed('work:in-advance','vocabularyProduction','N3',prod,tr('訪問の目的を＿＿伝えておいた。 (im Voraus)','訪問の目的を＿＿伝えておいた。 (in advance)'),['事前に','じぜんに']);
typed('work:response','kanji','N3',read,'苦情への【対応】を改善する必要がある。',['たいおう'],'read-jp');
typed('work:habit','grammar','N3',prod,tr('重要な連絡は必ず記録する＿＿しています。 (bewusstes Bemühen)','重要な連絡は必ず記録する＿＿しています。 (conscious effort)'),['ように'],'jp-form','grammar');
choice('work:read-work','reading','N3',tr('Was ist vor der Teilnahme erforderlich?','What is required before participating?'),'説明会への参加は無料ですが、席に限りがあります。参加希望者は前日までにフォームに名前を入力してください。',['Bis zum Vortag anmelden','Ein Ticket kaufen','Ein Dokument mitbringen','Vor Ort bezahlen'],['Register by the previous day','Buy a ticket','Bring a document','Pay on site']);
choice('work:listen-work','listening','N3',tr('Warum wird die Aufgabe anders verteilt?','Why is the task reassigned?'),'田中さんは午前中に別の打ち合わせがあるため、受付は私が担当することになりました。田中さんは午後から合流します。',['Tanaka hat vormittags einen anderen Termin','Tanaka ist krank','Die Veranstaltung fällt aus','Es gibt keinen Empfang'],['Tanaka has another meeting in the morning','Tanaka is ill','The event is cancelled','There is no reception']);

choice('decisions:burden','vocabularyReception','N2',rec,'制度導入に伴う現場の【負担】を分析する。',['Belastung','Zustimmung','Erleichterung','Verteilung'],['burden','approval','relief','distribution']);
typed('decisions:on-hold','vocabularyProduction','N2',prod,tr('検討に必要な資料が不足しているため採用を＿＿。 (vorläufig nicht umsetzen, Grundform)','検討に必要な資料が不足しているため採用を＿＿。 (defer, dictionary form)'),['見送る','みおくる']);
typed('decisions:consideration','kanji','N2',read,'障害のある利用者への【配慮】を欠かしてはならない。',['はいりょ'],'read-jp');
typed('decisions:based-on','grammar','N2',prod,tr('専門家からの指摘＿＿、計画を見直す。 (unter Berücksichtigung, mit 踏まえる)','専門家からの指摘＿＿、計画を見直す。 (taking into account, use 踏まえる)'),['を踏まえて','をふまえて'],'jp-form','grammar');
choice('decisions:read-arguments','reading','N2',tr('Welche Voraussetzung sieht der Text für die Einführung?','What condition does the text identify for implementation?'),'新しい評価制度は公平性を高める可能性がある。しかし、基準が曖昧なままでは、かえって評価者による差が広がりかねない。まず基準を明確にし、評価者間で認識を共有することが不可欠だ。',['Klare Kriterien und gemeinsames Verständnis','Sofortige Einführung ohne Kriterien','Alle Bewertungen abschaffen','Nur erfahrene Mitarbeitende beurteilen'],['Clear criteria and shared understanding','Immediate implementation without criteria','Abolish all evaluations','Assess experienced staff only']);
choice('decisions:listen-arguments','listening','N2',tr('Welche Einschränkung macht die Person?','What qualification does the speaker make?'),'参加者からの満足度は高かったものの、回答率は三割程度でした。この結果だけで全員に好評だったと判断するのは避けた方がいいと思います。',['Die Rücklaufquote war gering','Die Zufriedenheit war niedrig','Niemand nahm teil','Alle antworteten'],['The response rate was low','Satisfaction was low','No one participated','Everyone responded']);
const freeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
export const R6_PLACEMENT_ITEMS=freeze(items);
export const ALL_PLACEMENT_ITEMS=Object.freeze([...BASE,...R6_PLACEMENT_ITEMS]);
export const ALL_PLACEMENT_BY_ID=Object.freeze(Object.fromEntries(ALL_PLACEMENT_ITEMS.map(i=>[i.id,i])));
