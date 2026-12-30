/* Journey-authored original editorial placement v1. No source texts copied.
   Bands are approximations, not official JLPT items or calibrated difficulty. */
export const BANK_VERSION='journey-placement-v1';
export const BANDS=Object.freeze(['N5','N4','N3','N2']);
export const SKILLS=Object.freeze(['vocabularyReception','vocabularyProduction','kanji','grammar','reading','listening']);
export const OPEN_SKILLS=Object.freeze(['speaking','writing']);
const source=Object.freeze({origin:'original-journey-editorial',rights:'original-project-content',version:BANK_VERSION,review:'editorial-not-calibrated'});
const tr=(de,en)=>({de,en}), choices=(de,en)=>de.map((d,i)=>tr(d,en[i]));
const data=[];
function add(skill,band,index,config){
 const id='jp-place-v1-'+skill+'-'+band.toLowerCase()+'-'+String(index+1).padStart(2,'0');
 data.push({id,familyId:id,objectiveId:'journey:'+skill+':'+band.toLowerCase()+':'+(index+1),skill,band,direction:config.direction??'jp-understand',subskill:config.subskill??skill,type:config.type??'choice',source,canDo:config.canDo??skill,...config});
}
function vocab(band,receptive,productive){
 receptive.forEach(([jp,de,en],i)=>add('vocabularyReception',band,i,{prompt:tr('Welche Bedeutung passt zum Ausdruck?','Which meaning fits the expression?'),stimulus:jp,options:choices(de,en),correct:0}));
 productive.forEach(([de,en,accepted,jp],i)=>add('vocabularyProduction',band,i,{type:'typed',direction:'produce-jp',prompt:tr('Schreibe den passenden japanischen Ausdruck in der verlangten Form.','Write the matching Japanese expression in the requested form.'),stimulus:tr(de,en),accepted,model:jp??accepted[0]}));
}
vocab('N5',[
 ['入口',['Eingang','Ausgang','Fenster','Treppe'],['entrance','exit','window','stairs']],
 ['今朝',['heute Morgen','gestern Abend','morgen früh','jede Nacht'],['this morning','last night','tomorrow morning','every night']],
 ['切手',['Briefmarke','Fahrkarte','Schlüssel','Schirm'],['postage stamp','ticket','key','umbrella']],
 ['暇',['freie Zeit','viel Geld','Hunger','Kälte'],['free time','lots of money','hunger','cold']],
 ['近く',['in der Nähe','weit entfernt','rechts','draußen'],['nearby','far away','on the right','outside']],
 ['借りる',['ausleihen (nehmen)','verleihen (geben)','zahlen','verkaufen'],['borrow','lend','pay','sell']]
],[
 ['Bahnhof (Nomen)','station (noun)',['駅','えき']],['Regenschirm (Nomen)','umbrella (noun)',['傘','かさ']],
 ['warten (Wörterbuchform)','wait (dictionary form)',['待つ','まつ']],['teuer (i-Adjektiv)','expensive (i-adjective)',['高い','たかい']],
 ['Donnerstag','Thursday',['木曜日','もくようび']],['Wasser (Nomen)','water (noun)',['水','みず']]
]);
vocab('N4',[
 ['間に合う',['rechtzeitig kommen','zu spät kommen','sich verirren','absagen'],['make it in time','be late','get lost','cancel']],
 ['約束',['Verabredung / Versprechen','Reservierungsnummer','Rechnung','Abfahrt'],['appointment / promise','reservation number','bill','departure']],
 ['片付ける',['aufräumen','zerbrechen','verschieben','mieten'],['tidy up','break','postpone','rent']],
 ['残念',['schade','bequem','notwendig','sicher'],['a pity','comfortable','necessary','safe']],
 ['退院',['Entlassung aus dem Krankenhaus','Einweisung ins Krankenhaus','Umzug','Beerdigung'],['discharge from hospital','hospital admission','moving house','funeral']],
 ['急に',['plötzlich','langsam','absichtlich','regelmäßig'],['suddenly','slowly','deliberately','regularly']]
],[
 ['Erfahrung (Nomen, け… )','experience (noun, starting け)',['経験','けいけん']],['Vorbereitung (Nomen, じゅ… )','preparation (noun, starting じゅ)',['準備','じゅんび']],
 ['sich verspäten (Wörterbuchform, お… )','be late (dictionary form, starting お)',['遅れる','おくれる']],['Einladung (Nomen, しょう… )','invitation (noun, starting しょう)',['招待','しょうたい']],
 ['bequem / praktisch (na-Adjektiv, べ… )','convenient (na-adjective, starting べ)',['便利','べんり']],['Brieftasche (Nomen)','wallet (noun)',['財布','さいふ']]
]);
vocab('N3',[
 ['見落とす',['übersehen','zurückblicken','aufheben','nachschlagen'],['overlook','look back','pick up','look up']],
 ['余裕',['Spielraum / Reserve','Zwang','Erinnerung','Vorschrift'],['leeway / margin','constraint','memory','regulation']],
 ['たまたま',['zufällig','absichtlich','endlich','stets'],['by chance','on purpose','finally','constantly']],
 ['納得',['einsichtiges Akzeptieren','Ablehnung','Überraschung','Verdacht'],['understanding and acceptance','rejection','surprise','suspicion']],
 ['見舞い',['Krankenbesuch','Bestellung','Geschäftsreise','Bewerbung'],['visit to someone who is ill','order','business trip','application']],
 ['取り組む',['sich einer Aufgabe widmen','etwas wegwerfen','sich verstecken','aufgeben'],['tackle a task','throw away','hide oneself','give up']]
],[
 ['Einfluss (Nomen, え… )','influence (noun, starting え)',['影響','えいきょう']],['Vorschlag (Nomen, てい… )','proposal (noun, starting てい)',['提案','ていあん']],
 ['etwas vermeiden (Wörterbuchform, さ… )','avoid something (dictionary form, starting さ)',['避ける','さける']],['Begegnung (Nomen: 出… )','encounter (noun: 出… )',['出会い','であい']],
 ['Beweis (Nomen, しょう… )','proof (noun, starting しょう)',['証拠','しょうこ']],['umständlich / lästig (i-Adjektiv, め… )','troublesome (i-adjective, starting め)',['面倒くさい','めんどうくさい']]
]);
vocab('N2',[
 ['見通し',['Aussicht / Prognose','Ausrede','Vermutung ohne Bezug','Rückstand'],['outlook / forecast','excuse','unrelated guess','backlog']],
 ['滞る',['ins Stocken geraten','beschleunigen','verschwinden','abschaffen'],['stall','accelerate','disappear','abolish']],
 ['妥当',['angemessen / plausibel','voreilig','willkürlich','veraltet'],['reasonable / valid','hasty','arbitrary','outdated']],
 ['あえて',['bewusst trotzdem','unbemerkt','allmählich','zwangsläufig'],['deliberately despite the risk','unnoticed','gradually','inevitably']],
 ['促す',['anregen / zu etwas bewegen','unterbrechen','verschweigen','abstreiten'],['encourage / prompt','interrupt','conceal','deny']],
 ['負担',['Belastung','Belohnung','Vorrat','Ausnahme'],['burden','reward','stockpile','exception']]
],[
 ['Kompromiss (Nomen, だ… )','compromise (noun, starting だ)',['妥協','だきょう']],['Vorurteil (Nomen, へ… )','prejudice (noun, starting へ)',['偏見','へんけん']],
 ['etwas vernachlässigen (Wörterbuchform, お… )','neglect something (dictionary form, starting お)',['怠る','おこたる']],['Widerspruch (Nomen, む… )','contradiction (noun, starting む)',['矛盾','むじゅん']],
 ['Ausmaß / Umfang (Nomen, き… )','scale / extent (noun, starting き)',['規模','きぼ']],['zurückhaltend / mäßig (na-Wendung 控え…)','restrained / moderate (expression 控え…)',['控えめ','ひかえめ']]
]);
// Contextual kanji: target span explicitly named; reading tasks accept kana (romaji supported by evaluator).
function kanji(band,rows){rows.forEach(([context,target,reading,de,en],i)=>add('kanji',band,i,i%2===0?{
 type:'typed',subskill:'kanjiReading',direction:'read-jp',prompt:tr('Schreibe die Lesung des markierten Wortes in Kana.','Write the reading of the marked word in kana.'),stimulus:context+' 【'+target+'】',accepted:[reading],model:reading
 }:{subskill:'kanjiMeaning',prompt:tr('Was bedeutet das markierte Wort hier?','What does the marked word mean here?'),stimulus:context+' 【'+target+'】',options:choices(de,en),correct:0}));}
