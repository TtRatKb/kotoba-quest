/* Read-only adventure projection of the existing Journey. No game ledger, XP, storage or bridge. */
import {UNITS,OBJECTIVE_BY_ID,learningStates,dueRecords,MAX_LEARNING_SESSIONS} from './learning.mjs';

const immersionSkills=['reading','listening','speaking','writing'];
const real=e=>e.mode!=='free'&&['matched','unmatched','selfReported'].includes(e.outcome);
const action=(kind,target,variant,filterSkill=null)=>({kind,target,variant,filterSkill});
const matchesFocus=(o,focus)=>(!focus.band||o.band===focus.band)&&(!focus.skill||o.skills.includes(focus.skill));

export function adventureSnapshot(profile,now,recommendations=[]){
 const states=learningStates(profile.evidence);
 const observed=new Set(profile.evidence.filter(real).map(e=>e.objectiveId));
 const verified=new Set(profile.evidence.filter(e=>real(e)&&e.independent&&e.outcome==='matched').map(e=>e.objectiveId));
 const due=dueRecords(profile.reviewRecords,now);
 const focus=profile.preferences.focusBand||profile.preferences.focusSkill
  ?{band:profile.preferences.focusBand,skill:profile.preferences.focusSkill}:recommendations[0]??{};
 const districts=UNITS.map(unit=>{
  const goals=unit.objectiveIds.map(id=>OBJECTIVE_BY_ID[id]);
  const explored=goals.filter(o=>observed.has(o.id)).length;
  const evidenced=goals.filter(o=>verified.has(o.id)).length;
  const mastered=goals.filter(o=>states[o.id].state==='Mastered').length;
  const field=goals.filter(o=>o.skills.some(s=>immersionSkills.includes(s))).sort((a,b)=>
   Number(matchesFocus(b,focus))-Number(matchesFocus(a,focus))||
   Number(observed.has(a.id))-Number(observed.has(b.id))||
   Number(verified.has(a.id))-Number(verified.has(b.id))||
   Number(states[a.id].state==='Mastered')-Number(states[b.id].state==='Mastered'))[0]??null;
  return {unit,explored,evidenced,mastered,total:goals.length,focused:goals.some(o=>matchesFocus(o,focus)),
   due:due.filter(r=>unit.objectiveIds.includes(r.objectiveId)).length,
   lesson:action('unit',unit.id,'full'),challenge:action('unit',unit.id,'checkpoint'),
   field:field?{objective:field,action:action('subject',field.id,'full')}:null};
 });
 // Manual or placement focus wins, then review needs, then unexplored objectives.
 // All locations remain open; recommendation is guidance, never a game gate.
 const recommended=[...districts].sort((a,b)=>Number(b.focused)-Number(a.focused)||
  Number(b.due>0)-Number(a.due>0)||Number(a.explored===a.total)-Number(b.explored===b.total)||
  a.explored/a.total-b.explored/b.total)[0];
 const totals=districts.reduce((sum,d)=>({explored:sum.explored+d.explored,evidenced:sum.evidenced+d.evidenced,mastered:sum.mastered+d.mastered,total:sum.total+d.total}),{explored:0,evidenced:0,mastered:0,total:0});
 return {districts,recommended,totals,due:due.length,review:due.length?action('review',null,'due'):null,
  blocked:profile.activeSession?'resume':profile.learningSessions.length>=MAX_LEARNING_SESSIONS?'limit':null};
}
