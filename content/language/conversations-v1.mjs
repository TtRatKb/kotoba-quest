/* Original, fixed-path roleplays. No external dialogue sources. */
const turn=(reviewKey,partner,partnerDE,intent,model,modelDE,note)=>Object.freeze({reviewKey,partner,partnerDE,intent,model,modelDE,note});
const scene=(id,title,role,goal,turns,closing,closingDE)=>Object.freeze({
  id:'kql-conversation-v1-'+id,title,role,goal,turns:Object.freeze(turns),closing,closingDE,source:'original',frequency:null
});
export const conversations=Object.freeze([
  scene('cafe','A change of order','Café staff','Order a drink, change one detail and arrange takeaway.',[
    turn('cafe-order','いらっしゃいませ。ご注文はお決まりですか？','Willkommen. Wissen Sie schon, was Sie bestellen möchten?','Order an iced latte, please.','アイスラテを一つお願いします。','Einen Iced Latte, bitte.','一つお願いします ist eine einfache, höfliche Bestellform.'),
    turn('cafe-change','かしこまりました。牛乳でお作りしてよろしいですか？','Sehr gern. Dürfen wir ihn mit Kuhmilch zubereiten?','Ask whether it can be made with soy milk instead.','豆乳に変えてもらえますか？','Könnten Sie stattdessen Sojamilch verwenden?','〜てもらえますか formuliert eine höfliche Bitte um eine Änderung.'),
    turn('cafe-takeaway','はい、できますよ。店内でお召し上がりですか？','Ja, das geht. Möchten Sie hier trinken?','Say that you would like to take it away.','持ち帰りでお願いします。','Zum Mitnehmen, bitte.','持ち帰りで ist die übliche kurze Antwort auf die Frage nach dem Verzehrort.')
  ],'かしこまりました。少々お待ちください。','Sehr gern. Bitte warten Sie einen Moment.'),
  scene('friend','Rescheduling with a friend','Friend','Explain that you cannot meet on Friday and agree on another time.',[
    turn('friend-invite','金曜の夜、久しぶりにご飯でも行かない？','Wollen wir Freitagabend mal wieder zusammen essen gehen?','Say you would like to, but you have to work late on Friday.','行きたいんだけど、金曜は仕事で遅くなるんだ。','Ich würde gerne, aber am Freitag wird es wegen der Arbeit spät.','〜んだけど leitet eine Erklärung oder einen Einwand weich ein.'),
    turn('friend-time','そっか。じゃあ土曜はどう？','Ach so. Wie wäre es dann mit Samstag?','Suggest meeting on Saturday around six.','土曜の6時ごろならどう？','Wie wäre es Samstag gegen sechs?','〜なら greift die vorgeschlagene Möglichkeit auf; ごろ bezeichnet einen ungefähren Zeitpunkt.'),
    turn('friend-reserve','いいね！いつもの駅前のお店でいい？','Klingt gut! Ist das übliche Lokal vor dem Bahnhof okay?','Agree and offer to book a table beforehand.','うん、じゃあ予約しておくね。','Ja, dann reserviere ich schon mal.','〜ておく drückt eine Handlung aus, die man vorbereitend erledigt.')
  ],'ありがとう！土曜楽しみにしてるね。','Danke! Ich freue mich auf Samstag.'),
  scene('station','A disrupted journey','Station attendant','Find an alternative route and check whether you need a new ticket.',[
    turn('station-delay','申し訳ございません。この電車は運転を見合わせています。','Es tut uns leid. Der Betrieb dieses Zuges ist vorübergehend eingestellt.','Ask how you can get to Shinjuku.','新宿まで行くには、どうしたらいいですか？','Wie komme ich jetzt am besten nach Shinjuku?','〜には、どうしたらいいですか fragt nach dem nötigen Vorgehen.'),
    turn('station-route','地下鉄をご利用いただけます。ここから歩いて5分ほどです。','Sie können die U-Bahn benutzen. Von hier sind es etwa fünf Minuten zu Fuß.','Ask where the subway entrance is.','地下鉄の入口はどこにありますか？','Wo befindet sich der U-Bahn-Eingang?','〜はどこにありますか ist für konkrete Orte geeignet.'),
    turn('station-ticket','改札を出て右に曲がると、入口が見えますよ。','Wenn Sie den Bahnsteigbereich verlassen und rechts abbiegen, sehen Sie den Eingang.','Check whether you need to buy another ticket.','切符は買い直さないといけませんか？','Muss ich eine neue Fahrkarte kaufen?','買い直す bedeutet erneut kaufen; 〜ないといけない drückt Notwendigkeit aus.')
  ],'はい、地下鉄の切符は別に必要です。','Ja, Sie benötigen eine separate U-Bahn-Fahrkarte.'),
  scene('colleague','Clarifying a deadline','Colleague','Clarify a deadline, ask a colleague to check something and confirm what you will do.',[
    turn('colleague-deadline','この資料、明日の会議までに用意できそうですか？','Schaffen Sie es wohl, diese Unterlagen bis zur morgigen Besprechung vorzubereiten?','Say that you should be finished by this evening.','今日の夕方までには終わるはずです。','Bis heute Abend müsste ich fertig sein.','はずです drückt eine begründete Erwartung aus, keine Garantie.'),
    turn('colleague-check','助かります。グラフの数字だけ少し気になるんですが。','Das hilft mir. Nur bei den Zahlen in der Grafik bin ich etwas unsicher.','Ask if they could check the numbers with you.','一緒に数字を確認してもらえますか？','Könnten Sie die Zahlen mit mir überprüfen?','確認する heißt hier überprüfen; die Bitte lässt Raum für Zustimmung.'),
    turn('colleague-send','もちろんです。4時ごろなら時間があります。','Natürlich. Gegen vier hätte ich Zeit.','Agree and say you will send them the file before then.','では、それまでにファイルを送っておきます。','Dann schicke ich Ihnen die Datei bis dahin schon einmal.','それまでに setzt eine Frist; 〜ておく betont die Vorbereitung.')
  ],'分かりました。よろしくお願いします。','Verstanden. Vielen Dank für die Zusammenarbeit.'),
  scene('shopping','Exchanging a purchase','Shop assistant','Explain a clothing problem, request another size and finish the exchange.',[
    turn('shopping-problem','いらっしゃいませ。どうなさいましたか？','Willkommen. Was kann ich für Sie tun?','Explain that you bought this yesterday, but it was a little too small.','昨日こちらで買ったんですが、少し小さかったんです。','Ich habe das gestern hier gekauft, aber es war etwas zu klein.','〜んですが eröffnet die Problembeschreibung höflich, ohne direkt zu fordern.'),
    turn('shopping-exchange','そうでしたか。レシートはお持ちですか？','Ach so. Haben Sie den Kassenbon dabei?','Say yes and ask if you can exchange it for a larger size.','はい。もう一つ大きいサイズに交換できますか？','Ja. Kann ich es gegen eine Nummer größer umtauschen?','交換する ist umtauschen; もう一つ大きいサイズ meint die nächste Größe.'),
    turn('shopping-accept','はい、同じ色のLサイズがございます。こちらでよろしいですか？','Ja, wir haben Größe L in derselben Farbe. Ist diese in Ordnung?','Agree and thank them for their help.','はい、そちらでお願いします。ありがとうございます。','Ja, diese nehme ich bitte. Vielen Dank.','そちらでお願いします akzeptiert die angebotene Alternative höflich.')
  ],'かしこまりました。こちらで交換のお手続きをいたします。','Sehr gern. Wir nehmen den Umtausch hier vor.'),
  scene('study','A language exchange','Language partner','Talk about your Japanese learning, explain a challenge and ask for help.',[
    turn('study-habit','最近、日本語の勉強どう？','Wie läuft dein Japanischlernen in letzter Zeit?','Say you try to read a little every day.','毎日少しでも日本語を読むようにしてるよ。','Ich versuche jeden Tag wenigstens ein bisschen Japanisch zu lesen.','〜ようにしている beschreibt eine bewusste Gewohnheit.'),
    turn('study-speaking','いいね。読むのと話すの、どっちが得意？','Schön. Was kannst du besser, lesen oder sprechen?','Say that you can understand quite a bit, but words do not come to mind immediately when speaking.','読むと結構分かるんだけど、話すときはすぐに言葉が出てこないんだ。','Beim Lesen verstehe ich recht viel, aber beim Sprechen fallen mir die Wörter nicht sofort ein.','言葉が出てこない ist eine natürliche Beschreibung von Problemen beim spontanen Abruf.'),
    turn('study-feedback','分かる！じゃあ、今度一緒に会話の練習しようか。','Das kenne ich! Wollen wir dann demnächst zusammen Sprechen üben?','Agree and ask them to tell you when an expression sounds unnatural.','ぜひ！不自然な言い方があったら、教えてくれる？','Sehr gerne! Sagst du mir Bescheid, wenn eine Formulierung unnatürlich klingt?','〜たら bietet eine Bedingung; 〜てくれる？ ist eine lockere Bitte unter Freunden.')
  ],'もちろん！お互いに練習しよう。','Natürlich! Lass uns gegenseitig üben.')
]);