kanji('N5',[
 ['毎日、朝七時に起きます。','毎日','まいにち'],
 ['この店は夜まで開いています。','店','みせ',['Geschäft','Schule','Straße','Haus'],['shop','school','street','house']],
 ['白いシャツを買いました。','白い','しろい'],
 ['駅の左に銀行があります。','左','ひだり',['links','rechts','oben','hinten'],['left','right','above','behind']],
 ['来月、日本へ行きます。','来月','らいげつ'],
 ['父は車で仕事に行きます。','車','くるま',['Auto','Zug','Fahrrad','Bus'],['car','train','bicycle','bus']]
]);
kanji('N4',[
 ['荷物を玄関に置いてください。','荷物','にもつ'],
 ['弟は大学で医学を勉強しています。','医学','いがく',['Medizin','Mathematik','Geschichte','Literatur'],['medicine','mathematics','history','literature']],
 ['明日は試験があります。','試験','しけん'],
 ['旅行の予定を決めました。','旅行','りょこう',['Reise','Unterricht','Besprechung','Feier'],['trip','lesson','meeting','party']],
 ['駅で新聞を買いました。','新聞','しんぶん'],
 ['先生に質問しました。','質問','しつもん',['Frage','Antwort','Anweisung','Entschuldigung'],['question','answer','instruction','apology']]
]);
kanji('N3',[
 ['新しい制度が来年から始まる。','制度','せいど'],
 ['工事のため、この道は通行止めだ。','工事','こうじ',['Bauarbeiten','Wettbewerb','Verkehrsunfall','Feiertag'],['construction work','competition','traffic accident','holiday']],
 ['急な変更にも対応できた。','対応','たいおう'],
 ['結果を詳しく分析した。','分析','ぶんせき',['Analyse','Bewerbung','Genehmigung','Absage'],['analysis','application','permission','cancellation']],
 ['以前より収入が増えた。','収入','しゅうにゅう'],
 ['彼の発言に疑問を感じた。','疑問','ぎもん',['Zweifel / Frage','Dankbarkeit','Wut','Erlaubnis'],['doubt / question','gratitude','anger','permission']]
]);
kanji('N2',[
 ['環境への配慮が求められている。','配慮','はいりょ'],
 ['調査結果は従来の説を覆した。','従来','じゅうらい',['bisher / herkömmlich','vorläufig','zukünftig','zufällig'],['previous / conventional','temporary','future','accidental']],
 ['予算の削減が決まった。','削減','さくげん'],
 ['双方の利害を調整する必要がある。','利害','りがい',['Interessen / Vor- und Nachteile','Unterschiede in der Sprache','Reihenfolge','Zeitplan'],['interests / stakes','language differences','sequence','schedule']],
 ['厳しい批判にも耐えた。','批判','ひはん'],
 ['被害を最小限に抑える対策を取った。','抑える','おさえる',['begrenzen / eindämmen','verstärken','vorhersagen','verteilen'],['limit / suppress','intensify','predict','distribute']]
]);
// Six per band, two each grammar, particle, conjugation. Japanese options for fixed grammatical forms.
const conjugationCue={
 N5:['Setze 会う in die höfliche Vergangenheitsform.','Use the polite past form of 会う.','あいました'],
 N4:['Setze 休む in die て-Form.','Use the て-form of 休む.','やすんで'],
 N3:['Setze 忘れる in die て-Form.','Use the て-form of 忘れる.','わすれて'],
 N2:['Setze 言う in die Form vor ざるを得ない.','Use the form of 言う before ざるを得ない.','いわ']
};
function grammar(band,rows){rows.forEach(([subskill,context,options,de,en],i)=>add('grammar',band,i,i===2?{
 subskill,type:'typed',direction:'jp-form',prompt:tr(...conjugationCue[band].slice(0,2)),stimulus:context,accepted:[options[0],conjugationCue[band][2]],model:options[0]
 }:{subskill,type:'choice',direction:'jp-form',prompt:tr(de??'Welche Ergänzung passt am besten?',en??'Which completion fits best?'),stimulus:context,options:options.map(x=>tr(x,x)),correct:0}));}
