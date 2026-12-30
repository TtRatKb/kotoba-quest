/* Original K2 practice models; open comparisons, not canonical grammar records. */
const task=(id,label,prompt,secondary,example,exampleTranslation,explanation)=>Object.freeze({
  id:'k2-revision-'+id,kind:'open',label,prompt,secondary,example,exampleTranslation,explanation,options:null,scored:false
});
export const dailyRevisions=Object.freeze([
  task('casual','Rephrase naturally','明日までにレポートを出さなければならない。','Say this to a close friend in a more conversational way.','明日までにレポート出さなきゃ。','Ich muss den Bericht bis morgen abgeben.','なければならない often contracts to なきゃ in casual conversation; dropping を here is common, not required.'),
  task('tense','Correct the sentence','昨日、駅に着くました。','Fix the polite past form.','昨日、駅に着きました。','Gestern bin ich am Bahnhof angekommen.','着く → 着きます → 着きました. The dictionary form cannot attach directly to ました.'),
  task('contrast','Rephrase a preference','日本語は難しいです。でも、勉強するのは楽しいです。','Link the two ideas with けど in one neutral sentence.','日本語は難しいけど、勉強するのは楽しいです。','Japanisch ist schwierig, aber das Lernen macht Spaß.','An i-adjective can be followed by けど directly. Other natural formulations may work.'),
  task('particle','Correct the particle','図書館に本を読んだ。','Express where the action of reading took place.','図書館で本を読んだ。','Ich habe in der Bibliothek ein Buch gelesen.','で marks the location of an action here. に commonly marks a destination or location of existence.')
]);
