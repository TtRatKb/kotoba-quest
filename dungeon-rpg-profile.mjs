/* Single camp-session profile for all three isolated build trials. */
import {CARDS,STARTER,DRAFT,createExpedition} from './dungeon-tactical-engine.mjs';
import {createClassicTrial} from './dungeon-rpg-classic.mjs';
import {BUILDS,SKILLS,ITEMS} from './dungeon-rpg-effects.mjs';
const clone=s=>structuredClone(s);
export const MODES=Object.freeze(['classic','tactical','language']);
export const nextLevelXP=level=>60+30*(level-1);
const copyCount=(deck,id)=>deck.filter(x=>x===id).length;
export function createCamp(){
 return {build:'momentum',level:1,xp:0,totalXP:0,skillPoints:2,skills:[],items:['inkblade','paperward'],equipment:{weapon:'inkblade',charm:'paperward'},
  cards:Object.fromEntries([...new Set(STARTER)].map(id=>[id,copyCount(STARTER,id)])),deck:[...STARTER],receipts:[],bossClears:0,pity:0,nextRun:1,active:null};
}
export function setBuild(p,id){return p.active||!Object.hasOwn(BUILDS,id)?p:{...p,build:id};}
export function equip(p,id){
 if(p.active||!p.items.includes(id)||!Object.hasOwn(ITEMS,id))return p;
 return {...p,equipment:{...p.equipment,[ITEMS[id].slot]:p.equipment[ITEMS[id].slot]===id?null:id}};
}
export function canLearn(p,id){return !p.active&&p.skillPoints>0&&Object.hasOwn(SKILLS,id)&&!p.skills.includes(id)&&(!SKILLS[id].parent||p.skills.includes(SKILLS[id].parent));}
export function learn(p,id){return canLearn(p,id)?{...p,skills:[...p.skills,id],skillPoints:p.skillPoints-1}:p;}
export function respec(p){return p.active?p:{...p,skillPoints:p.skillPoints+p.skills.length,skills:[]};}
export function editDeck(p,id,delta){
 if(p.active||!Object.hasOwn(CARDS,id)||![1,-1].includes(delta))return p;
 const deck=[...p.deck],count=copyCount(deck,id);
 if(delta===1){if(deck.length>=12||count>=(p.cards[id]||0))return p;deck.push(id);}
 else{if(count===0||deck.length<=8)return p;deck.splice(deck.indexOf(id),1);}
 return {...p,deck};
}
export function validDeck(p){return p.deck.length>=8&&p.deck.length<=12&&p.deck.filter(id=>CARDS[id]?.damage&&!CARDS[id]?.charged).length>=3&&p.deck.filter(id=>CARDS[id]?.block).length>=2&&p.deck.every(id=>Object.hasOwn(CARDS,id)&&copyCount(p.deck,id)<=(p.cards[id]||0));}
export function launch(p,mode,random=Math.random){
 if(p.active||!MODES.includes(mode)||(mode!=='classic'&&!validDeck(p)))return null;
 const id='trial-'+p.nextRun,config={build:p.build,skills:p.skills,equipment:p.equipment,deck:p.deck};
 const run=mode==='classic'?createClassicTrial(config,p.nextRun-1):createExpedition(mode,random,config);
 return {profile:{...p,nextRun:p.nextRun+1,active:{id,mode}},run:{...run,trialId:id}};
}
function grantXP(p,amount){
 p.xp+=amount;p.totalXP+=amount;
 while(p.xp>=nextLevelXP(p.level)){p.xp-=nextLevelXP(p.level);p.level++;p.skillPoints++;}
}
const choose=(items,random)=>items[Math.max(0,Math.min(items.length-1,Math.floor(random()*items.length)))];
// Identical encounter-level rewards for all three modes. Claims are idempotent inside this session.
export function claimClear(profile,run,random=Math.random){
 const a=profile.active;
 if(!a||run.trialId!==a.id||run.mode!==a.mode||run.enemy?.hp!==0||!(run.encounter===0&&run.phase==='draft'||run.encounter===1&&run.phase==='victory'))return profile;
 const key=a.id+':'+run.encounter;
 if(profile.receipts.some(r=>r.id===key)||run.encounter===1&&!profile.receipts.some(r=>r.id===a.id+':0'))return profile;
 const p=clone(profile),boss=run.encounter===1,xp=boss?40:30;
 const card=DRAFT[p.receipts.length%DRAFT.length];p.cards[card]=(p.cards[card]||0)+1;
 let rare=null;
 if(boss){
  p.bossClears++;p.pity++;
  const remaining=Object.keys(ITEMS).filter(id=>ITEMS[id].rarity==='Rare'&&!p.items.includes(id));
  if(remaining.length&&(p.pity>=4||random()<.25)){rare=choose(remaining,random);p.items.push(rare);p.pity=0;}
 }
 const prior=p.level;grantXP(p,xp);
 p.receipts.push({id:key,mode:run.mode,encounter:run.encounter,xp,card,rare,levels:p.level-prior});
 return p;
}
export function finishRun(p,run){
 if(!p.active||run.trialId!==p.active.id||!['victory','defeat','ended'].includes(run.phase))return p;
 return {...p,active:null};
}
