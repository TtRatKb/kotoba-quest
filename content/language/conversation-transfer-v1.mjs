/* Editorial targets from the roleplays, with new example contexts. IDs are local to the Lab. */
const pair=(key,hear,example,meaning,say,prompt,model,translation)=>Object.freeze({
  key,comprehension:Object.freeze({id:'kql-transfer-v1-'+key+'-understand',strand:'meaning',source:hear,prompt:example,answer:meaning}),
  production:Object.freeze({id:'kql-transfer-v1-'+key+'-produce',strand:'context',source:say,prompt,answer:model,translation})
});
export const transferPairs=Object.freeze([
  pair('cafe-order','お決まりですか','ご希望の日時はお決まりですか？','Haben Sie sich schon für einen gewünschten Termin entschieden?','一つお願いします','Bestelle in einer Bäckerei ein Melonenbrötchen.','メロンパンを一つお願いします。','Ein Melonenbrötchen, bitte.'),
  pair('cafe-change','〜てよろしいですか','こちらの番号にお電話してもよろしいですか？','Darf ich diese Nummer anrufen?','変えてもらえますか','Bitte darum, dein Zimmer gegen ein ruhigeres zu tauschen.','もう少し静かな部屋に変えてもらえますか？','Könnten Sie mir ein etwas ruhigeres Zimmer geben?'),
  pair('cafe-takeaway','店内でお召し上がり','店内でお召し上がりの場合はこちらでお待ちください。','Wenn Sie hier essen, warten Sie bitte hier.','持ち帰りでお願いします','Bestelle drei Gyoza-Portionen zum Mitnehmen.','餃子を三人前、持ち帰りでお願いします。','Drei Portionen Gyoza zum Mitnehmen, bitte.'),
  pair('friend-invite','久しぶりに','久しぶりに映画でも見に行かない？','Wollen wir mal wieder zusammen ins Kino gehen?','〜んだけど','Sage einem Freund, dass du helfen möchtest, aber heute keine Zeit hast.','手伝いたいんだけど、今日は時間がないんだ。','Ich würde gerne helfen, habe heute aber keine Zeit.'),
  pair('friend-time','〜はどう？','駅前の新しいカフェはどう？','Wie wäre es mit dem neuen Café vor dem Bahnhof?','〜ならどう？','Schlage vor, sich am Sonntag gegen drei zu treffen.','日曜の3時ごろならどう？','Wie wäre es am Sonntag gegen drei?'),
  pair('friend-reserve','いつもの','じゃあ、いつもの場所で待ち合わせよう。','Dann treffen wir uns am üblichen Ort.','〜ておく','Biete an, die Tickets im Voraus zu kaufen.','チケットを買っておくね。','Ich kaufe die Tickets schon mal.'),
  pair('station-delay','見合わせる','大雪のため、バスの運行を見合わせています。','Wegen starken Schneefalls ist der Busbetrieb vorübergehend eingestellt.','〜には、どうしたらいいですか','Frage, wie du zum Museum gelangen kannst.','美術館まで行くには、どうしたらいいですか？','Wie komme ich am besten zum Museum?'),
  pair('station-route','〜ほど','ホテルまで歩いて10分ほどです。','Zum Hotel sind es ungefähr zehn Minuten zu Fuß.','入口はどこにありますか','Frage nach dem Eingang der Bibliothek.','図書館の入口はどこにありますか？','Wo befindet sich der Eingang der Bibliothek?'),
  pair('station-ticket','〜と、〜が見える','橋を渡ると、左に公園が見えます。','Wenn Sie die Brücke überqueren, sehen Sie links einen Park.','〜直さないといけませんか','Frage, ob du das Formular noch einmal schreiben musst.','この書類を書き直さないといけませんか？','Muss ich dieses Dokument noch einmal schreiben?'),
  pair('colleague-deadline','〜までに','金曜日までに申し込んでください。','Melden Sie sich bitte spätestens bis Freitag an.','〜はずです','Sage, dass das Paket morgen ankommen müsste.','荷物は明日届くはずです。','Das Paket müsste morgen ankommen.'),
  pair('colleague-check','気になる','この説明、ちょっと気になるんですが。','Diese Erklärung gibt mir etwas zu denken.','確認してもらえますか','Bitte jemanden, die Adresse zu überprüfen.','住所を確認してもらえますか？','Könnten Sie die Adresse überprüfen?'),
  pair('colleague-send','〜なら時間がある','午前中なら時間があります。','Vormittags hätte ich Zeit.','それまでに〜ておく','Versprich, die Unterlagen bis dahin auszudrucken.','それまでに資料を印刷しておきます。','Ich drucke die Unterlagen bis dahin schon einmal aus.'),
  pair('shopping-problem','どうなさいましたか','こんにちは。今日はどうなさいましたか？','Guten Tag. Was führt Sie heute zu uns?','〜んですが','Erkläre im Laden höflich, dass der Reißverschluss der gestern gekauften Tasche kaputt ist.','昨日買ったバッグなんですが、ファスナーが壊れているんです。','Es geht um die Tasche, die ich gestern gekauft habe: Der Reißverschluss ist kaputt.'),
  pair('shopping-exchange','お持ちですか','会員カードはお持ちですか？','Haben Sie Ihre Mitgliedskarte dabei?','交換できますか','Frage nach einem Umtausch gegen eine andere Farbe.','別の色に交換できますか？','Kann ich es gegen eine andere Farbe umtauschen?'),
  pair('shopping-accept','〜でよろしいですか','お支払いはカードでよろしいですか？','Ist Kartenzahlung für Sie in Ordnung?','そちらでお願いします','Dir werden zwei Versandarten angeboten. Akzeptiere die zuletzt angebotene.','そちらでお願いします。','Bitte die Variante, die Sie gerade angeboten haben.'),
  pair('study-habit','最近〜どう？','最近、仕事のほうはどう？','Wie läuft die Arbeit in letzter Zeit?','〜ようにしている','Erzähle, dass du versuchst, jeden Morgen Japanisch zu hören.','毎朝、日本語を聞くようにしてるよ。','Ich versuche, jeden Morgen Japanisch zu hören.'),
  pair('study-speaking','どっちが得意','料理とお菓子作り、どっちが得意？','Was kannst du besser, kochen oder backen?','言葉が出てこない','Erzähle, dass dir beim Telefonieren oft die Wörter nicht sofort einfallen.','電話だと、なかなか言葉が出てこないんだ。','Am Telefon fallen mir die Wörter oft nicht so schnell ein.'),
  pair('study-feedback','〜しようか','一緒に発音の練習をしようか。','Wollen wir zusammen die Aussprache üben?','〜たら、教えてくれる？','Bitte einen Freund, dir zu sagen, falls du einen Fehler machst.','間違えたら、教えてくれる？','Sagst du mir Bescheid, wenn ich einen Fehler mache?')
]);
