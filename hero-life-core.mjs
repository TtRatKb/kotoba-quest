/* K5 non-persistent side-story state, independent of the authoritative Story Reader. */
import {SIDE_STORIES} from './content/hero/side-stories-v1.mjs';
const catalog=new Map(SIDE_STORIES.map(s=>[s.id,s]));
export const findScene=id=>catalog.get(id);
export function localDay(date=new Date()){
 return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
}
function rotate(day,all,count){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(day))return all.slice(0,count);
 const serial=Math.floor(Date.parse(day+'T00:00:00Z')/86400000);
 if(!Number.isFinite(serial))return all.slice(0,count);
 const offset=((serial*count)%all.length+all.length)%all.length;
 return Array.from({length:Math.min(count,all.length)},(_,i)=>all[(offset+i)%all.length]);
}
export const dailyRotation=day=>rotate(day,SIDE_STORIES.filter(s=>s.kind==='private'||s.kind==='group'),3);
export const dailyPlans=day=>rotate(day,SIDE_STORIES.filter(s=>s.kind==='outing'),1);
export function createHeroLife(day=localDay()){return {day,opened:null,sessions:{},memories:[],settings:{furigana:true,translations:false}};}
export function setDay(state,day){return state.day===day?state:{...state,day};}
export function setSupport(state,key,value){
 if(!Object.hasOwn(state.settings,key)||typeof value!=='boolean')return state;
 return {...state,settings:{...state.settings,[key]:value}};
}
function openingFor(state,scene){
 const prior=scene.follow&&state.sessions[scene.follow.source];
 const variant=prior?.complete&&scene.follow.variants[prior.choice];
 return variant?[...variant,...scene.opening]:[...scene.opening];
}
export function openScene(state,id){
 const scene=findScene(id);if(!scene)return state;
 if(state.sessions[id])return {...state,opened:id};
 return {...state,opened:id,sessions:{...state.sessions,[id]:{opening:openingFor(state,scene),choice:null,complete:false,draft:'',model:false}}};
}
export function leaveScene(state){return state.opened===null?state:{...state,opened:null};}
function updateSession(state,update){
 const id=state.opened,session=state.sessions[id];if(!session)return state;
 return {...state,sessions:{...state.sessions,[id]:{...session,...update}}};
}
export function chooseReply(state,id){
 const scene=findScene(state.opened),session=state.sessions[state.opened];
 if(!scene||!session||session.choice||session.complete||!scene.choices.some(c=>c.id===id))return state;
 return updateSession(state,{choice:id});
}
export function finishScene(state){
 const scene=findScene(state.opened),session=state.sessions[state.opened];
 const choice=scene?.choices.find(c=>c.id===session?.choice);
 if(!choice||session.complete)return state;
 const next=updateSession(state,{complete:true});
 return {...next,memories:[...next.memories,{id:scene.id,thread:scene.thread,title:scene.title,choice:choice.id,text:choice.memory}]};
}
export function setDraft(state,text){
 if(typeof text!=='string')return state;
 return updateSession(state,{draft:text.slice(0,2000)});
}
export function toggleModel(state){
 const session=state.sessions[state.opened];return session?updateSession(state,{model:!session.model}):state;
}
export function sceneStatus(state,id){
 const s=state.sessions[id];return s?.complete?'Complete':s?'In progress':'New';
}
export function transcript(state,id=state.opened){
 const s=state.sessions[id],scene=findScene(id);
 if(!s||!scene)return [];
 const c=scene.choices.find(c=>c.id===s.choice);
 return [...s.opening,...(c?[c.reply,...c.replies]:[])];
}
export function stripReadings(text){return String(text??'').replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g,'$1');}
export function escapeHTML(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
export function jpMarkup(value,furigana=true){
 const s=String(value??'');let result='',cursor=0;
 for(const m of s.matchAll(/\[\[([^|\]]+)\|([^\]]+)\]\]/g)){
  result+=escapeHTML(s.slice(cursor,m.index));result+=furigana?`<ruby>${escapeHTML(m[1])}<rt>${escapeHTML(m[2])}</rt></ruby>`:escapeHTML(m[1]);cursor=m.index+m[0].length;
 }
 return result+escapeHTML(s.slice(cursor));
}
