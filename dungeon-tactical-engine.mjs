/* K3 isolated combat prototype: only expedition memory, no legacy state or rewards. */
import {initModifiers,maxHealth,openingShield,resetEncounter,resetRound,modifyAction} from './dungeon-rpg-effects.mjs';
export const CARDS=Object.freeze({
  strike:{name:'Strike',cost:1,damage:8,type:'attack',text:'Deal 8 damage.'},
  ward:{name:'Paper Ward',cost:1,block:9,type:'guard',text:'Gain 9 shield.'},
  overcharge:{name:'Overcharge',cost:2,damage:19,type:'attack',charged:true,text:'Deal 19 damage.'},
  expose:{name:'Expose',cost:1,damage:4,vulnerable:2,type:'control',text:'Deal 4 damage. Next 2 hits deal +50% damage.'},
  riposte:{name:'Riposte',cost:1,damage:5,block:5,type:'guard',text:'Deal 5 damage and gain 5 shield.'},
  suppress:{name:'Binding Ink',cost:1,damage:7,weak:1,type:'control',text:'Deal 7 damage. Reduce next enemy attack by 4.'},
  reinforce:{name:'Fortify',cost:2,block:19,type:'guard',text:'Gain 19 shield.'},
  arc:{name:'Arc Strike',cost:1,damage:13,charged:true,type:'attack',text:'Deal 13 damage.'},
  insight:{name:'Insight',cost:1,block:4,draw:2,type:'control',text:'Gain 4 shield and draw 2 cards.'}
});
Object.values(CARDS).forEach(Object.freeze);
export const STARTER=Object.freeze(['strike','strike','strike','ward','ward','ward','overcharge','expose','riposte','strike']);
export const DRAFT=Object.freeze(['suppress','reinforce','arc','insight']);
export const FOES=Object.freeze([
  {name:'Ink Sentinel',icon:'◈',hp:58,intents:[{attack:14},{attack:10,block:7},{attack:22}]},
  {name:'The Gilded Archivist',icon:'✦',hp:83,intents:[{attack:17},{block:14},{attack:25},{attack:13,block:8}]}
].map(f=>Object.freeze({...f,intents:Object.freeze(f.intents.map(Object.freeze))})));
const clone=s=>structuredClone(s);
function shuffle(cards,random){const a=[...cards];for(let i=a.length-1;i>0;i--){const j=Math.min(i,Math.max(0,Math.floor(random()*(i+1))));[a[i],a[j]]=[a[j],a[i]];}return a;}
function draw(s,count,random){while(count-->0&&s.hand.length<8){if(!s.draw.length){s.draw=shuffle(s.discard,random);s.discard=[];}if(!s.draw.length)break;s.hand.push(s.draw.pop());}}
function entry(s,message){s.log=[message,...s.log].slice(0,8);}
function begin(s,random){s.phase='battle';s.round=1;s.energy=3;resetEncounter(s.rpg);s.shield=openingShield(s.rpg);s.charge=false;s.boost=false;s.questionUsed=false;s.question=null;s.feedback=null;s.enemy={hp:FOES[s.encounter].hp,shield:0,weak:0,vulnerable:0};s.hand=[];s.discard=[];s.draw=shuffle(s.deck,random);draw(s,5,random);entry(s,FOES[s.encounter].name+' appears.');return s;}
export function createExpedition(mode='tactical',random=Math.random,config=null){
  if(!['tactical','language'].includes(mode))throw Error('Unknown combat mode');
  const rpg=initModifiers(config),hp=maxHealth(rpg);
  return begin({mode,encounter:0,hp,maxHp:hp,deck:config?[...config.deck]:[...STARTER],...(rpg?{rpg}:{}),log:[],rewarded:[],attempts:{},seen:[],retry:[],turns:0},random);
}
export function intent(s){return FOES[s.encounter].intents[(s.round-1)%FOES[s.encounter].intents.length];}
export function canPlay(s,index){const card=CARDS[s.hand[index]];return s.phase==='battle'&&!!card&&card.cost<=s.energy&&!(s.mode==='language'&&card.charged&&!s.charge);}
function winFight(s){s.phase=s.encounter===FOES.length-1?'victory':'draft';s.question=null;s.boost=false;s.charge=false;entry(s,s.phase==='victory'?'Expedition complete!':'Encounter cleared. Choose a card or continue.');}
export function playCard(state,index,random=Math.random){
  if(!Number.isInteger(index)||!canPlay(state,index))return state;
  const s=clone(state),id=s.hand.splice(index,1)[0],c=CARDS[id];s.energy-=c.cost;s.discard.push(id);
  if(s.mode==='language'&&c.charged)s.charge=false;
  const effect=modifyAction(s.rpg,{damage:c.damage,block:c.block,heavy:c.cost>=2&&!!c.damage,control:c.type==='control'});
  let damage=effect.damage;
  if(damage){
    if(s.boost){damage+=6;s.boost=false;}
    if(s.enemy.vulnerable){damage=Math.floor(damage*1.5);s.enemy.vulnerable--;}
    const blocked=Math.min(Math.max(0,s.enemy.shield-effect.pierce),damage);s.enemy.shield-=blocked;s.enemy.hp=Math.max(0,s.enemy.hp-damage+blocked);
  }
  s.shield+=effect.block;s.energy=Math.min(3,s.energy+effect.energy);s.enemy.vulnerable+=(c.vulnerable||0)+effect.vulnerable;s.enemy.weak=Math.max(s.enemy.weak,c.weak||0,effect.weak);
  entry(s,c.name+(damage?' · '+damage+' damage':'')+(effect.block?' · +'+effect.block+' shield':'')+(effect.notes.length?' · '+effect.notes.join(' · '):''));
  if(!s.enemy.hp){winFight(s);return s;}
  if(c.draw)draw(s,c.draw,random);return s;
}
export function endTurn(state,random=Math.random){
  if(state.phase!=='battle')return state;
  const s=clone(state),next=intent(s);let attack=next.attack||0;
  if(attack&&s.enemy.weak){attack=Math.max(0,attack-4);s.enemy.weak--;}
  const blocked=Math.min(s.shield,attack);s.hp=Math.max(0,s.hp-attack+blocked);s.enemy.shield=next.block||0;
  entry(s,FOES[s.encounter].name+' · '+(attack-blocked)+' HP damage'+(next.block?' · '+next.block+' shield':''));
  s.turns++;if(!s.hp){s.phase='defeat';s.question=null;return s;}
  s.discard.push(...s.hand);s.hand=[];s.round++;s.energy=3;s.shield=0;resetRound(s.rpg);s.boost=false;s.charge=false;s.questionUsed=false;s.question=null;s.feedback=null;draw(s,5,random);return s;
}
export function continueExpedition(state,card=null,random=Math.random){
  if(state.phase!=='draft'||(card!==null&&!DRAFT.includes(card)))return state;
  const s=clone(state);if(card)s.deck.push(card);s.encounter++;s.hp=Math.min(s.maxHp,s.hp+12);return begin(s,random);
}
export function abandon(state){if(!['battle','draft'].includes(state.phase))return state;const s=clone(state);s.phase='ended';s.question=null;return s;}
