import {situations} from './content/language/situations-v1.mjs';
import {expressions} from './content/language/expressions.mjs';
import {initGuidedPractice} from './language-practice-ui.mjs';
import {parseCoreCatalog,matchCore,selectExpressions,setChoice,evaluateCloze} from './language-lab.mjs';

const $ = id=>document.getElementById(id);
let choices={}, pack=null, current=null, visible=[];
const practice=initGuidedPractice({getItems:()=>visible,getChoices:()=>choices,getSituations:()=>situations.filter(c=>!$('theme').value||$('theme').value==='all'||c.theme===$('theme').value)});
const txt=(id,value)=>{$(id).textContent=value;};
function action(label,fn,selected=false){
  const b=document.createElement('button');b.type='button';b.className='secondary';
  b.textContent=label;b.setAttribute('aria-current',String(selected));b.addEventListener('click',fn);
  return b;
}
function renderLists(){
  visible=selectExpressions({track:$('track').value,theme:$('theme').value,choices});
  txt('queue-count',visible.length+' expressions available');practice.update();
  $('items').replaceChildren(...visible.map(c=>action(c.context+(choices[c.id]==='priority'?' · priority':''),()=>show(c.id),c.id===current?.id)));
  $('excluded').replaceChildren(...expressions.filter(c=>choices[c.id]==='excluded').map(c=>action('Restore '+c.word,()=>{
    choices=setChoice(choices,c.id,'normal');reselect();
  })));
}
function renderCore(){
  const match=current&&matchCore(current,pack);
  txt('core-match',match?.status==='exact'?'Also in Core catalog':match?.status==='no-exact-match'?'No exact Core catalog match':match?.status==='ambiguous'?'Multiple catalog matches':'Core match unknown');
}
function show(id){
  current=visible.find(c=>c.id===id)||null;
  $('study-empty').hidden=!!current;$('study-content').hidden=!current;
  renderLists();if(!current)return;
  txt('register',current.register);renderCore();
  txt('situation',current.context);txt('cloze',current.cloze.replace('___','＿＿＿'));
  txt('word',current.word);txt('reading',current.reading);txt('meanings',current.meanings.join(' · '));
  txt('collocation',current.collocation);txt('usage',current.usage||'');$('usage').hidden=!current.usage;txt('example',current.example);txt('translation',current.translation);txt('transfer',current.transfer);
  $('answer').value='';$('production').value='';$('solution').hidden=true;$('result').hidden=true;$('reveal').hidden=false;
  txt('priority',choices[id]==='priority'?'Remove priority':'Prioritize');
}
function reselect(){renderLists();show(visible.some(c=>c.id===current?.id)?current.id:visible[0]?.id);}
function reveal(){$('solution').hidden=false;$('reveal').hidden=true;}
$('track').addEventListener('change',reselect);$('theme').addEventListener('change',reselect);
$('answer-form').addEventListener('submit',e=>{
  e.preventDefault();if(!current)return;
  const verdict=evaluateCloze(current,$('answer').value);
  if(verdict==='empty'){txt('result','Try an answer or reveal the expression.');$('result').hidden=false;return;}
  txt('result',verdict==='target'?'Target form matched. Now try the new situation.':'Compare your answer with the target form. Other valid expressions may fit.');
  $('result').hidden=false;reveal();
});
$('reveal').addEventListener('click',reveal);
$('next').addEventListener('click',()=>{
  if(visible.length)show(visible[(visible.findIndex(c=>c.id===current?.id)+1)%visible.length].id);
});
$('priority').addEventListener('click',()=>{
  if(!current)return;choices=setChoice(choices,current.id,choices[current.id]==='priority'?'normal':'priority');
  renderLists();txt('priority',choices[current.id]==='priority'?'Remove priority':'Prioritize');
});
$('skip').addEventListener('click',()=>{if(current){choices=setChoice(choices,current.id,'excluded');reselect();}});
$('reset-choices').addEventListener('click',()=>{choices={};reselect();});
reselect();
// Static public catalog only: never load/evaluate index.html as an app or read a save.
fetch('./index.html',{cache:'no-store',credentials:'omit'}).then(r=>{if(!r.ok)throw Error('catalog unavailable');return r.text();})
  .then(html=>{pack=parseCoreCatalog(html);renderCore();}).catch(()=>{pack=null;renderCore();});
