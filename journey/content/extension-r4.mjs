/* Additive curriculum: R3 tasks retain their exact IDs and definitions. */
import {OBJECTIVE_BY_ID,LEARNING_ITEMS as BASE} from './curriculum.mjs';
export const R4_CONTENT_VERSION='journey-books-v2';
const tr=(de,en)=>({de,en});
const items=[];
function task(key,id,phase,skill,direction,format,config){
 const objectiveId='journey:books:'+key,o=OBJECTIVE_BY_ID[objectiveId];
 items.push({id:'books-v2:'+id,familyId:'books-v2:'+id,objectiveId,skill,subskill:skill,band:o.band,direction,phase,format,type:'typed',source:{...o.source,version:R4_CONTENT_VERSION},canDo:o.canDo,...config});
}
const translate=tr('Übersetze ins Japanische; verwende den gelernten Ausdruck.','Translate into Japanese using the target expression.');
const correct=tr('Korrigiere den ganzen Satz.','Correct the entire sentence.');
const conjugate=tr('Setze das Verb in die passende Form.','Put the verb into the appropriate form.');
task('impression','impression-translation','review','vocabularyProduction','produce-jp','translation',{prompt:translate,stimulus:tr('Ich schrieb meine Eindrücke zum Film.','I wrote my impressions of the film.'),accepted:['映画の感想を書いた','映画の感想を書きました','映画についての感想を書いた','えいがのかんそうをかいた','えいがのかんそうをかきました'],model:'映画の感想を書きました。',explanation:tr('感想 bezeichnet einen persönlichen Eindruck; 書いた und 書きました sind beide möglich.','感想 expresses a personal impression; both plain and polite past forms are possible.')});
task('character','character-translation','review','vocabularyReception','jp-understand','translation',{prompt:tr('Übersetze den markierten Ausdruck.','Translate the marked expression.'),stimulus:'好きな（登場人物）は誰？',answerLocale:'target',accepted:{de:['Figur','Charakter','Romanfigur','auftretende Person'],en:['character','fictional character','character in the story']},model:tr('Figur / Charakter','character'),readingHint:'とうじょうじんぶつ'});
task('experience','experience-conjugation','lesson','grammar','jp-form','conjugation',{prompt:conjugate,stimulus:'この本を＿＿ことがある。 (読む)',accepted:['読んだ','よんだ'],model:'読んだ',explanation:tr('読む ist ein Godan-Verb: む → んだ in der た-Form.','読む is a godan verb: む becomes んだ in the past form.')});
task('experience','experience-conjugation-review','review','grammar','jp-form','conjugation',{prompt:conjugate,stimulus:'この作家に＿＿ことがある。 (会う)',accepted:['会った','あった'],model:'会った',explanation:tr('会う → 会った; vor ことがある steht die た-Form.','会う → 会った; use the past plain form before ことがある.')});
task('contrast','contrast-correction','lesson','grammar','jp-form','correction',{prompt:correct,stimulus:'長い本が嫌いだわけではない。',accepted:['長い本が嫌いなわけではない','ながいほんがきらいなわけではない'],model:'長い本が嫌いなわけではない。',explanation:tr('嫌い ist ein な-Adjektiv: vor わけ steht な, nicht だ.','嫌い is a na-adjective: use な, not だ, before わけ.')});
task('contrast','contrast-correction-review','review','grammar','jp-form','correction',{prompt:correct,stimulus:'この物語が退屈だわけではない。',accepted:['この物語が退屈なわけではない','このものがたりがたいくつなわけではない'],model:'この物語が退屈なわけではない。',explanation:tr('退屈な + わけではない.','退屈な + わけではない.')});
task('compare','compare-dialogue','lesson','grammar','jp-form','dialogue',{prompt:tr('Vervollständige die Antwort mit einer Vergleichsform.','Complete the reply using the comparison pattern.'),stimulus:'A: 二巻目はどう？ B: 一巻目＿＿、読みやすいよ。',accepted:['に比べて','にくらべて'],model:'に比べて',explanation:tr('Der erste Band ist der Vergleichsmaßstab.','The first volume is the point of comparison.')});
task('compare','compare-dialogue-review','review','grammar','jp-form','dialogue',{prompt:tr('Ergänze die Antwort.','Complete the reply.'),stimulus:'A: 前の作品と違う？ B: 前の作品＿＿、会話が多いね。',accepted:['に比べて','にくらべて'],model:'に比べて'});
task('listen-recommendation','dictation','lesson','listening','jp-understand','dictation',{prompt:tr('Schreibe den gehörten japanischen Satz auf.','Write down the Japanese sentence you hear.'),audioText:'この本は読みやすいです。',accepted:['この本は読みやすいです','このほんはよみやすいです'],model:'この本は読みやすいです。',explanation:tr('読みやすい bedeutet leicht zu lesen.','読みやすい means easy to read.')});
task('listen-recommendation','dictation-variant','lesson','listening','jp-understand','dictation',{prompt:tr('Schreibe den gehörten japanischen Satz auf.','Write down the Japanese sentence you hear.'),audioText:'会話が面白かったです。',accepted:['会話が面白かったです','かいわがおもしろかったです'],model:'会話が面白かったです。'});
task('recommendation','shadowing','lesson','speaking','produce-jp','shadowing',{type:'open',prompt:tr('Höre den Satz und sprich ihn mehrmals nach.','Listen and repeat the sentence several times.'),audioText:'展開が速くて、最後まで楽しめました。',rubric:[tr('Ich konnte den Satz vollständig nachsprechen.','I could repeat the entire sentence.'),tr('Ich habe auf Pausen und Rhythmus geachtet.','I paid attention to pauses and rhythm.')],model:'展開が速くて、最後まで楽しめました。'});
task('recommendation','dialogue-writing','lesson','writing','produce-jp','free-writing',{type:'open',prompt:tr('Eine Freundin fragt: 最近、何か面白い本を読んだ？ Antworte in zwei bis drei japanischen Sätzen.','A friend asks: 最近、何か面白い本を読んだ？ Reply in two or three Japanese sentences.'),rubric:[tr('Ich habe direkt auf die Frage geantwortet.','I answered the question directly.'),tr('Ich habe meine Meinung begründet.','I explained my opinion.')],model:'最近、面白い小説を読みました。登場人物が個性的で、展開も速かったです。'});
// A dictated form is useful practice but does not measure comprehension by itself.
items.find(i=>i.id==='books-v2:dictation').evidenceRule='practice-only';
items.find(i=>i.id==='books-v2:dictation-variant').evidenceRule='practice-only';
const freeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
export const R4_ITEMS=freeze(items);
export const ALL_LEARNING_ITEMS=Object.freeze([...BASE,...R4_ITEMS]);
export const ALL_LEARNING_BY_ID=Object.freeze(Object.fromEntries(ALL_LEARNING_ITEMS.map(i=>[i.id,i])));
