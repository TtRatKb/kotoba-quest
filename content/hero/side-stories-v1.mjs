/* Original, continuity-neutral side scenes for the user's existing project cast.
   Bracket notation [[漢字|かな]] supplies optional reading support. */
export const CONTACTS=Object.freeze({
 bakugo:{name:'Bakugo',initial:'B',tone:'ember'},kirishima:{name:'Kirishima',initial:'K',tone:'red'},
 mina:{name:'Mina',initial:'M',tone:'pink'},izuku:{name:'Izuku',initial:'I',tone:'green'},
 agency:{name:'DynaRiot Agency',initial:'DR',tone:'purple'},group:{name:'Off-duty group',initial:'✦',tone:'purple'},
 luca:{name:'Luca',initial:'L',tone:'luca'},scene:{name:'Scene',initial:'·',tone:'purple'}
});
const line=(speaker,ja,de)=>({speaker,ja,de});
const pick=(id,ja,de,replies,memory)=>({id,reply:line('luca',ja,de),replies,memory});
const scene=(id,thread,kind,title,summary,chapter,opening,choices,practice,follow=null)=>({id,thread,kind,title,summary,chapter,opening,choices,practice,follow});
const prompt=(source,question,model,translation)=>({source,question,model,translation});
export const SIDE_STORIES=[
 scene('k5-agency-roster','agency','important','A quiet afternoon','A small planning decision for the agency.',1,[
  line('kirishima','[[午後|ごご]]の[[打|う]]ち[[合|あ]]わせ、どうする？','Wie machen wir es mit der Besprechung heute Nachmittag?'),
  line('bakugo','[[無駄|むだ]]に[[長|なが]]くするなよ。','Zieht das nicht unnötig in die Länge.'),
  line('kirishima','ルカの[[都合|つごう]]も[[聞|き]]こうぜ。','Lass uns auch fragen, wie es Luca passt.')
 ],[
  pick('early','[[先|さき]]に[[済|す]]ませてもいいですか？','Können wir das zuerst erledigen?',[line('bakugo','いい。[[資料|しりょう]]は[[先|さき]]に[[送|おく]]っとく。','Gut. Ich schicke die Unterlagen vorher.'),line('kirishima','じゃあ、そのあと[[自由|じゆう]]だな！','Danach haben wir also frei!')],'You proposed getting the meeting out of the way first.'),
  pick('async','[[資料|しりょう]]を[[共有|きょうゆう]]して、[[必要|ひつよう]]なところだけ[[話|はな]]しませんか？','Wollen wir die Unterlagen gemeinsam ansehen und nur das Nötige besprechen?',[line('bakugo','そのほうが[[早|はや]]い。そうしろ。','Das geht schneller. Machen wir so.'),line('kirishima','いいね。[[時間|じかん]]が[[合|あ]]わなくても[[助|たす]]かる。','Gute Idee. Hilft auch, wenn unsere Zeiten nicht zusammenpassen.')],'You suggested shared notes and a short meeting.'),
  pick('later','[[今日|きょう]]は[[少|すこ]]し[[余裕|よゆう]]がないので、[[明日|あした]]でもいいですか？','Heute habe ich wenig Luft. Wäre morgen auch in Ordnung?',[line('kirishima','もちろん。じゃあ[[明日|あした]]にしよう。','Klar. Dann morgen.'),line('bakugo','[[無理|むり]]して[[来|く]]んな。','Zwing dich nicht her.')],'You asked to move the meeting; they adjusted without making it a debt.')
 ],prompt('[[都合|つごう]]','How could you ask what time suits someone?', 'いつなら[[都合|つごう]]がいいですか？','Wann passt es dir?')),
 scene('k5-agency-notes','agency','important','The shared notes','A follow-up on how the team communicates.',1,[
  line('kirishima','[[次|つぎ]]の[[打|う]]ち[[合|あ]]わせのメモ、こんな[[感|かん]]じでどう？','Wie findest du die Notizen für die nächste Besprechung?'),
  line('bakugo','[[確認|かくにん]]することは[[三|みっ]]つだけだ。','Es gibt nur drei Dinge zu prüfen.')
 ],[
  pick('short','このくらいなら[[見|み]]やすいですね。','So ist es übersichtlich.',[line('bakugo','だろ。[[余計|よけい]]なことは[[書|か]]いてねぇ。','Sag ich doch. Kein unnötiges Zeug.'),line('kirishima','じゃあこの[[形式|けいしき]]、また[[使|つか]]おうぜ。','Dann nutzen wir dieses Format wieder.')],'The team kept the concise format you preferred.'),
  pick('detail','[[念|ねん]]のため、[[担当|たんとう]]も[[書|か]]いておきましょう。','Zur Sicherheit sollten wir auch die Zuständigkeiten notieren.',[line('kirishima','それ、いいな。[[誰|だれ]]がやるか[[分|わ]]かるし。','Guter Punkt. So weiß jeder, wer was macht.'),line('bakugo','じゃあ[[一行|いちぎょう]]ずつ[[足|た]]す。','Dann ergänze ich pro Punkt eine Zeile.')],'You suggested writing down responsibilities; they adopted it.')
 ],prompt('[[念|ねん]]のため','Suggest doing one extra check, just in case.','[[念|ねん]]のため、もう[[一度|いちど]][[確認|かくにん]]しませんか？','Wollen wir zur Sicherheit noch einmal nachsehen?'),
 {source:'k5-agency-roster',variants:{
 early:[line('bakugo','[[先|さき]]に[[片付|かたづ]]けるって[[話|はなし]]だったな。','Wir wollten das erst aus dem Weg räumen.'),line('kirishima','だからメモも[[短|みじか]]めにしたぜ。','Deshalb habe ich die Notizen kurz gehalten.')],
 async:[line('bakugo','[[共有|きょうゆう]]したメモだ。[[読|よ]]んで[[気|き]]になるとこだけ[[言|い]]え。','Hier sind die gemeinsamen Notizen. Sag nur, wo du Fragen hast.')],
 later:[line('kirishima','[[急|いそ]]がなくていいよ。まだ[[確認|かくにん]]してないところはメモにしたから。','Kein Stress. Ich habe das, was noch offen war, in die Notizen gepackt.')]
 }}),
 scene('k5-agency-break','agency','important','Room for a break','The team makes room for a different kind of afternoon.',1,[
  line('kirishima','[[休憩|きゅうけい]]、どうする？ [[外|そと]]に[[出|で]]てもいいし、ここでもいいぜ。','Wie machen wir Pause? Wir können rausgehen oder hier bleiben.'),
  line('bakugo','[[戻|もど]]る[[時間|じかん]]だけ[[決|き]]めとけ。','Klärt nur, wann ihr wiederkommt.')
 ],[
  pick('together','じゃあ、[[少|すこ]]し[[外|そと]]の[[空気|くうき]]を[[吸|す]]いに[[行|い]]きましょうか。','Dann gehen wir kurz frische Luft schnappen?',[line('kirishima','よし、[[近|ちか]]くを[[歩|ある]]こう。','Gut, wir gehen eine Runde.'),line('bakugo','[[寒|さむ]]かったらすぐ[[戻|もど]]れよ。','Kommt zurück, wenn es kalt wird.')],'You joined Kirishima for a short walk. Bakugo made the practical part easy.'),
  pick('alone','[[今日|きょう]]は[[一人|ひとり]]で[[休|やす]]んでもいいですか？','Kann ich heute allein Pause machen?',[line('kirishima','もちろん。じゃあ、あとでな。','Natürlich. Bis später.'),line('bakugo','[[了解|りょうかい]]。','Verstanden.')],'You chose time alone and the others left you space.')
 ],prompt('[[休憩|きゅうけい]]','How can you politely ask for a short break?','[[少|すこ]]し[[休憩|きゅうけい]]してもいいですか？','Darf ich eine kurze Pause machen?'),
 {source:'k5-agency-notes',variants:{short:[line('kirishima','メモが[[短|みじか]]かったから、もう[[終|お]]わったな！','Die kurzen Notizen haben uns Zeit gespart!')],detail:[line('bakugo','[[担当|たんとう]]も[[決|き]]まった。あとは[[休|やす]]め。','Die Zuständigkeiten sind geklärt. Macht Pause.')]}}),
 scene('k5-bakugo-coat','bakugo','private','The spare jacket','A practical message about the office temperature.',1,[
  line('bakugo','[[会議室|かいぎしつ]]、[[冷|ひ]]えてる。[[上着|うわぎ]]、[[持|も]]ってきたか？','Der Besprechungsraum ist kalt. Hast du eine Jacke mitgebracht?')
 ],[
  pick('accept','[[忘|わす]]れました。もし[[余分|よぶん]]があれば、[[借|か]]りても？','Habe ich vergessen. Falls eine übrig ist, kann ich sie mir leihen?',[line('bakugo','ロッカーにある。[[勝手|かって]]に[[使|つか]]え。','Liegt im Spind. Nimm sie einfach.'),line('bakugo','[[返|かえ]]すのはいつでもいい。','Gib sie zurück, wann du willst.')],'He offered a spare jacket without asking for anything back. You accepted.'),
  pick('decline','[[大丈夫|だいじょうぶ]]です。[[後|あと]]で[[取|と]]ってきます。','Alles gut. Ich hole nachher meine eigene.',[line('bakugo','ならいい。[[暖房|だんぼう]]も[[入|い]]れとく。','Dann ist gut. Ich schalte trotzdem die Heizung ein.')],'You declined the jacket; he respected that and turned on the heating.')
 ],prompt('[[借|か]]りる','Ask politely if you may borrow something.','これ、[[借|か]]りてもいいですか？','Darf ich mir das ausleihen?')),
 scene('k5-kirishima-lunch','kirishima','private','Lunch outside','An invitation with an easy way to say no.',1,[
  line('kirishima','[[昼|ひる]]、[[近|ちか]]くの[[店|みせ]]で[[食|た]]べようと[[思|おも]]ってるんだけど、[[一緒|いっしょ]]にどう？','Ich wollte in einem Laden in der Nähe Mittag essen. Lust mitzukommen?'),
  line('kirishima','[[予定|よてい]]あったらまた[[今度|こんど]]でいいからな。','Falls du schon was vorhast, ein anderes Mal ist auch okay.')
 ],[
  pick('yes','いいですね。[[時間|じかん]]が[[合|あ]]えば、ぜひ。','Klingt gut. Wenn es zeitlich passt, gerne.',[line('kirishima','やった！ じゃあ[[十二時|じゅうにじ]]ごろ、[[連絡|れんらく]]するな。','Super! Dann melde ich mich gegen zwölf.')],'You accepted a lunch invitation, with no pressure.'),
  pick('later','[[今日|きょう]]はちょっと。[[誘|さそ]]ってくれてありがとうございます。','Heute eher nicht. Danke für die Einladung.',[line('kirishima','おう、[[気|き]]にすんな！ また[[誘|さそ]]ってもいい？','Klar, kein Problem! Darf ich dich ein anderes Mal fragen?')],'You declined lunch; he left another invitation optional.')
 ],prompt('[[今度|こんど]]','How do you decline and suggest another time?','[[今日|きょう]]は[[難|むずか]]しいけど、また[[今度|こんど]]。','Heute ist es schwierig, aber gern ein anderes Mal.')),
 scene('k5-mina-nails','mina','private','Sakura pink','A friendship message about nail colours.',7,[
  line('mina','ねえルカ、[[桜色|さくらいろ]]のネイル、めっちゃかわいいの[[見|み]]つけた！','Luca, ich habe einen richtig süßen sakurafarbenen Nagellack gefunden!'),
  line('mina','ルカならどんな[[組|く]]み[[合|あ]]わせにする？','Wie würdest du den kombinieren?')
 ],[
  pick('nerdy','[[黒|くろ]]とピンクかな。[[問題|もんだい]]は、また[[色|いろ]]を[[買|か]]いすぎること。','Schwarz und Pink vielleicht. Das Problem ist, dass ich wieder zu viele Farben kaufe.',[line('mina','それ、[[最高|さいこう]]！ [[今度|こんど]][[一緒|いっしょ]]に[[選|えら]]ぼうよ。','Das ist super! Lass uns beim nächsten Mal zusammen aussuchen.')],'You shared your own nail style; Mina wanted to pick colours with you.'),
  pick('simple','きれいな[[色|いろ]]だね。[[見|み]]せてくれてありがとう。','Schöne Farbe. Danke, dass du sie mir gezeigt hast.',[line('mina','でしょ？ ルカに[[見|み]]せたかったんだ。','Oder? Ich wollte sie dir zeigen.')],'Mina explicitly said she wanted to show you the colour.')
 ],prompt('[[組|く]]み[[合|あ]]わせ','Describe a colour combination you like.','ピンクと[[黒|くろ]]の[[組|く]]み[[合|あ]]わせが[[好|す]]きです。','Ich mag die Kombination aus Pink und Schwarz.')),
 scene('k5-izuku-notebook','izuku','private','One question, then tea','A conversation about keeping work questions manageable.',9,[
  line('izuku','ルカさん、[[資料|しりょう]]について[[質問|しつもん]]があるんですが…あ、[[急|いそ]]いでいたらごめんなさい！','Luca, ich hätte eine Frage zu den Unterlagen … ah, Entschuldigung, wenn du in Eile bist!'),
  line('izuku','[[時間|じかん]]のあるときで[[大丈夫|だいじょうぶ]]です。','Wenn du Zeit hast, reicht völlig.')
 ],[
  pick('one','[[一|ひと]]つなら[[今|いま]]でも。[[残|のこ]]りはまた[[今度|こんど]]にしましょう。','Eine geht jetzt. Den Rest machen wir ein anderes Mal.',[line('izuku','ありがとうございます！ じゃあ、[[一番|いちばん]][[気|き]]になったところだけ。','Danke! Dann nur die Stelle, die mich am meisten interessiert.')],'You set a one-question limit, and he kept it.'),
  pick('later','[[後|あと]]でメモを[[送|おく]]ってもらえますか？','Kannst du mir die Fragen später als Notiz schicken?', [line('izuku','もちろんです。[[短|みじか]]くまとめますね！','Natürlich. Ich fasse sie kurz zusammen!')],'He agreed to send a concise note instead of interrupting.')
 ],prompt('[[気|き]]になる','Say a detail interests or concerns you.','この[[部分|ぶぶん]]が[[少|すこ]]し[[気|き]]になります。','Diese Stelle beschäftigt mich ein bisschen.')),
 scene('k5-group-dinner','group','group','Dinner thread','A low-stakes group plan, with room for quiet or no plans.',7,[
  line('mina','[[今日|きょう]]の[[夜|よる]]、[[何|なに]]か[[食|た]]べに[[行|い]]かない？','Wollen wir heute Abend etwas essen gehen?'),
  line('kirishima','いいな！ [[辛|から]]いのもあり？','Gerne! Auch was Scharfes?'),
  line('bakugo','[[店|みせ]]は[[先|さき]]に[[決|き]]めろ。','Entscheidet euch vorher für einen Laden.')
 ],[
  pick('quiet','[[静|しず]]かな[[店|みせ]]だと[[嬉|うれ]]しいかな。','Ein ruhiger Laden wäre mir lieb.',[line('mina','了解！ [[話|はな]]しやすいところ[[探|さが]]すね。','Okay! Ich suche etwas, wo wir uns gut unterhalten können.'),line('kirishima','[[賛成|さんせい]]！','Bin dafür!')],'The group made room for a quieter evening.'),
  pick('spicy','[[辛|から]]いのもいいね。[[辛|から]]さのレベルだけ[[教|おし]]えて。','Scharf klingt gut. Sagt mir nur die Schärfestufe.',[line('bakugo','[[選|えら]]べる[[店|みせ]]にしろ。','Nehmt einen Laden, wo man wählen kann.'),line('mina','それならみんな[[食|た]]べられるね。','Dann können alle mitessen.')],'You joined the spicy-food plan with choices for everyone.'),
  pick('rest','[[今日|きょう]]は[[家|いえ]]でゆっくりするね。[[楽|たの]]しんで！','Heute entspanne ich zu Hause. Viel Spaß!',[line('mina','はーい！ また[[今度|こんど]]ね。','Okay! Ein anderes Mal.'),line('kirishima','ゆっくり[[休|やす]]めよ！','Erhol dich gut!')],'You declined the evening; the group welcomed you next time.')
 ],prompt('ゆっくり','Say you want to take it easy at home.','[[今日|きょう]]は[[家|いえ]]でゆっくりしたい。','Heute möchte ich zu Hause entspannen.')),
 scene('k5-mina-colours','mina','outing','A colour detour','One-on-one creative time, independent of romance.',7,[
  line('mina','[[雑貨屋|ざっかや]]に[[寄|よ]]ってかない？ [[時間|じかん]]があったら、ネイルも[[見|み]]たいな。','Wollen wir in den kleinen Laden schauen? Wenn wir Zeit haben, würde ich auch gern Nägel anschauen.')
 ],[
  pick('join','[[行|い]]こう。[[買|か]]うのは[[一|ひと]]つだけって[[約束|やくそく]]したい。','Lass uns gehen. Ich will mir eigentlich versprechen, nur eins zu kaufen.',[line('mina','えー、じゃあ[[選|えら]]ぶのに[[時間|じかん]]かけよう！','Oh, dann lassen wir uns beim Aussuchen richtig Zeit!'),line('scene','[[店|みせ]]で[[二人|ふたり]]は[[色見本|いろみほん]]を[[並|なら]]べて、[[桜色|さくらいろ]]と[[黒|くろ]]を[[比|くら]]べた。','Im Laden legten die beiden Farbmuster nebeneinander und verglichen Sakurapink mit Schwarz.'),line('mina','これ、ルカっぽいね。でも[[好|す]]きなの[[選|えら]]んで。','Das sieht nach dir aus. Aber such dir aus, was dir gefällt.')],'You made a small creative outing together, on your terms.'),
  pick('postpone','[[今日|きょう]]は[[時間|じかん]]がないけど、また[[行|い]]こう？','Heute habe ich keine Zeit, aber lass uns ein anderes Mal gehen?', [line('mina','もちろん！ [[空|あ]]いてる[[日|ひ]]、[[教|おし]]えて。','Na klar! Sag mir, wann du frei bist.')],'You postponed the outing and Mina kept the invitation open.')
 ],prompt('[[寄|よ]]る','Suggest stopping by a shop.','[[帰|かえ]]りに[[店|みせ]]に[[寄|よ]]らない？','Wollen wir auf dem Heimweg in den Laden schauen?'),
 {source:'k5-mina-nails',variants:{nerdy:[line('mina','この[[前|まえ]][[話|はな]]してた[[黒|くろ]]とピンク、[[両方|りょうほう]]ありそうだよ！','Die Schwarz-Pink-Kombi, über die du gesprochen hast, gibt es dort wohl!')],simple:[line('mina','[[桜色|さくらいろ]]のネイルも[[見|み]]られるといいな。','Vielleicht finden wir auch sakurafarbene Nägel.')]}}),
 scene('k5-kirishima-walk','kirishima','outing','A walk by the river','Optional one-on-one time; friendship remains a real choice.',7,[
  line('kirishima','[[川|かわ]]のそば、[[夕方|ゆうがた]]は[[気持|きも]]ちいいらしいぜ。[[二人|ふたり]]で[[散歩|さんぽ]]でもどう？','Am Fluss soll es abends schön sein. Lust auf einen Spaziergang zu zweit?'),
  line('kirishima','[[無理|むり]]にってわけじゃないからな。','Aber wirklich nur, wenn du möchtest.')
 ],[
  pick('two','いいね。[[少|すこ]]しだけなら、[[二人|ふたり]]で[[行|い]]こう。','Klingt schön. Eine kleine Runde zu zweit gern.',[line('kirishima','おう！ [[歩|ある]]くペースはルカに[[合|あ]]わせるよ。','Super! Ich passe mich deinem Tempo an.'),line('scene','[[川|かわ]]に[[映|うつ]]る[[夕日|ゆうひ]]を[[見|み]]ながら、[[二人|ふたり]]はしばらく[[黙|だま]]って[[歩|ある]]いた。','Während sich die Abendsonne im Fluss spiegelte, gingen die beiden eine Weile schweigend nebeneinander.'),line('kirishima','こういうのもいいな。[[話|はな]]さなくても、[[楽|らく]]でさ。','Das ist auch schön. Es ist entspannt, auch ohne zu reden.')],'You chose one-on-one time without assigning it a romantic label.'),
  pick('friends','[[今度|こんど]]みんなも[[誘|さそ]]って[[行|い]]かない？','Wollen wir nächstes Mal auch die anderen fragen?', [line('kirishima','いいな！ みんなの[[都合|つごう]][[聞|き]]いてみるよ。','Gute Idee! Ich frage, wann es den anderen passt.')],'You suggested a group outing. Kirishima welcomed the idea.'),
  pick('rest','[[今日|きょう]]は[[休|やす]]むね。[[誘|さそ]]ってくれてありがとう。','Heute ruhe ich mich aus. Danke für die Einladung.',[line('kirishima','そっか。ゆっくり[[休|やす]]んでな。','Verstehe. Erhol dich gut.')],'You declined the walk; the response was warm, not pressuring.')
 ],prompt('[[二人|ふたり]]で','Invite someone for a short walk, with no pressure.','よかったら、[[少|すこ]]し[[散歩|さんぽ]]しない？','Wenn du magst, wollen wir ein bisschen spazieren gehen?'),
 {source:'k5-kirishima-lunch',variants:{yes:[line('kirishima','また[[一緒|いっしょ]]に[[出|で]]かけられたらいいなって[[思|おも]]ってさ。','Ich dachte, es wäre schön, wenn wir mal wieder zusammen etwas machen.')],later:[line('kirishima','この[[前|まえ]]は[[忙|いそが]]しそうだったから、[[今日|きょう]]も[[無理|むり]]すんなよ。','Neulich warst du wohl beschäftigt. Heute auch kein Stress.')]}}),
 scene('k5-bakugo-coffee','bakugo','outing','Before the rush','An optional coffee invitation, framed as practical time together.',7,[
  line('bakugo','[[混|こ]]む[[前|まえ]]にコーヒー[[買|か]]いに[[行|い]]く。[[来|く]]るか？','Ich hole Kaffee, bevor es voll wird. Kommst du mit?'),
  line('bakugo','[[別|べつ]]に[[待|ま]]たせるつもりはねぇ。','Ich will dich nicht aufhalten.')
 ],[
  pick('join','じゃあ、[[一緒|いっしょ]]に。[[自分|じぶん]]の[[分|ぶん]]は[[自分|じぶん]]で[[払|はら]]うね。','Dann zusammen. Meinen bezahle ich selbst.',[line('bakugo','[[分|わ]]かってる。[[先|さき]]に[[行|い]]くぞ。','Weiß ich. Los geht’s.'),line('scene','[[店|みせ]]では、[[爆豪|ばくごう]]が[[人|ひと]]の[[少|すく]]ない[[席|せき]]を[[指|さ]]した。','Im Café deutete Bakugo auf einen Platz, an dem weniger Leute waren.'),line('bakugo','こっちなら[[落|お]]ち[[着|つ]]けるだろ。[[時間|じかん]]はまだある。','Hier ist es ruhiger. Wir haben noch Zeit.')],'You chose coffee together while keeping independence.'),
  pick('group','[[他|ほか]]の[[人|ひと]]にも[[聞|き]]いてみる？','Wollen wir die anderen auch fragen?', [line('bakugo','なら[[連絡|れんらく]]しとけ。[[集合|しゅうごう]]は[[店|みせ]]でいい。','Dann sag ihnen Bescheid. Wir können uns dort treffen.')],'You opened the plan to the team; he accepted.'),
  pick('later','[[今日|きょう]]は[[大丈夫|だいじょうぶ]]。ありがとう。','Heute nicht. Danke.',[line('bakugo','了解。じゃあ[[行|い]]ってくる。','Verstanden. Dann gehe ich los.')],'You declined the invitation; he did not push.')
 ],prompt('[[混|こ]]む','Suggest going before a place gets crowded.','[[混|こ]]む[[前|まえ]]に[[行|い]]こう。','Lass uns gehen, bevor es voll wird.'),
 {source:'k5-bakugo-coat',variants:{accept:[line('bakugo','[[外|そと]]は[[寒|さむ]]い。[[上着|うわぎ]]は[[持|も]]ってこい。','Draußen ist es kalt. Denk an deine Jacke.')],decline:[line('bakugo','[[外|そと]]は[[寒|さむ]]いから、[[自分|じぶん]]の[[上着|うわぎ]]を[[忘|わす]]れんな。','Es ist kalt draußen, vergiss deine eigene Jacke nicht.')]}}),
 scene('k5-izuku-games','izuku','outing','A game shop detour','A conversation beyond work and notebooks.',9,[
  line('izuku','[[駅|えき]]の[[近|ちか]]くにゲームの[[店|みせ]]があるんですよ。ルカさんもゲーム、[[好|す]]きですか？','In der Nähe vom Bahnhof gibt es einen Spieleladen. Magst du auch Games?'),
  line('izuku','[[興味|きょうみ]]があれば、ちょっと[[寄|よ]]ってみませんか？','Wenn du Interesse hast, wollen wir kurz reinschauen?')
 ],[
  pick('join','[[好|す]]きですよ。[[最近|さいきん]]は[[積|つ]]みゲーが[[増|ふ]]える[[一方|いっぽう]]ですけど。','Ja. In letzter Zeit wächst allerdings nur mein Stapel ungespielter Spiele.',[line('izuku','あっ、[[分|わ]]かります！ [[買|か]]うときは[[時間|じかん]]があると[[思|おも]]うんですよね。','Oh, das kenne ich! Beim Kaufen denkt man, dass man Zeit haben wird.'),line('scene','ゲーム[[売|う]]り[[場|ば]]で[[緑谷|みどりや]]は[[手|て]]に[[取|と]]ったパッケージを[[見|み]]せてきた。','In der Spieleabteilung zeigte Izuku Luca eine Verpackung, die er in die Hand genommen hatte.'),line('izuku','これ、[[協力|きょうりょく]]プレイがあるみたいですよ！','Das hier hat wohl einen Coop-Modus!')],'You shared a hobby and the conversation moved away from work.'),
  pick('later','[[面白|おもしろ]]そうですね。[[今日|きょう]]は[[帰|かえ]]りますが、また[[今度|こんど]]。','Klingt interessant. Heute gehe ich heim, aber ein anderes Mal.',[line('izuku','はい！ [[気|き]]が[[向|む]]いたら[[教|おし]]えてください。','Gern! Wenn du Lust bekommst, sag Bescheid.')],'You postponed the outing; he left the decision with you.')
 ],prompt('[[一方|いっぽう]]','Say that something keeps increasing.','[[読|よ]]みたい[[本|ほん]]が[[増|ふ]]える[[一方|いっぽう]]です。','Die Zahl der Bücher, die ich lesen möchte, wächst immer weiter.'))
];
function freeze(value){if(value&&typeof value==='object'){Object.values(value).forEach(freeze);if(!Object.isFrozen(value))Object.freeze(value);}return value;}
freeze(SIDE_STORIES);freeze(CONTACTS);
