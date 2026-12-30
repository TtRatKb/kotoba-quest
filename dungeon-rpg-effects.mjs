/* Shared, non-persistent modifiers for K4 trial actions. No canonical state. */
export const BUILDS=Object.freeze({
 momentum:{name:'Momentum',description:'Every third hit deals +5 damage.'},
 absorption:{name:'Absorption',description:'Shield cards gain +3 shield; first shield card each round refunds 1 energy. Classic hits gain 3 shield instead.'},
 overcharge:{name:'Overcharge',description:'Heavy attacks deal +6 damage (Classic: every third correct hit).'},
 control:{name:'Control',description:'Control attacks apply 1 extra Vulnerable hit and Weak; Classic: every third correct hit counts as control.'},
 precision:{name:'Precision',description:'All attacks deal +2 damage and bypass up to 3 enemy shield.'},
 hybrid:{name:'Hybrid',description:'Every second hit gains 4 shield; all hits deal +1 damage.'}
});
export const SKILLS=Object.freeze({
 force:{name:'Force',description:'+2 damage on attacks',parent:null,branch:'Offense'},
 execution:{name:'Execution',description:'+3 damage on heavy attacks',parent:'force',branch:'Offense'},
 defense:{name:'Defense',description:'+2 shield whenever gaining shield from an action',parent:null,branch:'Defense'},
 vitality:{name:'Vitality',description:'+10 maximum HP',parent:'defense',branch:'Defense'},
 finesse:{name:'Finesse',description:'Bypass up to 2 additional enemy shield',parent:null,branch:'Technique'},
 rhythm:{name:'Rhythm',description:'Every third hit deals +3 damage',parent:'finesse',branch:'Technique'}
});
export const ITEMS=Object.freeze({
 inkblade:{name:'Ink Blade',slot:'weapon',rarity:'Common',description:'+2 damage on attacks'},
 paperward:{name:'Paper Ward',slot:'charm',rarity:'Common',description:'Gain 6 shield at the start of each encounter'},
 momentumgauntlets:{name:'Momentum Gauntlets',slot:'weapon',rarity:'Rare',description:'Every third hit deals +6 damage'},
 starbreaker:{name:'Starbreaker',slot:'weapon',rarity:'Rare',description:'Heavy attacks deal +8 damage'},
 moonstone:{name:'Moonstone Ward',slot:'charm',rarity:'Rare',description:'Gain 12 opening shield and +3 shield from shield actions'},
 quartzlens:{name:'Quartz Lens',slot:'charm',rarity:'Rare',description:'Attacks bypass up to 5 enemy shield'}
});
for(const table of [BUILDS,SKILLS,ITEMS])Object.values(table).forEach(Object.freeze);
const has=(r,id)=>r.skills.includes(id);
const item=(r,id)=>Object.values(r.equipment).includes(id);
export function initModifiers(config){
 if(!config)return null;
 return {build:config.build,skills:[...config.skills],equipment:{...config.equipment},hits:0,refundUsed:false};
}
export function maxHealth(r){return 60+(r&&has(r,'vitality')?10:0);}
export function openingShield(r){return r?(item(r,'moonstone')?12:item(r,'paperward')?6:0):0;}
export function resetEncounter(r){if(r){r.hits=0;r.refundUsed=false;}}
export function resetRound(r){if(r)r.refundUsed=false;}
export function modifyAction(r,{damage=0,block=0,heavy=false,control=false,classic=false}={}){
 const out={damage,block,pierce:0,energy:0,vulnerable:0,weak:0,notes:[]};
 if(!r)return out;
 if(damage){
  r.hits++;
  // Classic direct recall uses the same effects; every third correct hit is heavy/control.
  if(classic&&r.hits%3===0){heavy=true;control=true;}
  const third=r.hits%3===0;
  const bonus=(value,label)=>{out.damage+=value;out.notes.push(label+' +'+value+' damage');};
  if(has(r,'force'))bonus(2,'Force');
  if(item(r,'inkblade'))bonus(2,'Ink Blade');
  if(r.build==='momentum'&&third)bonus(5,'Momentum');
  if(has(r,'rhythm')&&third)bonus(3,'Rhythm');
  if(item(r,'momentumgauntlets')&&third)bonus(6,'Gauntlets');
  if(heavy){
   if(r.build==='overcharge')bonus(6,'Overcharge');
   if(has(r,'execution'))bonus(3,'Execution');
   if(item(r,'starbreaker'))bonus(8,'Starbreaker');
  }
  if(r.build==='precision'){bonus(2,'Precision');out.pierce+=3;}
  if(has(r,'finesse'))out.pierce+=2;
  if(item(r,'quartzlens'))out.pierce+=5;
  if(r.build==='hybrid'){bonus(1,'Hybrid');if(r.hits%2===0)out.block+=4;}
  if(r.build==='control'&&control){out.vulnerable=1;out.weak=1;out.notes.push('Control applies Vulnerable and Weak');}
  if(r.build==='absorption'&&classic)out.block+=3;
 }
 if(out.block){
  if(has(r,'defense'))out.block+=2;
  if(item(r,'moonstone'))out.block+=3;
  // Only cards that intrinsically provide shield can refund energy; no refund loop.
  if(r.build==='absorption'&&block&&!classic){out.block+=3;if(!r.refundUsed){out.energy=1;r.refundUsed=true;out.notes.push('Absorption refunds 1 energy');}}
 }
 if(out.pierce)out.notes.push('Bypass up to '+out.pierce+' shield');
 return out;
}
