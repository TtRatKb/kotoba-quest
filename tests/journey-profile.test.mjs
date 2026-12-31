import test from 'node:test';
import assert from 'node:assert/strict';
import {createProfile,setPreferences,prepareSession,setSessionStatus,cancelSession,exportProfile,parseProfile,validateProfile,previewImport,acceptImport,MAX_FILE_BYTES} from '../journey/profile/profile.mjs';
import {MESSAGES,t} from '../journey/ui/i18n.mjs';
import {routeFor,PRIMARY} from '../journey/ui/router.mjs';
const a='b532c33b-fc29-4df8-9395-02d357aa4231',b='b532c33b-fc29-4df8-9395-02d357aa4232',s='b532c33b-fc29-4df8-9395-02d357aa4233';
const time='2026-12-31T12:00:00.000Z',later='2026-12-31T12:01:00.000Z';
const fresh=()=>createProfile({id:a,now:time});
test('independent file-only identities and empty evidence, no inherited SRS',()=>{
 const p=fresh(),q=createProfile({id:b,now:time});
 assert.notEqual(p.profileId,q.profileId);assert.equal(validateProfile(p),null);
 assert.deepEqual(p.evidence,[]);assert.deepEqual(p.placements,[]);assert.deepEqual(p.reviewRecords,[]);
 assert.equal(p.preferences.selfReportedStart,null);
 const defaultA=createProfile(),defaultB=createProfile();assert.notEqual(defaultA.profileId,defaultB.profileId);
});
test('preferences, session pause, language changes and exact-id file round trip',()=>{
 const start=fresh();
 let p=prepareSession(start,'detailed',{id:s,now:later});
 assert.equal(p.activeSession.cursor,0);assert.equal(p.activeSession.contentVersion,'journey-placement-v2');
 const original=structuredClone(p.activeSession);
 p=setPreferences(p,{uiLanguage:'en',answerLanguage:'de',adventureVisible:false,selfReportedStart:'N3',dailyMinutes:10},later);
 assert.deepEqual(p.activeSession,original);assert.equal(p.evidence.length,0);
 p=setSessionStatus(p,'paused',later);
 const restored=parseProfile(exportProfile(p));
 assert.equal(restored.ok,true);assert.deepEqual(restored.profile,p);
 assert.equal(restored.profile.activeSession.sessionId,s);
 const resumed=setSessionStatus(restored.profile,'prepared',later);
 assert.equal(resumed.activeSession.sessionId,s);assert.equal(resumed.activeSession.status,'prepared');
 assert.equal(cancelSession(resumed,later).activeSession,null);assert.equal(start.activeSession,null);
 assert.throws(()=>prepareSession(p,'quick',{id:b,now:later}),/already exists/);
 assert.throws(()=>setPreferences(p,{adventureVisible:'false'},later),/Invalid/);
 assert.throws(()=>setPreferences(p,{legacyKey:'fake'},later),/Unsupported/);
});
test('malformed, oversize, legacy, malformed session and unsupported learning records rejected',()=>{
 const p=fresh();for(const bad of ['{','null','[]','{"vocabulary":[]}',JSON.stringify({...p,schemaVersion:99}),JSON.stringify({...p,profileId:'fake'}),JSON.stringify({...p,updatedAt:'2026-02-31T00:00:00.000Z'}),JSON.stringify({...p,evidence:[{eventId:'x'}]}),JSON.stringify({...p,preferences:{...p.preferences,uiLanguage:'ja'}}),JSON.stringify({...p,extra:'yes'})])assert.equal(parseProfile(bad).ok,false,bad);
 assert.equal(parseProfile('x'.repeat(MAX_FILE_BYTES+1)).error,'fileTooLarge');
 assert.equal(parseProfile('界'.repeat(Math.ceil(MAX_FILE_BYTES/3))).error,'fileTooLarge');
 const active=prepareSession(p,'quick',{id:s,now:later});
 for(const patch of [{profileId:b},{cursor:1},{sessionId:a},{status:'completed'},{contentVersion:'bogus'}]){
  assert.equal(parseProfile(JSON.stringify({...active,activeSession:{...active.activeSession,...patch}})).error,'invalidSession');
 }
});
test('import preview distinguishes identity, version/revision conflicts, requires consent, rejects stale preview',()=>{
 const p=fresh(),newer=setPreferences(p,{uiLanguage:'en'},later),divergent=setPreferences(p,{answerLanguage:'en'},later);
 for(const [current,candidate,type] of [[p,p,'identical'],[p,newer,'newerRevision'],[newer,p,'olderRevision'],[newer,divergent,'divergentRevision'],[p,createProfile({id:b,now:time}),'differentProfile']]){
  const preview=previewImport(current,exportProfile(candidate));assert.equal(preview.conflict,type);
  assert.equal(acceptImport(current,preview,false).ok,false);
  assert.deepEqual(acceptImport(current,preview,true).profile,candidate);
 }
 const preview=previewImport(p,exportProfile(newer));
 assert.equal(acceptImport(divergent,preview,true).error,'importChanged');
 preview.candidate.preferences.dailyMinutes=45;assert.equal(acceptImport(p,preview,true).error,'importChanged');
 const reordered=Object.fromEntries(Object.entries(p).reverse());assert.equal(previewImport(p,JSON.stringify(reordered)).conflict,'identical');
});
test('locale key parity, variable/fallback and hash route guards',()=>{
 assert.deepEqual(Object.keys(MESSAGES.de).sort(),Object.keys(MESSAGES.en).sort());
 for(const key of Object.keys(MESSAGES.de))for(const lang of ['de','en'])assert.ok(t(lang,key).trim());
 assert.equal(t('en','minutes',{n:20}),'20 min');assert.equal(t('xx','language'),MESSAGES.de.language);
 assert.equal(t('de','missing.key'),'missing.key');
 for(const route of PRIMARY)assert.equal(routeFor('#'+route),route);
 assert.equal(routeFor('#placement'),'placement');assert.equal(routeFor('#session'),'session');
 assert.equal(routeFor('#adventure',false),'home');assert.equal(routeFor('#unknown'),'home');
});
