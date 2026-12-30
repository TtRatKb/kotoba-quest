/* K6 studio uses existing editorial roleplays; no user-state reading or writes. */
import {conversations} from './content/language/conversations-v1.mjs';
export const SCENES=conversations;
export const MODES=Object.freeze(['listening','shadowing','conversation','writing']);
export const getScene=id=>SCENES.find(s=>s.id===id);
export function createStudio(){return {mode:'listening',sceneId:SCENES[0].id,index:0,drafts:{},text:false,meaning:false,model:false};}
export function promptFor(s){
 const scene=getScene(s.sceneId),turn=scene?.turns[s.index];
 if(!turn)return null;
 return {scene,turn,japanese:s.mode==='shadowing'?turn.model:turn.partner,meaning:s.mode==='shadowing'?turn.modelDE:turn.partnerDE};
}
const key=s=>s.mode+':'+s.sceneId+':'+s.index;
export function getDraft(s){return s.drafts[key(s)]||'';}
export function setDraft(s,value){return typeof value!=='string'?s:{...s,drafts:{...s.drafts,[key(s)]:value.slice(0,4000)}};}
function reset(s){return {...s,text:false,meaning:false,model:false};}
export function setMode(s,mode){return MODES.includes(mode)?reset({...s,mode}):s;}
export function setScene(s,id){return getScene(id)?reset({...s,sceneId:id,index:0}):s;}
export function step(s,delta){const max=getScene(s.sceneId).turns.length-1;return delta===1||delta===-1?reset({...s,index:Math.min(max,Math.max(0,s.index+delta))}):s;}
export function toggle(s,key){return ['text','meaning','model'].includes(key)?{...s,[key]:!s[key]}:s;}
export const escapeHTML=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
