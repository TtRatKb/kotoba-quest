// Editorial candidates only; never import into the Core pack or use as accepted answers.
const card=(packEntryId,word,reading,group,cue,cloze,answer,translation,note)=>Object.freeze({
  packEntryId,word,reading,group,cue,cloze,answer,translation,note,
  example:cloze.replace('___',answer)
});
export const contextPack=Object.freeze({
  id:'kotoba-core-2000',version:'3.1.0-full-frequency-rebalance',edition:'core-context-v1',
  cards:Object.freeze([
    card('kc2k-1554','習う','ならう','Learning','Klavierunterricht bei einer Lehrerin nehmen','先生にピアノを___います。','習って','Ich nehme bei einer Lehrerin / einem Lehrer Klavierunterricht.','習う betont das Lernen von jemandem oder im Unterricht.'),
    card('kc2k-0753','無くす','なくす','Losing','Den Hausschlüssel verlegt oder verloren haben','家の鍵を___しまいました。','無くして','Ich habe meinen Hausschlüssel verloren.','無くす bzw. なくす: etwas verlieren. Nicht die Niederlage in einem Spiel.'),
    card('kc2k-0757','探す','さがす','Searching','Eine verlegte Brieftasche suchen','財布を___います。部屋のどこかにあるはずです。','探して','Ich suche meine Brieftasche. Sie muss irgendwo im Zimmer sein.','探す: etwas oder jemanden suchen. Auch andere Formulierungen sind möglich.'),
    card('kc2k-0666','温かい','あたたかい','Warmth','Ein warmes Getränk bestellen','___飲み物をお願いします。','温かい','Ein warmes Getränk, bitte.','温かい ist eine typische Schreibung für die Wärme von Speisen und Getränken.'),
    card('kc2k-0360','直る','なおる','Recovery','Der defekte Computer funktioniert wieder','パソコンがやっと___。','直った','Der Computer funktioniert endlich wieder.','直る: wieder in Ordnung kommen; bei Gesundheit ist 治る die übliche Schreibung.'),
    card('kc2k-1917','速く','はやく','Time & speed','Schneller schwimmen als früher (Geschwindigkeit)','前より___泳げるようになった。','速く','Ich kann jetzt schneller schwimmen als früher.','速く betont die Geschwindigkeit. 早く betont einen frühen Zeitpunkt oder kurze Dauer.'),
    card('kc2k-0407','着く','つく','Arrival','Am Bahnhof ankommen (alltägliche kurze Formulierung)','駅に___ら、連絡してね。','着いた','Melde dich, wenn du am Bahnhof angekommen bist.','着く und 到着する können sich hier überschneiden. 着く ist eine knappe alltägliche Formulierung.'),
    card('kc2k-1556','覚える','おぼえる','Learning','Sich die Aussprache eines neuen Wortes merken','新しい単語の発音を___たい。','覚え','Ich möchte mir die Aussprache des neuen Wortes merken.','覚える betont Einprägen oder Behalten, nicht das Unterrichtnehmen.'),
    card('kc2k-1154','負ける','まける','Losing','Ein Spiel gegen eine andere Mannschaft verlieren','昨日の試合で相手チームに___。','負けた','Gestern haben wir gegen die andere Mannschaft verloren.','試合に負ける / 相手に負ける: eine Niederlage erleiden.'),
    card('kc2k-1302','検索する','けんさくする','Searching','Gezielt eine Adresse im Internet suchen','店の住所をネットで___。','検索した','Ich habe die Adresse des Ladens im Internet gesucht.','検索する betont die Suche in einem Informationssystem. ネットで探す kann ebenfalls natürlich sein.'),
    card('kc2k-1772','暖かい','あたたかい','Warmth','Ein warmer Frühlingstag (Wetter)','今日は___ね。散歩に行こう。','暖かい','Heute ist es warm, nicht wahr? Lass uns spazieren gehen.','暖かい beschreibt typischerweise die Wärme der Umgebung oder des Wetters.'),
    card('kc2k-0580','治る','なおる','Recovery','Eine Verletzung ist schon verheilt','けがはもう___か。','治りました','Ist die Verletzung schon verheilt?','治る ist die typische Schreibung bei Genesung oder Heilung.'),
    card('kc2k-1918','早く','はやく','Time & speed','Morgen früher als sonst das Haus verlassen (Zeitpunkt)','明日はいつもより___家を出る。','早く','Morgen gehe ich früher als sonst aus dem Haus.','早く bezieht sich hier auf den Zeitpunkt, nicht auf die Laufgeschwindigkeit.'),
    card('kc2k-1090','到着する','とうちゃくする','Arrival','Planmäßig am Ziel ankommen (etwa in einer Durchsage)','列車は予定どおり___見込みです。','到着する','Der Zug wird voraussichtlich planmäßig ankommen.','到着する eignet sich auch für sachliche Ankunftsmeldungen. 着く kann je nach Kontext ebenfalls passen.'),
    card('kc2k-1553','学ぶ','まなぶ','Learning','Sich Wissen über Geschichte aneignen','大学で日本の歴史を___います。','学んで','Ich studiere an der Universität die Geschichte Japans.','学ぶ betont den Erwerb von Wissen. 勉強する und andere Verben können in ähnlichen Situationen passen.'),
    card('kc2k-1429','届く','とどく','Arrival','Ein bestelltes Paket wird morgen zugestellt','注文した荷物は明日___そうです。','届く','Das bestellte Paket soll morgen ankommen.','届く betont das Erreichen des Empfängers. 荷物が着く / 到着する können ebenfalls passen.')
  ])
});
