/* Separate direct-hit trial for the shared preview. Never loads the legacy Dungeon engine. */
import {FOES} from './dungeon-tactical-engine.mjs';
import {QUESTIONS} from './dungeon-tactical-language.mjs';
import {checkTyped} from './daily-engine.mjs';
import {initModifiers,maxHealth,openingShield,modifyAction,resetEncounter} from './dungeon-rpg-effects.mjs';
function begin(s){
 resetEncounter(s.rpg);s.phase='battle';s.shield=openingShield(s.rpg);s.enemy={hp:FOES[s.encounter].hp,shield:8,weak:0,vulnerable:0};
 s.feedback=null;s.log=[FOES[s.encounter].name+' appears with 8 shield.',...s.log].slice(0,8);return s;
}
export function createClassicTrial(config,offset=0){
 const rpg=initModifiers(config),hp=maxHealth(rpg);
 return begin({mode:'classic',encounter:0,hp,maxHp:hp,rpg,index:offset%QUESTIONS.length,attempts:0,correct:0,log:[],turns:0});
}
export function classicQuestion(s){return QUESTIONS[s.index%QUESTIONS.length];}
export function classicAnswer(state,input,skip=false){
 if(state.phase!=='battle'||state.feedback||(!skip&&!String(input??'').trim()))return state;
 const s=structuredClone(state),q=classicQuestion(s),ok=!skip&&checkTyped(q,input);
 let damage=0,hurt=0;
 if(!skip)s.attempts++;
 if(ok){
  s.correct++;
  const effect=modifyAction(s.rpg,{damage:10,classic:true});
  damage=effect.damage;
  if(s.enemy.vulnerable){damage=Math.floor(damage*1.5);s.enemy.vulnerable--;}
  const blocked=Math.min(Math.max(0,s.enemy.shield-effect.pierce),damage);s.enemy.shield-=blocked;
  s.enemy.hp=Math.max(0,s.enemy.hp-damage+blocked);s.shield+=effect.block;s.enemy.vulnerable+=effect.vulnerable;s.enemy.weak=Math.max(s.enemy.weak,effect.weak);
  s.log=['Direct hit · '+damage+' damage'+(effect.block?' · +'+effect.block+' shield':'')+(effect.notes.length?' · '+effect.notes.join(' · '):''),...s.log].slice(0,8);
  if(!s.enemy.hp)s.phase=s.encounter===FOES.length-1?'victory':'draft';
 }else if(!skip){
  // Only mild encounter HP pressure; no items/XP/skills/learning-state penalty.
  const strike=Math.max(0,5+s.encounter*2-(s.enemy.weak?4:0));if(s.enemy.weak)s.enemy.weak--;
  const block=Math.min(s.shield,strike);s.shield-=block;hurt=strike-block;s.hp=Math.max(0,s.hp-hurt);
  if(!s.hp)s.phase='defeat';
 }
 s.feedback={ok,skip,model:q.model,example:q.example,translation:q.translation,damage,hurt};
 return s;
}
export function nextClassic(state){
 if(state.phase!=='battle'||!state.feedback)return state;
 const s=structuredClone(state);s.index=(s.index+1)%QUESTIONS.length;s.feedback=null;s.turns++;return s;
}
export function continueClassic(state){
 if(state.phase!=='draft')return state;
 const s=structuredClone(state);s.index=(s.index+1)%QUESTIONS.length;s.encounter++;s.hp=Math.min(s.maxHp,s.hp+12);return begin(s);
}
