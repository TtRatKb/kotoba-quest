/* Journey R3: original editorial unit, not a JLPT-calibrated course. */
export const CURRICULUM_VERSION='journey-books-v1';
export const UNIT_ID='journey-books-opinion-v1';
const tr=(de,en)=>({de,en});
const source=Object.freeze({origin:'original-journey-editorial',rights:'original-project-content',version:CURRICULUM_VERSION,review:'editorial-not-calibrated'});
const objectives=[],items=[];
const objective=(key,band,skills,title,explanation,example,translation,canDo)=>{
 const id='journey:books:'+key;
 objectives.push({id,key,band,skills,title,explanation,example,translation,canDo,source,prerequisites:[]});return id;
};
const vocabPrompt=tr('Welche Bedeutung passt zum markierten Ausdruck?','Which meaning fits the marked expression?');
const typedPrompt=tr('Ergänze den passenden japanischen Ausdruck.','Supply the matching Japanese expression.');

const options=(de,en)=>de.map((x,i)=>tr(x,en[i]));
function task(o,phase,dir,index,skill,config){
 const id='books-v1:'+o.split(':').at(-1)+':'+dir+':'+phase+':'+index;
 const obj=objectives.find(x=>x.id===o);
 items.push({id,familyId:id,objectiveId:o,skill,subskill:skill,band:obj.band,direction:dir,phase,type:'choice',source,canDo:obj.canDo,...config});
}
const lex=[
 ['impression','感想','かんそう','Eindruck / persönliche Meinung','impression / personal reaction','読んだ本の感想を書きました。','Ich schrieb meine Eindrücke zu dem gelesenen Buch.','I wrote my impressions of the book I read.',
  [['映画を見た（感想）を話した。',['Eindruck','Anfang','Verlag','Preis'],['impression','beginning','publisher','price']],
   ['読書会で（感想）を聞かれた。',['persönliche Eindrücke','Reihenfolge','Ausdrucksweise','Zusammenfassung'],['personal reactions','sequence','wording','summary']],
   ['みんなの（感想）が違っていて面白い。',['Eindrücke','Anwesenheit','Bücher','Termine'],['impressions','attendance','books','appointments']],
   ['作品についての（感想）を募集している。',['Rückmeldungen zum Werk','Einkaufsliste','Vornamen','Belegnummern'],['reactions to the work','shopping lists','first names','receipt numbers']]],
  [tr('読んだばかりの本の＿＿を書いた。 (persönlicher Eindruck)','読んだばかりの本の＿＿を書いた。 (personal impression)'),tr('友達と映画の＿＿を話し合った。 (persönliche Eindrücke)','友達と映画の＿＿を話し合った。 (personal impressions)'),tr('読書会では、それぞれの＿＿を発表する。 (persönliche Eindrücke)','読書会では、それぞれの＿＿を発表する。 (personal impressions)'),tr('この小説を読んだ＿＿を教えて。 (Eindruck)','この小説を読んだ＿＿を教えて。 (impression)')]],
 ['character','登場人物','とうじょうじんぶつ','Figur / auftretende Person','character in a story','この小説の登場人物は個性的です。','Die Figuren dieses Romans sind eigenwillig.','The characters in this novel are distinctive.',
  [['物語の（登場人物）が増えた。',['Figuren','Kapitel','Verkäufe','Seiten'],['characters','chapters','sales','pages']],
   ['一番好きな（登場人物）は誰？',['Figur','Autor','Leser','Verleger'],['character','author','reader','publisher']],
   ['（登場人物）の関係が複雑だ。',['Figuren','Druckereien','Handlungsorte','Rezensionen'],['characters','printing houses','settings','reviews']],
   ['（登場人物）の名前を忘れた。',['Figur','Übersetzer','Redakteur','Besucher'],['character','translator','editor','visitor']]],
  [tr('この小説には面白い＿＿が多い。 (Figuren)','この小説には面白い＿＿が多い。 (characters)'),tr('好きな＿＿について話してください。 (Figur)','好きな＿＿について話してください。 (character)'),tr('＿＿の関係がだんだん分かってきた。 (Figuren)','＿＿の関係がだんだん分かってきた。 (characters)'),tr('この＿＿の行動には驚いた。 (Figur)','この＿＿の行動には驚いた。 (character)')]],
 ['plot','展開','てんかい','Entwicklung / Handlungsverlauf','development / plot progression','後半は話の展開が速くなります。','In der zweiten Hälfte entwickelt sich die Handlung schneller.','The plot moves faster in the second half.',
  [['意外な（展開）に驚いた。',['Handlungsentwicklung','Schriftart','Einband','Seitenzahl'],['plot development','font','cover','page count']],
   ['話の（展開）が遅い。',['Verlauf','Preis','Lesezeit','Titel'],['progression','price','reading time','title']],
   ['次の（展開）が気になる。',['Entwicklung','Ausgabe','Auflage','Absatz'],['development','edition','print run','paragraph']],
   ['後半の（展開）が面白かった。',['Handlungsverlauf','Illustration','Werbung','Fußnote'],['plot progression','illustration','advertising','footnote']]],
  [tr('話の＿＿が速くて、飽きなかった。 (Handlungsverlauf)','話の＿＿が速くて、飽きなかった。 (plot progression)'),tr('次の＿＿が予想できなかった。 (Entwicklung)','次の＿＿が予想できなかった。 (development)'),tr('後半の＿＿に驚いた。 (Handlungsverlauf)','後半の＿＿に驚いた。 (plot progression)'),tr('意外な＿＿が続いた。 (Entwicklungen)','意外な＿＿が続いた。 (developments)')]],
 ['recommend','勧める','すすめる','empfehlen (jemandem etwas)','recommend (something to someone)','友達にこの本を勧めました。','Ich empfahl einer Freundin dieses Buch.','I recommended this book to a friend.',
  [['先生はこの作品を（勧める）。',['empfehlen','verboten','ausleihen','verkaufen'],['recommend','prohibit','borrow','sell']],
   ['読みやすい本を（勧めた）。',['empfohlen','gekauft','verloren','geschrieben'],['recommended','bought','lost','wrote']],
   ['誰かに（勧められた）本です。',['empfohlen bekommen','geschenkt bekommen','geraubt bekommen','vorgelesen bekommen'],['was recommended','was gifted','was stolen','was read aloud']],
   ['初心者に（勧めたい）作品だ。',['empfehlen wollen','vermeiden wollen','vergessen wollen','verstecken wollen'],['want to recommend','want to avoid','want to forget','want to hide']]],
  [tr('友達にこの本を＿＿。 (empfehlen, Wörterbuchform)','友達にこの本を＿＿。 (recommend, dictionary form)'),tr('初心者に短い小説を＿＿。 (empfehlen, Wörterbuchform)','初心者に短い小説を＿＿。 (recommend, dictionary form)'),tr('好きな作品を誰かに＿＿。 (empfehlen, Wörterbuchform)','好きな作品を誰かに＿＿。 (recommend, dictionary form)'),tr('このシリーズを読書仲間に＿＿。 (empfehlen, Wörterbuchform)','このシリーズを読書仲間に＿＿。 (recommend, dictionary form)')]]
];
for(const [key,word,reading,de,en,example,dt,et,rec,prod] of lex){
 const o=objective(key,'N3',['vocabularyReception','vocabularyProduction'],tr(word+' · '+de,word+' · '+en),tr(de+' ('+reading+')',en+' ('+reading+')'),example,tr(dt,et),tr('Den Ausdruck verstehen und in einer Empfehlung verwenden.','Understand and use the expression in a recommendation.'));
 ['lesson','checkpoint','review','review'].forEach((phase,i)=>{
  const [stimulus,d,e]=rec[i];task(o,phase,'jp-understand',i,'vocabularyReception',{prompt:vocabPrompt,stimulus,options:options(d,e),correct:0});
  task(o,phase,'produce-jp',i,'vocabularyProduction',{type:'typed',prompt:typedPrompt,stimulus:prod[i],accepted:[word,reading],model:word});
 });
}
const kanji=objective('description','N3',['kanji'],tr('描写 · Beschreibung','描写 · description'),tr('描く (えがく) = zeichnen, schildern; 描写 (びょうしゃ) = Beschreibung/Darstellung.','描く (えがく) = draw, depict; 描写 (びょうしゃ) = description/depiction.'),'景色の描写が細かい。',tr('Die Landschaftsbeschreibung ist detailliert.','The description of the landscape is detailed.'),tr('描写 im Kontext lesen und verstehen.','Read and understand 描写 in context.'));
['lesson','checkpoint','review','review'].forEach((phase,i)=>{
 const contexts=['人物の【描写】が丁寧だ。','自然の【描写】が印象に残った。','町の【描写】が生き生きとしている。','この作家の【描写】が好きだ。'];
 task(kanji,phase,'read-jp',i,'kanji',{type:'typed',prompt:tr('Schreibe die Lesung des markierten Wortes in Kana.','Write the reading of the marked word in kana.'),stimulus:contexts[i],accepted:['びょうしゃ'],model:'びょうしゃ'});
 task(kanji,phase,'jp-understand',i,'kanji',{prompt:vocabPrompt,stimulus:contexts[i],options:options(['Beschreibung','Versprechen','Verkauf','Entscheidung'],['description','promise','sale','decision']),correct:0});
});
const exp=objective('experience','N4',['grammar'],tr('～たことがある · Erfahrung','～たことがある · experience'),tr('Verb in der た-Form + ことがある beschreibt eine frühere Erfahrung.','Past form + ことがある expresses prior experience.'),'この作家の本を読んだことがあります。',tr('Ich habe schon einmal ein Buch dieses Autors gelesen.','I have read a book by this author before.'),tr('Über frühere Leseerfahrungen sprechen.','Talk about prior reading experiences.'));
const contrast=objective('contrast','N3',['grammar'],tr('～わけではない · differenzieren','～わけではない · qualify a statement'),tr('～わけではない schränkt eine Aussage ein: Es ist nicht so, dass … / nicht unbedingt.','～わけではない qualifies a statement: it is not that … / not necessarily.'),'長い小説が嫌いなわけではない。',tr('Es ist nicht so, dass ich lange Romane nicht mag.','It is not that I dislike long novels.'),tr('Eine Kritik differenziert formulieren.','Qualify a criticism.'));
const compare=objective('compare','N3',['grammar'],tr('～に比べて · vergleichen','～に比べて · compare'),tr('Nomen + に比べて stellt einen Vergleichsmaßstab her.','Noun + に比べて establishes a comparison.'),'前の巻に比べて、話が速く進む。',tr('Verglichen mit dem vorherigen Band schreitet die Geschichte schneller voran.','Compared with the previous volume, the story progresses faster.'),tr('Zwei Werke begründet vergleichen.','Compare two works with a reason.'));
const stretch=objective('concession','N2',['grammar'],tr('～とはいえ · Einräumung (Vertiefung)','～とはいえ · concession (stretch)'),tr('～とはいえ erkennt eine Aussage an, bevor ein Gegensatz folgt.','～とはいえ acknowledges a point before introducing a contrast.'),'短いとはいえ、内容はとても濃い。',tr('Obwohl es kurz ist, ist der Inhalt sehr dicht.','Although it is short, the content is very rich.'),tr('Einen Einwand ausdrücken.','Express a caveat.'));
const reviewOrders=['去年/この/小説を/読んだ/ことがある','展開が/遅い/作品が/嫌いな/わけではない','昔の作品/に比べて/会話が/多い','難しい/とはいえ/読む価値が/ある'];
const reviewOrders2=['高校生の頃/この/本を/読んだ/ことがある','静かな/物語が/苦手な/わけではない','前巻/に比べて/場面が/多い','古い/とはいえ/今でも/人気がある'];
const grammarRows=[
 [exp,'ことがある',['以前、このシリーズを読んだ＿＿。','この作者の短編を読んだ＿＿。','前に図書館で借りた＿＿。','子供の頃、この物語を読んだ＿＿。'],['ことがある','つもりだ','ところだ','ためだ'],['この/作家の/本を/読んだ/ことがある','昔/この/作品を/読んだ/ことがある']],
 [contrast,'わけではない',['退屈だったが、嫌いな＿＿。','難しかったが、理解できなかった＿＿。','長いけれど、読みたくない＿＿。','展開は遅いが、つまらない＿＿。'],['わけではない','わけにはいかない','にすぎない','ものなら'],['長い/本が/苦手な/わけではない','登場人物が/嫌いな/わけではない']],
 [compare,'に比べて',['前の作品＿＿、展開が速い。','第一巻＿＿、第二巻は短い。','昔の作品＿＿、今回は会話が多い。','他の小説＿＿、描写が細かい。'],['に比べて','に限って','に応じて','に先立って'],['第一巻/に比べて/展開が/速い','前の作品/に比べて/読みやすい']],
 [stretch,'とはいえ',['終わり方は意外だった＿＿、納得できた。','長い＿＿、最後まで楽しめた。','有名な作品だ＿＿、私はあまり知らない。','少し難しい＿＿、読む価値はある。'],['とはいえ','に限り','を通じて','に沿って'],['長い/とはいえ/内容は/面白い','短い/とはいえ/学ぶことが/多い']]
];
for(const [g,[o,answer,contexts,choices,orders]] of grammarRows.entries()){
 const phases=['lesson','checkpoint','review','review'];
 const hints=[tr('frühere Erfahrung','prior experience'),tr('nicht unbedingt / es ist nicht so, dass','not necessarily / it is not that'),tr('im Vergleich zu','compared with'),tr('obwohl / auch wenn','although / even though')];
 const grammarPrompt=tr('Ergänze die passende Form: '+hints[g].de+'.','Complete the appropriate form: '+hints[g].en+'.');
 phases.forEach((phase,i)=>task(o,phase,'jp-form',i,'grammar',i%2===0?{prompt:grammarPrompt,stimulus:contexts[i],options:choices.map(x=>tr(x,x)),correct:0}:{type:'typed',prompt:grammarPrompt,stimulus:contexts[i],accepted:[answer],model:answer}));
 orders.forEach((s,i)=>task(o,i===0?'lesson':'checkpoint','sentence-build',i,'grammar',{type:'order',prompt:tr('Ordne die Satzteile zu einem natürlichen Satz.','Arrange the chunks into a natural sentence.'),tokens:s.split('/'),acceptedOrders:g===2&&s.split('/').length===4?[[2,0,1,3]]:g===0&&i===1?[[1,2,0,3,4]]:[],model:s.replaceAll('/','')}));
 // Two distinct delayed sentence-building prompts for each objective.
 task(o,'review','sentence-build',3,'grammar',{type:'order',prompt:tr('Ordne die Satzteile.','Arrange the chunks.'),tokens:reviewOrders2[g].split('/'),acceptedOrders:g===0?[[1,2,0,3,4]]:g===2?[[2,0,1,3]]:[],model:reviewOrders2[g].replaceAll('/','')});
 task(o,'review','sentence-build',2,'grammar',{type:'order',prompt:tr('Ordne die Satzteile.','Arrange the chunks.'),tokens:reviewOrders[g].split('/'),acceptedOrders:g===0?[[1,2,0,3,4]]:g===2?[[2,0,1,3]]:[],model:reviewOrders[g].replaceAll('/','')});
}
const reading=objective('read-review','N3',['reading'],tr('Eine Rezension verstehen','Understand a review'),tr('Achte auf Meinung, Begründung und Einschränkungen. ただし leitet oft eine Einschränkung ein.','Look for the opinion, reason and caveats. ただし often introduces a qualification.'),'展開は遅い。ただし、人物の描写が魅力的だ。',tr('Die Handlung entwickelt sich langsam. Allerdings ist die Darstellung der Figuren reizvoll.','The plot moves slowly. However, the characterization is appealing.'),tr('Hauptaussage und Begründung einer Rezension erkennen.','Identify the main opinion and its reason in a review.'));
const listening=objective('listen-recommendation','N3',['listening'],tr('Eine mündliche Empfehlung verstehen','Understand a spoken recommendation'),tr('Höre auf Kontraste wie けれど、でも、ただ. Nicht jedes Wort muss verstanden werden.','Listen for contrasts like けれど, でも, ただ. You need not understand every word.'),'少し長いけれど、登場人物が魅力的だよ。',tr('Es ist etwas lang, aber die Figuren sind reizvoll.','It is a little long, but the characters are appealing.'),tr('Eine gesprochene Empfehlung und ihren Grund verstehen.','Understand a spoken recommendation and its reason.'));
const readRows=[
 ['主人公は最初、自分の考えを誰にも話さない。友達が増えるにつれて変わっていく。展開はゆっくりだが、その変化が自然に描かれていて面白かった。','Was gefällt der lesenden Person besonders?','What does the reader particularly like?',['Die glaubwürdige Veränderung der Hauptfigur','Die sehr schnelle Handlung','Die vielen Kampfszenen','Die Kürze des Buches'],['The believable change in the protagonist','The very fast plot','The many fight scenes','The short length']],
 ['新刊は前の巻より短い。話の展開も速くなった。ただし、好きな登場人物がほとんど出てこなかったので、少し残念だった。','Was ist der Kritikpunkt?','What is the criticism?',['Die Lieblingsfigur kommt kaum vor','Die Handlung ist zu langsam','Das Buch ist länger','Es fehlen Seiten'],['The favorite character barely appears','The plot is too slow','The book is longer','Pages are missing']],
 ['友人は最後まで結末を予想できなかったという。私は早い段階で気づいたものの、会話が面白くて楽しめた。','Warum mochte die erzählende Person das Buch?','Why did the narrator enjoy the book?',['Wegen der interessanten Gespräche','Wegen des völlig überraschenden Endes','Wegen des Preises','Wegen der Illustrationen'],['The interesting conversations','The completely unexpected ending','The price','The illustrations']],
 ['難しい言葉が多いので読むのに時間がかかった。それでも、異なる文化について考えるきっかけになった。日本語の勉強にも役立ったと思う。','Welchen Vorteil nennt die Person?','What benefit does the speaker mention?',['Neue kulturelle Perspektiven und Sprachlernen','Sehr kurze Lesezeit','Keine schwierigen Wörter','Ein kostenloses Hörbuch'],['New cultural perspectives and language learning','Very short reading time','No difficult words','A free audiobook']]
];
const listenRows=[
 ['この本、少し長いけど面白かったよ。特に、主人公と友達の会話が自然で好きだった。展開はゆっくりだから、速い話が好きなら別の作品がいいかも。','Was gefiel an dem Buch besonders?','What did the speaker particularly like?',['Die natürlichen Gespräche','Die schnelle Handlung','Die kurze Länge','Die Illustrationen'],['The natural conversations','The fast plot','The short length','The illustrations']],
 ['最初の巻は設定が分かりにくかったけれど、二巻目はずっと読みやすかったよ。シリーズを読むなら、やっぱり順番に読むのがいいと思う。','Welchen Rat gibt die Person?','What advice does the speaker give?',['Die Reihe in der richtigen Reihenfolge lesen','Mit dem zweiten Band anfangen','Nur den letzten Band lesen','Die Reihe abbrechen'],['Read the series in order','Start with volume two','Only read the final volume','Give up on the series']],
 ['この短編は一時間くらいで読めるし、最後に意外な展開が待っている。忙しい人にも勧めやすいと思う。','Für wen eignet sich die Empfehlung?','Who is the recommendation suitable for?',['Personen mit wenig Zeit','Nur erfahrene Kritiker','Personen, die lange Serien suchen','Nur Kinder'],['People with little time','Only experienced critics','People looking for long series','Only children']],
 ['評判がよかったから読んでみたんだけど、私には登場人物が多すぎたかな。でも世界の描写はすばらしくて、舞台が目に浮かぶようだった。','Was wurde positiv hervorgehoben?','What was praised?',['Die Darstellung der Welt','Die geringe Zahl an Figuren','Die Kürze','Der niedrige Preis'],['The depiction of the world','The small number of characters','The short length','The low price']]
];
for(const [o,skill,rows] of [[reading,'reading',readRows],[listening,'listening',listenRows]])rows.forEach(([text,dq,eq,de,en],i)=>task(o,['lesson','checkpoint','review','review'][i],'jp-understand',i,skill,{prompt:tr(dq,eq),...(skill==='reading'?{stimulus:text}:{audioText:text}),options:options(de,en),correct:0}));
const production=objective('recommendation','N3',['writing','speaking'],tr('Eine Empfehlung begründen','Explain a recommendation'),tr('Nenne das Werk, einen Grund und einen Vorbehalt. Du kannst dein eigenes Lieblingsbuch wählen.','Name the work, one reason and one caveat. You can choose your own favorite book.'),'展開はゆっくりですが、登場人物の会話が面白いので、友達に勧めたいです。',tr('Die Handlung ist langsam, aber die Dialoge sind interessant, deshalb möchte ich es einer Freundin empfehlen.','The plot is slow, but the dialogue is interesting, so I would like to recommend it to a friend.'),tr('Ein Buch empfehlen und einen Grund sowie eine Einschränkung nennen.','Recommend a book, give a reason and a caveat.'));
for(const [i,phase,skill] of [[0,'lesson','speaking'],[1,'checkpoint','writing']])task(production,phase,'produce-jp',i,skill,{type:'open',prompt:tr('Empfiehl ein Buch auf Japanisch. Nenne Titel, einen Grund und einen Kritikpunkt oder Vorbehalt.','Recommend a book in Japanese. Name the title, a reason and a criticism or caveat.'),rubric:[tr('Ich habe das Werk genannt.','I named the work.'),tr('Ich habe einen konkreten Grund genannt.','I gave a concrete reason.'),tr('Ich habe eine Einschränkung verständlich formuliert.','I expressed a caveat clearly.')],model:'展開は少し遅いですが、登場人物が魅力的なので、お勧めします。'});
const frozen=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(frozen);Object.freeze(x);}return x;};
export const OBJECTIVES=frozen(objectives);
export const OBJECTIVE_BY_ID=Object.freeze(Object.fromEntries(OBJECTIVES.map(o=>[o.id,o])));
export const LEARNING_ITEMS=frozen(items);
export const LEARNING_BY_ID=Object.freeze(Object.fromEntries(items.map(i=>[i.id,i])));
export const UNIT=frozen({id:UNIT_ID,band:'N3',title:tr('Über Bücher sprechen','Talking about books'),description:tr('Beschreibe Figuren und Handlungsverlauf, vergleiche Werke und begründe deine Empfehlung.','Describe characters and plot, compare works and explain your recommendation.'),objectiveIds:OBJECTIVES.filter(o=>o.band!=='N2').map(o=>o.id),extensionIds:[stretch],source});
export function itemsFor(id,phase){return LEARNING_ITEMS.filter(i=>i.objectiveId===id&&i.phase===phase);}
