/* Independent, ephemeral exercise planner. It has no access to the canonically
 * scheduled review queue, user data, account, or clock. */
export const STRANDS=Object.freeze(['meaning','production','context','listening']);
export const LENGTHS=Object.freeze([4,8,12]);
const fresh=()=>({recalled:0,practice:0,last:null});
const counter=(evidence,id,strand)=>evidence[id]?.[strand]||fresh();
const available=(audio,card)=>card.kind==='dialogue'?['meaning','context']:audio&&!card.word.startsWith('〜')?STRANDS:STRANDS.filter(k=>k!=='listening');
function rank(evidence,id,strands) {
  const values=strands.map(s=>counter(evidence,id,s));
  return values.some(v=>v.last==='practice')?0:values.every(v=>v.last===null)?1:values.some(v=>v.last===null)?2:3;
}
export function planPractice(items,{length=8,evidence={},choices={},audio=false,round=0}={}){
  if(!LENGTHS.includes(length))throw new Error('Unsupported practice length');
  const strands=audio?STRANDS:STRANDS.filter(k=>k!=='listening');
  const candidates=[...new Map(items.filter(c=>choices[c.id]!=='excluded').map(c=>[c.id,c])).values()];
  const ordered=candidates.map((card,index)=>({card,index,rank:rank(evidence,card.id,available(audio,card))}))
    .sort((a,b)=>Number(a.rank!==0)-Number(b.rank!==0)||Number(choices[b.card.id]==='priority')-Number(choices[a.card.id]==='priority')||a.rank-b.rank
      ||((a.index-round%candidates.length+candidates.length)%candidates.length)-((b.index-round%candidates.length+candidates.length)%candidates.length));
  const usage=Object.fromEntries(strands.map(s=>[s,0]));
  // In mixed mode alternate pools, preserving adaptive order within each.
  const pools=[ordered.filter(x=>x.card.kind!=='dialogue'),ordered.filter(x=>x.card.kind==='dialogue')];
  const mixed=pools.every(p=>p.length);
  const selection=mixed?Array.from({length:Math.min(length,ordered.length)},(_,i)=>{
    const preferred=pools[(i+round)%2];return (preferred.length?preferred:pools[(i+round+1)%2]).shift();
  }):ordered.slice(0,length);
  const tasks=selection.map(({card},index)=>{
    const valid=available(audio,card);
    const rotated=valid.map((_,i)=>valid[(i+index+round)%valid.length]);
    const priority = s=>{const e=counter(evidence,card.id,s);return e.last==='practice'?0:e.last===null?1:2;};
    const strand=[...rotated].sort((a,b)=>priority(a)-priority(b)||usage[a]-usage[b]
      ||(counter(evidence,card.id,a).recalled+counter(evidence,card.id,a).practice)-(counter(evidence,card.id,b).recalled+counter(evidence,card.id,b).practice))[0];
    usage[strand]++;
    return {id:card.id+'@'+strand,card,strand,retry:false};
  });
  return {tasks,index:0,evidence,results:[],retryCount:0,initialCount:tasks.length,finished:tasks.length===0};
}
export function ratePractice(session,rating){
  if(session.finished||!['recalled','practice','skipped'].includes(rating))return session;
  const task=session.tasks[session.index];if(!task)return session;
  let evidence=session.evidence;
  let tasks=session.tasks,retryCount=session.retryCount;
  if(rating!=='skipped'){
    const old=counter(evidence,task.card.id,task.strand);
    const value={...old,[rating]:old[rating]+1,last:rating};
    evidence={...evidence,[task.card.id]:{...evidence[task.card.id],[task.strand]:value}};
  }
  // At least two intervening *different* items, one retry per original,
  // at most three extra prompts total. Otherwise defer until another session.
  if(rating==='practice'&&!task.retry&&retryCount<3){
    const future=tasks.slice(session.index+1);
    const encountered=new Set();let insert=-1;
    for(let i=0;i<future.length;i++){
      if(future[i].card.id===task.card.id)break;
      encountered.add(future[i].card.id);
      if(encountered.size>=2){insert=session.index+2+i;break;}
    }
    if(insert>=0){
      tasks=[...tasks.slice(0,insert),{...task,id:task.id+'@retry',retry:true},...tasks.slice(insert)];
      retryCount++;
    }
  }
  const index=session.index+1;
  return {...session,tasks,index,evidence,retryCount,results:[...session.results,{id:task.card.id,strand:task.strand,rating,retry:task.retry}],finished:index>=tasks.length};
}
export function practiceSummary(session){
  const results=session.results;
  const reviewed=results.filter(r=>r.rating!=='skipped');
  const last=new Map(reviewed.map(r=>[r.id+'@'+r.strand,r.rating]));
  return {reviewed:reviewed.length,skipped:results.length-reviewed.length,items:new Set(reviewed.map(r=>r.id)).size,
    needsPractice:[...last.values()].filter(r=>r==='practice').length,retries:results.filter(r=>r.retry&&r.rating!=='skipped').length,
    strands:Object.fromEntries(STRANDS.map(strand=>[strand,reviewed.filter(r=>r.strand===strand).length]))};
}
export function describeTask(task){
  const c=task.card;
  if(c.kind==='dialogue')return task.strand==='meaning'
    ?{title:'Understand the dialogue',prompt:c.lead+'\n'+c.response,lang:'ja',instruction:c.question,answer:c.understanding}
    :{title:'Respond in the situation',prompt:c.context,lang:'en',instruction:c.prompt,answer:c.model};
  if(task.strand==='meaning')return {title:'Understand the expression',prompt:c.word,lang:'ja',instruction:'Recall the German meaning before revealing it.',answer:c.meanings.join(' · ')};
  if(task.strand==='listening')return {title:'Listen and understand',prompt:'Listen to the Japanese expression.',lang:'en',instruction:'Play the audio, then recall its meaning. No transcript until you reveal.',answer:c.meanings.join(' · ')};
  if(task.strand==='production')return {title:'Recall the Japanese expression',prompt:c.meanings.join(' · '),lang:'de',instruction:c.context,answer:c.word+' · '+c.reading};
  return {title:'Use the expression in context',prompt:c.cloze.replace('___','＿＿＿'),lang:'ja',instruction:c.context,answer:c.answer};
}
// Exact optional feedback. Other plausible answers require the learner's own comparison.
const norm=v=>String(v??'').normalize('NFKC').trim().replace(/[。！？!?]+$/u,'');
export function targetComparison(task,value){
  if(!norm(value))return 'empty';
  if(task.card.kind==='dialogue'||!['production','context'].includes(task.strand))return 'self-check';
  const targets=task.strand==='production'?[task.card.word,task.card.reading]:[task.card.answer];
  return targets.some(t=>norm(t)===norm(value))?'target':'compare';
}
