/* Observational K0 fixtures: these assertions reproduce existing risks, not
 * acceptance criteria for an eventual repair. No real data, DB or network. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {collectDurableSnapshot,collectKotobaLocalStorage,createBackupBundle,verifyBackupBundle} from '../kotoba-backup-export.mjs';

const cloud = fs.readFileSync(new URL('../cloud.html',import.meta.url),'utf8');
function slice(a,b) {
  const start=cloud.indexOf(a,cloud.indexOf('function kanjiPilotBootstrap()')),end=cloud.indexOf(b,start);
  assert(start>=0&&end>start);
  return cloud.slice(start,end);
}

test('K0 OBSERVATION: equal-score Kanji states can contain disjoint records',()=>{
  const sandbox=vm.createContext({});
  vm.runInContext(slice('function kanjiProgressScore(value)','function parseKanjiFromRaw(raw)'),sandbox);
  const a={placementIndex:1,placementResults:{a:{passed:true}},kanji:{a:{stage:5,dueAt:123}}};
  const b={placementIndex:1,placementResults:{b:{passed:true}},kanji:{b:{stage:5,dueAt:456}}};
  assert.equal(sandbox.betterKanjiState(a,b),a);
  assert.equal(sandbox.betterKanjiState(a,b).kanji.b,undefined);
});

test('K0 OBSERVATION: v2 Kanji normalization drops placement-only records and due dates',()=>{
  const state={kanjiPilot:{version:2,placementComplete:true,placementIndex:1,placementResults:{a:{passed:true}},kanji:{a:{stage:5,dueAt:123,placement:{passed:true}}},components:{}}};
  const sandbox=vm.createContext({sourceData:()=>state,quickBackupRecoveryChecked:true,KANJI:[{id:'a'}],VERSION:4});
  vm.runInContext(slice('function defaultState()','function persist(reason="kanji")'),sandbox);
  sandbox.ensureState();
  assert.equal(state.kanjiPilot.kanji.a.stage,0);
  assert.equal(state.kanjiPilot.kanji.a.dueAt,null);
  assert.deepEqual(Object.keys(state.kanjiPilot.placementResults),[]);
});

test('K0 OBSERVATION: hash-valid export is not a full forensic backup',async()=>{
  const raw=JSON.stringify({vocabulary:[{id:'v1',stage:7,availableAt:1900000000000}],kanjiPilot:{version:4,kanji:{a:{stage:6,dueAt:1900000000001}}}});
  const virtual=JSON.stringify({vocabulary:[]});
  const physical=new Map([['kotobaQuestDataV3',raw],['unprefixedFixture','unknown historical key']]);
  const storage={length:physical.size,key:i=>[...physical.keys()][i],getItem:k=>k==='kotobaQuestDataV3'?virtual:physical.get(k)};
  const durable=collectDurableSnapshot({readPrimarySync:()=>virtual,readMainCheckpointSync:()=>raw,readVaultSync:()=>({}),primaryMeta:{source:'fixture'}});
  const local=collectKotobaLocalStorage(storage);
  assert.equal(local[0].value,virtual);
  assert.notEqual(local[0].value,physical.get('kotobaQuestDataV3'));
  assert.equal(local.some(r=>r.key==='unprefixedFixture'),false);
  assert.equal('primaryMeta' in durable,false);
  const bundle=await createBackupBundle({durable,localStorageEntries:local,cloud:null});
  assert.equal((await verifyBackupBundle(bundle)).valid,true);
});

test('K0 OBSERVATION: virtualized startup selects stale physical legacy and reseeds checkpoint (mock IndexedDB)',async()=>{
  // The actual module is loaded against a minimal fake transaction API; this
  // tests policy/selection, not real browser durability or transaction timing.
  const key='kotobaQuestDataV3';
  const original=JSON.stringify({vocabulary:[{id:'v1',stage:7,availableAt:1900000000000}],kanjiPilot:{kanji:{a:{stage:6,dueAt:123}}}});
  const stale=JSON.stringify({vocabulary:[{id:'v1',stage:1,availableAt:1800000000000}],kanjiPilot:{kanji:{b:{stage:1,dueAt:456}}}});
  class Storage {
    constructor(){this.values=new Map();}
    getItem(k){return this.values.get(k)??null;}
    setItem(k,v){this.values.set(k,String(v));}
    removeItem(k){this.values.delete(k);}
  }
  const store=new Map(['primaryLearningState','mainCheckpoint'].map(key=>[key,{key,raw:original,updatedAtMs:200}]));
  const db={transaction(){
    const tx={objectStore(){return {
      get(k){const req={result:store.get(k)};queueMicrotask(()=>tx.oncomplete());return req;},
      put(r){store.set(r.key,structuredClone(r));const req={result:r.key};queueMicrotask(()=>tx.oncomplete());return req;}
    };}};return tx;
  }};
  const localStorage=new Storage();localStorage.setItem(key,stale);
  const sandbox=vm.createContext({Storage,localStorage,indexedDB:{open(){const req={result:db};queueMicrotask(()=>req.onsuccess());return req;}},window:{addEventListener(){}},navigator:{storage:{}},console,structuredClone,Blob,queueMicrotask});
  const module=fs.readFileSync(new URL('../storage/kotoba-durable-storage.js',import.meta.url),'utf8').replace('export async function createKotobaDurableStorage','async function createKotobaDurableStorage');
  vm.runInContext(module,sandbox);
  const api=await sandbox.createKotobaDurableStorage();
  assert.equal(store.get('primaryLearningState').raw,stale);
  assert.equal(store.get('mainCheckpoint').raw,stale);
  assert.equal(api.physicalLocalStorageValue(key),null);
  assert.equal(await api.verifyPrimary(),true);
});
