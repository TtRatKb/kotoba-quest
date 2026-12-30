/* K0 forensic reproduction only. No production origin, account, network or real data.
 * Assertions describe current risky behavior, NOT desired future behavior.
 * Replace them with losslessness invariants when an approved repair is made. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '../..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');

(async () => {
  const browser = await chromium.launch({ headless:true, executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium', args:['--no-sandbox'] });
  const context = await browser.newContext({ serviceWorkers:'block' });
  try {
    await context.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.origin !== 'https://k0-audit.invalid') return route.abort();
      const names = {'/storage.js':'storage/kotoba-durable-storage.js','/backup.mjs':'kotoba-backup-export.mjs'};
      if (url.pathname === '/') return route.fulfill({ contentType:'text/html', body:'<!doctype html><title>K0 synthetic fixture</title>' });
      if (names[url.pathname]) return route.fulfill({ contentType:'text/javascript', body:read(names[url.pathname]) });
      return route.abort();
    });
    const page = await context.newPage();
    await page.goto('https://k0-audit.invalid/');
    const result = await page.evaluate(async () => {
      const key = 'kotobaQuestDataV3';
      const original = JSON.stringify({vocabulary:[{id:'v1',stage:7,availableAt:1900000000000}],kanjiPilot:{version:4,kanji:{a:{stage:6,dueAt:1900000000001}}}});
      const stale = JSON.stringify({vocabulary:[{id:'v1',stage:1,availableAt:1800000000000}],kanjiPilot:{version:4,kanji:{b:{stage:1,dueAt:1800000000001}}}});
      const db = await new Promise((resolve,reject) => {
        const req = indexedDB.open('kotobaQuestDurableStorageV1',2);
        req.onupgradeneeded = () => req.result.createObjectStore('snapshots',{keyPath:'key'});
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      const get = name => new Promise((resolve,reject) => {
        const req = db.transaction('snapshots','readonly').objectStore('snapshots').get(name);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      await new Promise((resolve,reject) => {
        const txn = db.transaction('snapshots','readwrite');
        for (const name of ['primaryLearningState','mainCheckpoint']) txn.objectStore('snapshots').put({key:name,raw:original,updatedAtMs:200});
        txn.oncomplete = resolve; txn.onerror = () => reject(txn.error);
      });
      localStorage.setItem(key,stale);
      const {createKotobaDurableStorage} = await import('/storage.js');
      const api = await createKotobaDurableStorage();
      const primary = await get('primaryLearningState'), checkpoint = await get('mainCheckpoint');
      const disappeared = api.physicalLocalStorageValue(key) === null;
      api.installLocalStorageVirtualization();
      // A deliberately different raw legacy copy simulates a leftover physical key.
      localStorage[key] = original;
      localStorage.setItem('unprefixedFixture','must be captured by full forensic backup');
      const {collectKotobaLocalStorage,collectDurableSnapshot,createBackupBundle,verifyBackupBundle} = await import('/backup.mjs');
      const local = collectKotobaLocalStorage(localStorage);
      const durable = collectDurableSnapshot(api);
      const bundle = await createBackupBundle({durable,localStorageEntries:local});
      const verified = await verifyBackupBundle(bundle);
      db.close();
      return {
        primaryOverwritten:primary.raw===stale, checkpointOverwritten:checkpoint.raw===stale,
        physicalLegacyRemoved:disappeared, virtualMasksPhysical:local.find(x=>x.key===key)?.value===stale && api.physicalLocalStorageValue(key)===original,
        unprefixedOmitted:!local.some(x=>x.key==='unprefixedFixture'), metaOmitted:!('primaryMeta' in durable), hashValid:verified.valid
      };
    });
    assert.deepEqual(result,{primaryOverwritten:true,checkpointOverwritten:true,physicalLegacyRemoved:true,virtualMasksPhysical:true,unprefixedOmitted:true,metaOmitted:true,hashValid:true});
    console.log('Observed legacy startup overwrite + incomplete yet hash-valid export:',result);

    // Evaluate only the actual pure scorer and version-normalizer, never the Cloud bootstrap.
    const cloud = read('cloud.html');
    const slice = (a,b) => {
      const start = cloud.indexOf(a,cloud.indexOf('function kanjiPilotBootstrap()')), end = cloud.indexOf(b,start);
      assert(start>=0 && end>start);
      return cloud.slice(start,end);
    };
    const scorer = slice('function kanjiProgressScore(value)', 'function parseKanjiFromRaw(raw)');
    const normalizer = slice('function defaultState()','function persist(reason="kanji")');
    const state = {kanjiPilot:{version:2,placementComplete:true,placementIndex:1,placementResults:{a:{passed:true}},kanji:{a:{stage:5,dueAt:123,placement:{passed:true}}},components:{}}};
    const sandbox = { sourceData:()=>state, quickBackupRecoveryChecked:true, KANJI:[{id:'a'}], VERSION:4 };
    vm.createContext(sandbox);
    vm.runInContext(scorer+normalizer,sandbox);
    const a = {placementIndex:1,placementResults:{a:{passed:true}},kanji:{a:{stage:5,dueAt:123}}};
    const b = {placementIndex:1,placementResults:{b:{passed:true}},kanji:{b:{stage:5,dueAt:456}}};
    assert.equal(sandbox.betterKanjiState(a,b),a);
    assert.equal(sandbox.betterKanjiState(a,b).kanji.b,undefined);
    sandbox.ensureState();
    assert.equal(state.kanjiPilot.kanji.a.stage,0);
    assert.equal(state.kanjiPilot.kanji.a.dueAt,null);
    assert.deepEqual(Object.keys(state.kanjiPilot.placementResults),[]);
    console.log('Observed Kanji whole-candidate tie drops disjoint evidence; v2 normalizer resets placement-only stage/due on fixture.');
  } finally { await context.close(); await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