grammar('N5',[
 ['particle','私は毎朝七時（　）起きます。',['に','を','で','が']],
 ['particle','図書館（　）本を読みます。',['で','を','が','と']],
 ['conjugation','昨日、友達に（　）。',['会いました','会います','会いません','会うでしょう']],
 ['conjugation','今日は暑く（　）です。',['ない','なかったら','ありませんでしたか','なくても']],
 ['grammar','明日、映画を（　）か。',['見ません','見ました','見ないで','見ながら'],'Lade jemanden ins Kino ein.','Invite someone to watch a film.'],
 ['grammar','机の上に猫が（　）。',['います','あります','します','です']]
]);
grammar('N4',[
 ['particle','弟は私（　）背が高い。',['より','まで','へ','しか']],
 ['particle','夕方まで（　）宿題を終わらせる。',['に','を','が','で']],
 ['conjugation','少し（　）もいいですか。',['休んで','休む','休みます','休んだ']],
 ['conjugation','毎日練習したので、漢字が（　）ようになった。',['読める','読んだ','読みます','読まない']],
 ['grammar','雨が（　）ので、傘を持って出ます。',['降りそうな','降りそうだ','降りそうで','降りそうに']],
 ['grammar','電車が来るまで、ここで（　）つもりです。',['待つ','待って','待ったら','待ちます']]
]);
grammar('N3',[
 ['particle','この問題（　）、皆の意見を聞きたい。',['について','に沿って','に先立って','に反して']],
 ['particle','天気（　）、遠足を延期することもある。',['によっては','に対しても','に加えては','に比べても']],
 ['conjugation','資料を家に（　）しまった。',['忘れて','忘れる','忘れ','忘れたら']],
 ['conjugation','もう少し早く（　）ばよかった。',['出れ','出る','出て','出た'],'Vervollständige die Konditionalform von 出る.','Complete the conditional form of 出る.'],
 ['grammar','忙しいからといって、休みたくない（　）。',['わけではない','わけにはいかない','に違いない','ことになった']],
 ['grammar','会議が終わり（　）、連絡します。',['次第','ながら','そうに','がち']]
]);
grammar('N2',[
 ['particle','台風の接近（　）、イベントは中止となった。',['に伴い','に反して','に先駆け','に基づかず']],
 ['particle','結果のいかん（　）、調査を続ける。',['にかかわらず','に限って','に至って','に先だって']],
 ['conjugation','あの状況では、そう（　）ざるを得なかった。',['言わ','言い','言う','言え']],
 ['conjugation','ここまで来たのだから、最後まで（　）抜こう。',['やり','やって','やる','やら']],
 ['grammar','謝った（　）、相手の信頼がすぐ戻るとは限らない。',['ところで','ばかりに','そばから','あげく']],
 ['grammar','説明の仕方（　）、相手の理解度は大きく変わる。',['次第で','にもまして','にほかならず','をよそに']]
]);
// Original independent reading and speech texts. Responses are four options, first correct in source, randomized in UI.
function comprehension(skill,band,rows){rows.forEach(([text,deQ,enQ,de,en],i)=>add(skill,band,i,{type:'choice',subskill:skill,prompt:tr(deQ,enQ),...(skill==='reading'?{stimulus:text}:{audioText:text}),options:choices(de,en),correct:0}));}
comprehension('reading','N5',[
 ['山田さんは土曜日に働きます。日曜日は休みです。','Wann hat Yamada frei?','When is Yamada off?',['Sonntag','Samstag','Montag','Freitag'],['Sunday','Saturday','Monday','Friday']],
 ['このバスは駅に行きません。駅へは青いバスに乗ってください。','Welcher Bus fährt zum Bahnhof?','Which bus goes to the station?',['Der blaue','Dieser Bus','Keiner','Der rote'],['The blue one','This bus','Neither','The red one']],
 ['牛乳は冷蔵庫にあります。パンはテーブルの上です。','Wo ist das Brot?','Where is the bread?',['Auf dem Tisch','Im Kühlschrank','In der Tasche','Unter dem Tisch'],['On the table','In the fridge','In the bag','Under the table']],
 ['今、九時です。店は十時に開きます。','Wann öffnet der Laden?','When does the shop open?',['Zehn Uhr','Neun Uhr','Elf Uhr','Acht Uhr'],['Ten','Nine','Eleven','Eight']],
 ['田中さんは犬が好きですが、猫はあまり好きではありません。','Was mag Tanaka?','What does Tanaka like?',['Hunde','Katzen','Vögel','Keine Tiere'],['Dogs','Cats','Birds','No animals']],
 ['今日は雨です。公園へ行かないで、家で本を読みます。','Was macht die Person?','What will the person do?',['Zu Hause lesen','Im Park lesen','Schwimmen','Einkaufen'],['Read at home','Read in the park','Swim','Shop']]
]);
comprehension('reading','N4',[
 ['明日の授業は先生の都合で午後からになります。午前中は来なくてもいいです。','Wann beginnt morgen der Unterricht?','When does class start tomorrow?',['Nachmittags','Morgens','Gar nicht','Am Abend'],['Afternoon','Morning','Not at all','Evening']],
 ['図書館の本は二週間借りられます。長く借りたい人は、返す日までに受付で手続きをしてください。','Was muss man zur Verlängerung tun?','How do you extend the loan?',['Vor Ablauf am Schalter fragen','Buch erneut kaufen','Zwei Wochen warten','Nichts tun'],['Arrange it at the desk by the due date','Buy the book again','Wait two weeks','Nothing']],
 ['母は手をけがしたので、今週は私が夕食を作っています。来週には母も料理できると思います。','Warum kocht die Person?','Why is the speaker cooking?',['Die Mutter hat sich an der Hand verletzt','Die Mutter ist verreist','Sie lernen beruflich kochen','Es gibt kein Restaurant'],['Mother injured her hand','Mother is away','They are training as a cook','No restaurant is available']],
 ['朝は混むので、駅まで自転車で行ったほうが早いです。ただし雨の日はバスを使います。','Wann nutzt die Person den Bus?','When does the person use the bus?',['Bei Regen','Jeden Morgen','Nur nachts','Nie'],['On rainy days','Every morning','Only at night','Never']],
 ['新しい靴を注文したが、サイズが合わなかった。交換するには商品とレシートが必要だ。','Was wird für den Umtausch benötigt?','What is needed for an exchange?',['Ware und Beleg','Nur der Beleg','Nur der Karton','Ein neues Konto'],['Product and receipt','Only the receipt','Only the box','A new account']],
 ['友達は来月帰国するので、その前に一緒に写真を撮ることにした。','Was planen die Freunde?','What do the friends plan?',['Vor der Rückkehr Fotos machen','Nach der Rückkehr reisen','Eine Kamera verkaufen','Gemeinsam umziehen'],['Take photos before the return','Travel after the return','Sell a camera','Move together']]
]);
comprehension('reading','N3',[
 ['駅前の店は最近、閉店時間を一時間早めた。客が減ったからではなく、従業員の負担を減らすためだという。','Warum schließt der Laden früher?','Why did the store start closing earlier?',['Um Mitarbeitende zu entlasten','Wegen weniger Kundschaft','Wegen Umbau','Wegen höherer Miete'],['To reduce staff workload','Because of fewer customers','For renovation','Because of higher rent']],
 ['発表の資料は完成したものの、練習する時間がほとんどなかった。内容よりも、話す順番が心配だ。','Was bereitet Sorge?','What is the speaker worried about?',['Die Reihenfolge des Vortrags','Fehlende Materialien','Das Thema','Die Raumgröße'],['The order of the presentation','Missing materials','The topic','Room size']],
 ['町では、使わなくなった服を集める会が開かれる。集まった服は売らず、必要としている人に無料で届ける予定だ。','Was geschieht mit der Kleidung?','What will happen to the clothes?',['Sie wird kostenlos weitergegeben','Sie wird verkauft','Sie wird recycelt','Sie bleibt im Rathaus'],['It will be given away','It will be sold','It will be recycled','It stays at town hall']],
 ['彼は何でも自分で解決しようとする。しかし、相談したほうが早く答えが見つかる場合もあることに気づいた。','Welche Einsicht hat er?','What did he realize?',['Rat einholen kann Zeit sparen','Allein arbeiten ist immer besser','Er soll keine Entscheidungen treffen','Andere kennen immer die Antwort'],['Asking for advice can save time','Working alone is always better','He should make no decisions','Others always know the answer']],
 ['山に登る予定だったが、午後から風が強くなる見込みだ。無理をせず、今回は近くの博物館を見学することにした。','Welche Entscheidung wurde getroffen?','What was decided?',['Das Museum besuchen','Trotz Wind wandern','Früher auf den Berg','Die gesamte Reise absagen'],['Visit the museum','Hike despite the wind','Climb earlier','Cancel the entire trip']],
 ['オンラインでの申込みは便利だが、受付直後はアクセスが集中しやすい。時間をずらすと手続きが進みやすい。','Was empfiehlt der Text?','What does the text recommend?',['Zu einer anderen Zeit anmelden','Immer persönlich anmelden','Den Browser wechseln','Am ersten Tag verzichten'],['Apply at a different time','Always apply in person','Change browsers','Skip the first day']]
]);
comprehension('reading','N2',[
 ['新しい制度は手続きの簡素化を目的としているが、利用者の事情が一律に扱われれば、かえって支援を必要とする人が取り残されるおそれがある。','Welche Gefahr wird genannt?','What risk is mentioned?',['Menschen mit besonderem Unterstützungsbedarf könnten übersehen werden','Das Verfahren wird sicher länger','Alle erhalten zu viel Hilfe','Die Nutzung wird verboten'],['People who need particular support may be left behind','Processing will definitely take longer','Everyone gets too much help','Use will be banned']],
 ['調査では若者の参加率が上がった。しかし、参加者の募集方法が前年と異なるため、数字の変化をそのまま意識の変化とみなすことはできない。','Warum ist Vorsicht bei der Interpretation nötig?','Why should the figures be interpreted cautiously?',['Die Rekrutierung hat sich geändert','Es nahmen keine jungen Leute teil','Die Zahlen wurden gefälscht','Die Studie betraf nur ältere Menschen'],['Recruitment changed','No young people participated','The figures were falsified','The study covered only older people']],
 ['一見すると古い設備をすべて取り替えるのが効率的に思える。だが、修理で十分対応できる箇所まで交換すれば、費用も廃棄物も増える。','Was ist die implizite Empfehlung?','What is implicitly recommended?',['Prüfen, wo Reparatur genügt','Alles sofort ersetzen','Nichts warten','Nur die neuesten Geräte kaufen'],['Check where repair is sufficient','Replace everything immediately','Do no maintenance','Buy only the latest equipment']],
 ['意見が一致すること自体を目標とすると、少数の意見が述べにくくなる。むしろ、違いを明確にした上で合意できる範囲を探すことが重要だ。','Was hält der Autor für wichtig?','What does the author consider important?',['Unterschiede benennen und gemeinsame Bereiche suchen','Abweichende Ansichten vermeiden','Sofort abstimmen','Alle zu einer Meinung verpflichten'],['Clarify differences and find common ground','Avoid dissenting views','Vote immediately','Require one opinion']],
 ['短時間で結論を出すことが評価されがちな職場でも、検討を省いた結果の手戻りに時間がかかるなら、実際の効率は高いとは言えない。','Worauf weist der Text hin?','What does the text point out?',['Schnelle Entscheidungen können durch Nacharbeit ineffizient werden','Nacharbeit ist immer schneller','Entscheidungen sollten grundlos verzögert werden','Effizienz ist unwichtig'],['Fast decisions can become inefficient through rework','Rework is always faster','Decisions should be delayed for no reason','Efficiency is unimportant']],
 ['地域の魅力を発信する取り組みには観光客を増やす効果が期待される一方、住民の日常生活との調和を欠けば、長期的な支持を得るのは難しい。','Welche Bedingung ist für langfristige Unterstützung wichtig?','What condition matters for long-term support?',['Rücksicht auf den Alltag der Bewohner','Möglichst viele Besucher um jeden Preis','Keine Werbung für die Region','Ausschließlich ausländische Touristen'],['Respect residents’ daily lives','As many visitors as possible at any cost','No promotion of the region','Only foreign tourists']]
]);
comprehension('listening','N5',[
 ['すみません、コーヒーを二つとケーキを一つください。','Wie viele Kaffees werden bestellt?','How many coffees are ordered?',['Zwei','Einer','Drei','Keiner'],['Two','One','Three','None']],
 ['明日は火曜日ですね。学校は休みです。','An welchem Tag ist die Schule geschlossen?','Which day is school closed?',['Dienstag','Montag','Mittwoch','Samstag'],['Tuesday','Monday','Wednesday','Saturday']],
 ['この電車は大阪まで行きます。京都へ行く電車は隣です。','Welchen Zug braucht man nach Kyoto?','Which train goes to Kyoto?',['Den nebenan','Diesen','Keinen','Den nächsten Bus'],['The one next to this one','This one','Neither','The next bus']],
 ['すみません、りんごは一つ百円です。みかんは五十円です。','Was kostet ein Apfel?','What does one apple cost?',['100 Yen','50 Yen','150 Yen','200 Yen'],['100 yen','50 yen','150 yen','200 yen']],
 ['今日は寒いですね。窓を閉めてもいいですか。','Was möchte die Person tun?','What does the speaker want to do?',['Das Fenster schließen','Die Tür öffnen','Heizung ausschalten','Hinausgehen'],['Close the window','Open the door','Turn off the heating','Go outside']],
 ['あしたの朝、八時半にホテルの前で会いましょう。','Wann treffen sie sich?','When will they meet?',['8:30 Uhr','8:00 Uhr','9:30 Uhr','7:30 Uhr'],['8:30','8:00','9:30','7:30']]
]);
comprehension('listening','N4',[
 ['すみません、予約していた佐藤です。三人の予定でしたが、一人来られなくなりました。二人でお願いします。','Für wie viele Personen wird jetzt ein Platz benötigt?','How many people need seats now?',['Zwei','Drei','Eine','Vier'],['Two','Three','One','Four']],
 ['木曜日に荷物が届く予定ですが、午前中は出かけています。午後に来てもらえますか。','Wann soll das Paket kommen?','When should the parcel arrive?',['Donnerstagnachmittag','Donnerstagmorgen','Mittwochabend','Freitagmorgen'],['Thursday afternoon','Thursday morning','Wednesday evening','Friday morning']],
 ['昨日は頭が痛かったので、早く寝ました。今はもう大丈夫ですが、今日は運動をしないことにします。','Was hat die Person heute entschieden?','What has the speaker decided today?',['Keinen Sport zu machen','Zum Arzt zu gehen','Früh aufzustehen','Sport zu machen'],['Not to exercise','Go to the doctor','Get up early','Exercise']],
 ['このシャツは少し大きいですね。もう一つ小さいサイズがあれば、そちらを試してみたいです。','Was möchte die Person?','What does the speaker want?',['Eine kleinere Größe anprobieren','Eine größere Größe','Ein anderes Hemd kaufen','Das Hemd zurückgeben'],['Try a smaller size','A larger size','Buy another shirt','Return the shirt']],
 ['駅まで歩くと二十分かかります。時間がないなら、あそこからタクシーに乗ったほうがいいですよ。','Welcher Rat wird gegeben?','What advice is given?',['Bei Zeitmangel ein Taxi nehmen','Immer zu Fuß gehen','Den Bus abwarten','Am Bahnhof bleiben'],['Take a taxi if short on time','Always walk','Wait for the bus','Stay at the station']],
 ['映画は七時からですが、その前に食事をしませんか。六時に映画館の近くで会いましょう。','Warum treffen sie sich um sechs?','Why meet at six?',['Vor dem Film essen','Noch einen Film sehen','Karten umtauschen','Nach Hause gehen'],['Eat before the film','See another film','Exchange tickets','Go home']]
]);
comprehension('listening','N3',[
 ['今日の打ち合わせですが、資料がまだ届いていないため、午後に変更してもらいました。場所はそのままです。','Was wurde geändert?','What was changed?',['Die Uhrzeit','Der Ort','Die Teilnehmenden','Das Thema'],['The time','The venue','Participants','The topic']],
 ['申し込んだ講座が定員に達してしまったそうです。来月同じ講座が開かれるので、そちらに申し込むつもりです。','Warum wartet die Person bis nächsten Monat?','Why is the speaker waiting until next month?',['Der Kurs ist ausgebucht','Der Kurs wurde abgeschafft','Die Person hat kein Interesse','Der Lehrer ist zu teuer'],['The course is full','The course was abolished','The speaker is not interested','The teacher is too expensive']],
 ['便利になったのは確かですが、操作が複雑で、慣れるまで時間がかかりそうです。最初のうちは説明書を見ながら使います。','Was ist das Problem?','What is the problem?',['Die Bedienung ist kompliziert','Das Gerät ist kaputt','Es gibt keine Anleitung','Das Gerät ist zu langsam'],['The controls are complicated','The device is broken','There is no manual','The device is too slow']],
 ['雨の予報だったので参加者は少ないと思っていましたが、予想に反して会場はほぼ満席でした。','Wie war die Besucherzahl?','How many people attended?',['Fast ausverkauft / voll','Niemand kam','Weniger als erwartet','Genau die Hälfte'],['Almost full','Nobody came','Fewer than expected','Exactly half']],
 ['修理には一週間ほどかかりますが、その間は代わりの機器を無料でお貸しできます。','Was wird während der Reparatur angeboten?','What is offered during the repair?',['Ein kostenloses Ersatzgerät','Eine Rückzahlung','Eine neue Rechnung','Eine kostenlose Reparatur'],['A free loan device','A refund','A new bill','A free repair']],
 ['道が混んでいるらしいから、先に会議を始めておいて。着いたら途中から参加するね。','Was sollen die anderen tun?','What should the others do?',['Ohne die Person anfangen','Auf die Person warten','Das Treffen absagen','Den Ort verlegen'],['Start without the speaker','Wait for the speaker','Cancel the meeting','Change the venue']]
]);
comprehension('listening','N2',[
 ['売上が伸びたのは新商品の効果もありますが、値引きによる一時的な増加の可能性も否定できません。来月以降の動きを見て判断したいと思います。','Warum will die Person mit dem Urteil warten?','Why does the speaker want to wait before judging?',['Der Anstieg könnte vorübergehend sein','Die Verkäufe sind eingebrochen','Es fehlen alle Daten','Das neue Produkt wurde zurückgerufen'],['The increase might be temporary','Sales collapsed','All data are missing','The new product was recalled']],
 ['今回の変更については、費用が抑えられる反面、現場の作業が増えるという指摘がありました。実施する前に負担の程度を確認する必要があります。','Was muss vor der Umsetzung geklärt werden?','What must be checked before implementation?',['Wie stark die Arbeitsbelastung steigt','Ob die Kosten steigen','Ob die Idee öffentlich bekannt ist','Wer die Änderung erfunden hat'],['How much the workload increases','Whether costs rise','Whether the idea is public','Who invented the change']],
 ['応募者の経験年数だけで判断するのではなく、これまでどのような課題に取り組み、何を身につけてきたかにも注目したいです。','Was soll zusätzlich berücksichtigt werden?','What else should be considered?',['Bewältigte Aufgaben und erworbene Fähigkeiten','Nur das Alter','Nur die Dauer der Ausbildung','Ausschließlich die letzte Stelle'],['Challenges tackled and skills acquired','Only age','Only training duration','Only the most recent job']],
 ['短期的には計画を見直すことで遅れが生じますが、問題を抱えたまま進めるより、結果的に時間を節約できると考えています。','Warum befürwortet die Person die Überarbeitung?','Why does the speaker support revising the plan?',['Sie könnte langfristig Zeit sparen','Sie verhindert jede Verzögerung','Die Änderung ist gesetzlich vorgeschrieben','Die Arbeit endet dadurch sofort'],['It may save time in the long run','It prevents all delays','It is legally required','It ends the work immediately']],
 ['説明会に参加できなかった方にも情報が行き渡るよう、資料の配布に加え、質問を受け付ける期間を設けることにしました。','Welche zusätzliche Maßnahme wird angekündigt?','What additional measure was announced?',['Ein Zeitraum für Fragen','Ein zweites verpflichtendes Treffen','Eine Teilnahmegebühr','Eine Prüfung'],['A period for questions','A second compulsory meeting','An attendance fee','An exam']],
 ['数値だけ見ると目標を達成したように思えますが、その過程で品質が低下していないか、別の指標と合わせて評価すべきでしょう。','Was empfiehlt die Person?','What does the speaker recommend?',['Auch Qualitätsindikatoren berücksichtigen','Nur das Zielergebnis ansehen','Qualität reduzieren','Alle Kennzahlen ignorieren'],['Consider quality indicators too','Look only at the target figure','Reduce quality','Ignore every metric']]
]);
const openPrompts={
 N5:[['Stelle dich kurz vor und nenne eine Sache, die du magst.','Introduce yourself briefly and name something you like.'],['Schreibe drei Sätze über deinen Tagesablauf.','Write three sentences about your daily routine.']],
 N4:[['Erkläre, was du am Wochenende vorhast und warum.','Explain your weekend plans and why.'],['Schreibe eine kurze Nachricht, um eine Verabredung zu verschieben.','Write a short message to reschedule an appointment.']],
 N3:[['Beschreibe eine Erfahrung und wie sich deine Meinung dadurch verändert hat.','Describe an experience and how it changed your opinion.'],['Schreibe eine begründete Empfehlung für einen Ort oder ein Hobby.','Write a recommendation for a place or hobby and explain why.']],
 N2:[['Vergleiche zwei Möglichkeiten zu arbeiten oder zu lernen und nenne einen Einwand.','Compare two ways of working or studying and mention a counterargument.'],['Schreibe einen kurzen argumentativen Text über eine Veränderung im Alltag mit Vor- und Nachteilen.','Write a short argument about a change in daily life, including pros and cons.']]
};
for(const band of BANDS)OPEN_SKILLS.forEach((skill,i)=>add(skill,band,0,{type:'open',direction:'produce-jp',prompt:tr(...openPrompts[band][i]),rubric:[tr('Ich konnte die geforderte Aussage ausdrücken.','I could express the requested message.'),tr('Meine Formulierungen waren verständlich.','My wording was understandable.'),tr('Ich konnte die Aufgabe weitgehend ohne Hilfe erfüllen.','I could complete the task mostly without help.')]}));
function deepFreeze(x){if(x&&typeof x==='object'){Object.values(x).forEach(deepFreeze);Object.freeze(x);}return x;}
export const ITEMS=deepFreeze(data);
export const BY_ID=Object.freeze(Object.fromEntries(ITEMS.map(item=>[item.id,item])));
