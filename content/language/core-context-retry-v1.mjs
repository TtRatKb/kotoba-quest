// Alternate editorial contexts, keyed by the already verified Core IDs.
// These are practice models, never grading or canonical vocabulary data.
const example=(cue,cloze,answer,translation)=>Object.freeze({cue,cloze,answer,translation,example:cloze.replace('___',answer)});
export const retryContexts=Object.freeze({
  'kc2k-1554':example('Bei einem Freund kochen lernen','友達に料理を___いる。','習って','Ich lerne bei einem Freund / einer Freundin kochen.'),
  'kc2k-0753':example('Beim Umzug den Führerschein verloren haben','引っ越しのときに免許証を___しまった。','無くして','Beim Umzug habe ich meinen Führerschein verloren.'),
  'kc2k-0757':example('Eine neue Wohnung suchen','駅の近くで新しいアパートを___います。','探して','Ich suche eine neue Wohnung in Bahnhofsnähe.'),
  'kc2k-0666':example('Lust auf eine warme Suppe haben','寒い日には___スープが飲みたくなる。','温かい','An kalten Tagen bekomme ich Lust auf warme Suppe.'),
  'kc2k-0360':example('Die kaputte Waschmaschine ist wieder in Ordnung','洗濯機が___ので、やっと洗濯できる。','直った','Da die Waschmaschine wieder funktioniert, kann ich endlich Wäsche waschen.'),
  'kc2k-1917':example('Schneller laufen als der ältere Bruder (Geschwindigkeit)','兄より___走れるようになりたい。','速く','Ich möchte schneller laufen können als mein älterer Bruder.'),
  'kc2k-0407':example('Zu Hause angekommen sein (alltägliche Nachricht)','今、家に___よ。','着いた','Ich bin gerade zu Hause angekommen.'),
  'kc2k-1556':example('Sich den Namen einer Kollegin merken','新しい同僚の名前を早く___たい。','覚え','Ich möchte mir schnell den Namen des neuen Kollegen / der neuen Kollegin merken.'),
  'kc2k-1154':example('Beim Schach gegen eine Freundin verloren haben','昨日、チェスで友達に___。','負けた','Gestern habe ich beim Schach gegen einen Freund / eine Freundin verloren.'),
  'kc2k-1302':example('Nach einem Begriff in der Datenbank suchen','データベースでその用語を___。','検索した','Ich habe in der Datenbank nach dem Begriff gesucht.'),
  'kc2k-1772':example('In einem warmen Zimmer warten','外は寒いから、___部屋で待とう。','暖かい','Draußen ist es kalt, also lass uns in einem warmen Zimmer warten.'),
  'kc2k-0580':example('Eine Erkältung ist endlich auskuriert','風邪がやっと___。','治った','Meine Erkältung ist endlich vorbei.'),
  'kc2k-1918':example('Früh am Morgen aufstehen','明日は___起きなきゃ。','早く','Morgen muss ich früh aufstehen.'),
  'kc2k-1090':example('Die Ankunft eines Flugzeugs sachlich ankündigen','飛行機はまもなく___見込みです。','到着する','Das Flugzeug wird voraussichtlich in Kürze ankommen.'),
  'kc2k-1553':example('Aus Fehlern lernen und Erfahrungen sammeln','失敗からたくさんのことを___。','学んだ','Ich habe viel aus meinen Fehlern gelernt.'),
  'kc2k-1429':example('Eine Nachricht kommt beim Empfänger an','送ったメールはちゃんと___か。','届きました','Ist die E-Mail, die ich geschickt habe, auch angekommen?')
});
