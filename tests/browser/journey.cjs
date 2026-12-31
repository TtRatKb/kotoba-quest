/* R1–R3 isolated browser smoke. Never open production or execute legacy pages. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),http=require('node:http'),path=require('node:path'),fs=require('node:fs/promises');
const root=path.resolve(__dirname,'../..');
const output=process.env.JOURNEY_QA_OUTPUT||'/tmp/journey-acceptance';
const legacy=JSON.stringify({cards:[{id:'kc2k-0001',stage:4,due:123,acceptedMeanings:['test']}],kanjiPilot:{progress:{'kqk-001':{stage:2,due:321}}},grammar:{stage:3},story:{scene:'synthetic'}});
(async()=>{
 const server=http.createServer(async(req,res)=>{
  const raw=new URL(req.url,'http://localhost').pathname;
  const pathname=raw.replace(/^\/kotoba-quest(?=\/)/,'');
  const allowed=pathname==='/'||['/index.html','/cloud.html','/journey.html','/kotoba.webmanifest'].includes(pathname)||/^\/journey\/[^?]+\.(?:js|mjs|css)$/.test(pathname)||/^\/assets\/kotoba\/icon-\d+-v1\.png$/.test(pathname);
  if(!allowed){res.writeHead(404);res.end();return;}
  const file=path.resolve(root,pathname==='/'?'index.html':pathname.slice(1));if(!file.startsWith(root+'/')){res.writeHead(404);res.end();return;}
  try{res.setHeader('Content-Type',file.endsWith('.html')?'text/html':file.endsWith('.css')?'text/css':file.endsWith('.png')?'image/png':file.endsWith('.webmanifest')?'application/manifest+json':'text/javascript');res.end(await fs.readFile(file));}catch{res.writeHead(404);res.end();}
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 let browser;
 const {LEARNING_BY_ID}=await import('../../journey/core/learning.mjs');
 await fs.mkdir(output,{recursive:true});
 try{
  browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{}),args:['--no-sandbox']});
  for(const viewport of [{width:360,height:800},{width:1280,height:850}]){
   const context=await browser.newContext({viewport,acceptDownloads:true});const page=await context.newPage(),errors=[],requests=[],denied=[];
   page.on('pageerror',e=>errors.push(String(e)));
   let launchPhase=true;
   // Authorize only local documents and Journey assets. Any speculative legacy
   // assets during the redirect are blocked; actual legacy app is never run.
   await context.route('**/*',r=>{
    const url=r.request().url();requests.push(url);
    if(url.startsWith('blob:'))return r.continue();
    if(!url.startsWith(origin+'/')){denied.push(url);return r.abort();}
    const parsed=new URL(url),p=parsed.pathname.replace(/^\/kotoba-quest(?=\/)/,'');
    if(p==='/journey.html'||p.startsWith('/journey/')||p==='/kotoba.webmanifest'||p.startsWith('/assets/kotoba/'))return r.continue();
    if(launchPhase&&(p==='/'||p==='/cloud.html'&&parsed.search==='?source=homescreen'))return r.continue();
    if(!launchPhase)denied.push(url);
    return r.abort();
   });
   // Seed test storage exclusively through test harness, then block all app reads/writes of storage/IDB/caches.
   const storageEvents=[];await context.exposeBinding('reportStorageAttempt',(_,k)=>storageEvents.push(k));
   await context.addInitScript(seed=>{
    const native={get:Storage.prototype.getItem,set:Storage.prototype.setItem};
    if(native.get.call(localStorage,'kotobaQuestDataV3')===null)native.set.call(localStorage,'kotobaQuestDataV3',seed);
    window.testLegacy=()=>native.get.call(localStorage,'kotobaQuestDataV3');
    window.storageAttempts=[];
    for(const k of ['getItem','setItem','removeItem','clear','key'])Storage.prototype[k]=()=>{window.storageAttempts.push(k);window.reportStorageAttempt(k);throw Error('Storage disabled');};
    for(const k of ['open','deleteDatabase'])indexedDB[k]=()=>{window.storageAttempts.push('idb-'+k);window.reportStorageAttempt('idb-'+k);throw Error('IDB disabled');};
    if(window.caches)for(const k of ['open','delete','keys','match','has'])caches[k]=()=>{window.storageAttempts.push('cache-'+k);window.reportStorageAttempt('cache-'+k);throw Error('Cache disabled');};
    if(navigator.serviceWorker)navigator.serviceWorker.register=()=>{window.storageAttempts.push('worker');window.reportStorageAttempt('worker');throw Error('SW disabled');};
   },legacy);
   // No reliance on actual OS-installed Japanese voices. Exercise the missing-voice path deterministically.
   await context.addInitScript(()=>{Object.defineProperty(window.speechSynthesis,'getVoices',{value:()=>[]});});
   const snapshot=async name=>page.screenshot({path:path.join(output,viewport.width+'-'+name+'.png'),fullPage:true});
   const downloadProfile=async()=>{const dl=page.waitForEvent('download');await page.locator('#save-profile').click();return JSON.parse(await fs.readFile(await (await dl).path(),'utf8'));};
   const noOverflow=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Horizontal overflow '+viewport.width+' '+page.url());
   const heading=async name=>{await page.getByRole('heading',{level:1,name,exact:true}).waitFor();await noOverflow();};
   const settings=async()=>{await page.locator(viewport.width<=660?'.mobile-settings':'.sidebar-bottom a[href="#settings"]').click();};
   await page.clock.install({time:new Date('2026-01-01T10:00:00Z')});
   await page.goto(origin+'/kotoba-quest/',{waitUntil:'commit'});await heading('Dein neuer Lernweg');
   assert.equal(new URL(page.url()).pathname,'/kotoba-quest/journey.html');
   await page.goto(origin+'/kotoba-quest/cloud.html?source=homescreen',{waitUntil:'commit'});await heading('Dein neuer Lernweg');
   assert.equal(new URL(page.url()).pathname,'/kotoba-quest/journey.html');
   assert.equal(new URL(page.url()).search,'?source=homescreen');
   assert.deepEqual(storageEvents,[]);assert.equal(await page.evaluate(()=>window.testLegacy()),legacy);
   // Direct entry documents are available unchanged apart from navigation;
   // inspect HTML via HTTP, never boot legacy app with production state.
   for(const name of ['index.html','cloud.html']){
    const response=await context.request.get(origin+'/kotoba-quest/'+name);assert.equal(response.status(),200);
    const html=await response.text();assert.match(html,/href="\.\/journey\.html"/);assert.match(html,/kotobaQuestDataV3/);
   }
   launchPhase=false;await page.goto(origin+'/kotoba-quest/journey.html');await heading('Dein neuer Lernweg');
   assert.equal(await page.locator('.skill-state').count(),8);
   assert.equal(await page.locator('a[href="./cloud.html"]').count(),2);await snapshot('home');
   await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.activeElement.id),'skip-link');await page.keyboard.press('Enter');assert.equal(await page.evaluate(()=>document.activeElement.id),'main-content');
   // Six primary routes and back.
   for(const [route,title] of [['learn','Dein Lernpfad'],['practice','Üben'],['immersion','Immersion'],['adventure','Adventure'],['progress','Kompetenzprofil']]){
    await page.locator('.nav a[href="#'+route+'"]').click();await heading(title);
   }
   await page.goBack();await heading('Adventure');
   await page.locator('.nav a[href="#home"]').click();await heading('Dein neuer Lernweg');
   await page.getByRole('link',{name:'Einstufung starten'}).click();await heading('Deinen Ausgangspunkt finden');
   await page.locator('[data-variant="detailed"]').click();await heading('Placement-Session');
   const sessionId=await page.locator('.session-host .mono').innerText();
   await page.locator('input[name=answer]').first().check();await page.locator('#submit-answer').click();await page.getByText('1 Aufgaben bearbeitet',{exact:true}).waitFor();
   await page.locator('#dont-know').click();await page.getByText('2 Aufgaben bearbeitet',{exact:true}).waitFor();
   await page.getByRole('button',{name:'Pausieren'}).click();await page.getByText('Pausiert',{exact:true}).waitFor();
   await settings();await heading('Einstellungen');
   await page.locator('#ui-language').selectOption('en');await heading('Settings');
   await page.locator('#answer-language').selectOption('en');await page.locator('#daily-minutes').selectOption('10');
   await page.locator('#adventure-visible').uncheck();assert.equal(await page.locator('.nav a[href="#adventure"]').count(),0);
   await page.evaluate(()=>location.hash='adventure');await heading('Your new learning journey');
   await page.getByRole('link',{name:'Resume placement'}).click();await heading('Placement session');
   assert.equal(await page.locator('.session-host .mono').innerText(),sessionId);
   await page.getByRole('button',{name:'Resume',exact:true}).click();await page.getByText('In progress',{exact:true}).waitFor();
   await page.getByRole('button',{name:'Finish with partial result'}).click();await page.getByRole('button',{name:'Cancel',exact:true}).click();
   assert.equal(await page.locator('.session-host .mono').innerText(),sessionId);
   const dl=page.waitForEvent('download');await page.locator('#save-profile').click();const d=await dl;const json=await fs.readFile(await d.path(),'utf8');const saved=JSON.parse(json);
   assert.equal(saved.activeSession.sessionId,sessionId);assert.equal(saved.preferences.uiLanguage,'en');assert.equal(saved.preferences.answerLanguage,'en');assert.equal(saved.preferences.adventureVisible,false);assert.equal(saved.preferences.dailyMinutes,10);assert.deepEqual(saved.evidence,[]);assert.deepEqual(saved.reviewRecords,[]);
   await page.locator('#confirm-download').click();await page.getByText('File backup confirmed.',{exact:false}).waitFor();assert.equal(await page.locator('.dirty').count(),0);
   // File is the only persistence; reload creates a distinct new profile until explicit import.
   assert.deepEqual(await page.evaluate(()=>window.storageAttempts),[]);assert.equal(await page.evaluate(()=>window.testLegacy()),legacy);
   await page.reload();await heading('Placement-Session');await page.getByText('Keine laufende Einstufung.').waitFor();
   await settings();await heading('Einstellungen');
   const upload=async content=>page.locator('#profile-file').setInputFiles({name:'profile.json',mimeType:'application/json',buffer:Buffer.from(content)});
   await upload('{"vocabulary":[]}');await page.getByRole('alert').waitFor();assert.equal(await page.locator('#accept-import').count(),0);
   await upload(json);await page.locator('#import-preview').waitFor();assert.equal(await page.locator('#accept-import').isDisabled(),true);
   await page.getByRole('button',{name:'Abbrechen',exact:true}).click();assert.equal(await page.locator('#import-preview').count(),0);
   await upload(json);await page.locator('#import-consent').check();await page.locator('#accept-import').click();await heading('Settings');
   assert((await page.locator('main').innerText()).includes(saved.profileId));assert.equal(await page.locator('#ui-language').inputValue(),'en');assert.equal(await page.locator('#adventure-visible').isChecked(),false);
   await page.locator('.nav a[href="#home"]').click();await heading('Your new learning journey');await page.getByRole('link',{name:'Resume placement'}).click();await heading('Placement session');
   assert.equal(await page.locator('.session-host .mono').innerText(),sessionId);
   await page.getByRole('button',{name:'Finish with partial result'}).click();await page.locator('#confirm-end').click();await heading('Competency profile');
   await page.getByText('Your placement result',{exact:true}).waitFor();await page.getByText('Tasks and models from the latest test',{exact:true}).waitFor();
   // Quick as well as detailed starts from the same hub.
   await page.locator('a[href="#placement"]').first().click();await heading('Find your starting point');
   await page.locator('[data-variant="quick"]').click();await heading('Placement session');
   await page.locator('#dont-know').click();await page.getByRole('button',{name:'Finish with partial result'}).click();await page.locator('#confirm-end').click();await heading('Competency profile');
   // End-to-end R3 integrated unit. Export only synthetic session data to obtain
   // exact task IDs from the versioned plan; answer via the real DOM controls.
   await page.locator('.nav a[href="#learn"]').click();await heading('Your learning path');
   await snapshot('learn');await page.locator('#start-unit').click();await heading('Learning session');
   const unitPlan=(await downloadProfile()).activeSession.planIds;
   await page.locator('#begin-learning').click();
   let typed=false,ordered=false,open=false,listening=false,checkpoint=false;
   const answerTask=async item=>{
    await page.locator('#item-prompt').waitFor();
    if(item.audioText){listening=true;await page.locator('#play-audio').click();assert.match(await page.locator('#audio-status').innerText(),/unavailable|not available|no local/i);await page.locator('#show-transcript').click();}
    if(item.type==='choice'){
     await page.locator('#choice-'+item.correct).check();await page.locator('#submit-answer').click();
    }else if(item.type==='typed'){
     typed=true;const field=page.locator('#typed-answer');await field.focus();
     // Synthetic IME event sequence inside Chromium; actual OS IME remains manual QA.
     await field.dispatchEvent('compositionstart');await field.fill((item.answerLocale==='target'?item.accepted.en:item.accepted)[0]);
     assert(await page.locator('#submit-answer').isDisabled());await field.dispatchEvent('compositionend');
     await page.locator('#submit-answer').click();
    }else if(item.type==='order'){
     ordered=true;for(const token of item.tokens)await page.locator('.order-builder').getByRole('button',{name:token,exact:true}).and(page.locator('button:enabled')).first().click();
     await page.locator('#submit-answer').click();
    }else if(item.type==='open'){
     open=true;await page.locator('#private-draft').fill('テスト');await page.locator('#criterion-0').check();await page.locator('#submit-self').click();
    }else assert.fail('Unexpected exercise format '+item.type);
   };
   for(const id of unitPlan){
    const item=LEARNING_BY_ID[id];assert(item);
    if(item.id==='books-v2:experience-conjugation'){
     await page.locator('#typed-answer').fill('別の答え');await page.locator('#submit-answer').click();
     await page.locator('details').filter({has:page.locator('#personal-variant')}).locator('summary').click();
     await page.locator('#personal-variant').fill('別の答え');await page.locator('#confirm-variant').click();
     await page.getByText('Personal variant saved.',{exact:true}).waitFor();
    }else await answerTask(item);
    if(item.phase==='checkpoint'){checkpoint=true;assert.equal(await page.locator('#learning-next').count(),0);}
    else{await page.locator('#learning-next').waitFor();if(item.type==='open'&&item.skill==='speaking'){await page.locator('#shadow-model').click();assert.match(await page.locator('#shadow-status').innerText(),/No local Japanese voice available/);}await page.locator('#learning-next').click();}
   }
   assert(typed&&ordered&&open&&listening&&checkpoint);
   await heading('Competency profile');await page.getByText('Unit completed',{exact:false}).first().waitFor();
   const completed=await downloadProfile();assert.equal(completed.activeSession,null);assert(completed.reviewRecords.length>0);assert.equal(completed.answerVariants.length,1);assert(completed.evidence.some(e=>e.mode==='checkpoint'&&e.independent));
   await snapshot('progress');await page.locator('.nav a[href="#practice"]').click();await heading('Practice');
   await page.clock.fastForward(5*60*60*1000);await page.locator('.nav a[href="#home"]').click();await heading('Your new learning journey');
   await page.getByRole('link',{name:'All due reviews'}).click();await heading('Practice');
   await page.locator('#start-review').click();await heading('Learning session');
   const reviewPlan=(await downloadProfile()).activeSession.planIds;
   for(const id of reviewPlan){await answerTask(LEARNING_BY_ID[id]);await page.locator('#learning-next').click();}
   await heading('Competency profile');
   const reviewed=await downloadProfile();assert(reviewed.reviewRecords.some(r=>r.attempts>0));assert(reviewed.evidence.some(e=>e.mode==='review'&&e.outcome==='matched'));
   await page.locator('.nav a[href="#learn"]').click();await heading('Your learning path');
   await page.locator('[data-assessment="grammar"]').click();await heading('Learning session');
   const skillPlan=(await downloadProfile()).activeSession.planIds;
   for(const id of skillPlan){assert.equal(LEARNING_BY_ID[id].skill,'grammar');await answerTask(LEARNING_BY_ID[id]);}
   await heading('Competency profile');
   await page.clock.fastForward(8*24*60*60*1000);
   await page.locator('.nav a[href="#home"]').click();await heading('Your new learning journey');
   await page.getByText('Welcome back!',{exact:false}).waitFor();await page.locator('#home-minutes').selectOption('20');
   await page.locator('#daily-minimum').click();await page.locator('#start-daily').click();await heading('Learning session');
   const daily=(await downloadProfile()).activeSession;assert.equal(daily.kind,'daily');assert.match(daily.variant,/^daily-minimum-5-text$/);assert.equal(daily.target,null);
   assert(daily.planIds.every(id=>!LEARNING_BY_ID[id].audioText));
   await answerTask(LEARNING_BY_ID[daily.planIds[0]]);await page.locator('#learning-next').click();
   if(daily.planIds.length>1){
    await page.locator('#toggle-session').click();await page.locator('.nav a[href="#home"]').click();await heading('Your new learning journey');
    await page.locator('#daily-resume').click();await heading('Learning session');assert.equal((await downloadProfile()).activeSession.sessionId,daily.sessionId);
    await page.locator('#toggle-session').click();
    for(const id of daily.planIds.slice(1)){await answerTask(LEARNING_BY_ID[id]);await page.locator('#learning-next').click();}
   }
   await heading('Your new learning journey');const dayDone=await downloadProfile();assert.equal(dayDone.activeSession,null);assert.equal(dayDone.learningSessions.at(-1).kind,'daily');
   assert(dayDone.evidence.some(e=>e.sessionId===daily.sessionId));await snapshot('daily-home');
   // New N2 unit is accessible from the same Learn catalogue and completes with shared evidence.
   await page.locator('.nav a[href="#learn"]').click();await heading('Your learning path');
   await page.locator('[data-unit="journey-unit-education-v1"]').click();await heading('Learning session');
   const n2=(await downloadProfile()).activeSession;assert.equal(n2.target,'journey-unit-education-v1');assert(n2.planIds.every(id=>LEARNING_BY_ID[id].band==='N2'));
   await page.locator('#begin-learning').click();
   for(const id of n2.planIds){
    const item=LEARNING_BY_ID[id];await answerTask(item);
    if(item.phase!=='checkpoint')await page.locator('#learning-next').click();
   }
   await heading('Competency profile');
   const expanded=await downloadProfile();assert(expanded.evidence.some(e=>e.sessionId===n2.sessionId&&e.mode==='checkpoint'&&e.independent));
   // Optional Adventure is a live projection of the learning data, not a second ledger.
   await settings();await heading('Settings');await page.locator('#adventure-visible').check();
   await page.locator('.nav a[href="#home"]').click();await heading('Your new learning journey');
   await page.locator('#open-adventure').click();await heading('Adventure');
   assert.equal(await page.locator('[data-district]').count(),8);
   const district=page.locator('[data-district="journey-unit-education-v1"]');
   assert(Number(await district.locator('progress').getAttribute('value'))>0);
   await snapshot('adventure-map');
   await district.locator('[data-adventure-field]').click();await heading('Learning session');
   const mission=(await downloadProfile()).activeSession;assert.equal(mission.kind,'subject');
   assert(mission.planIds.every(id=>LEARNING_BY_ID[id].objectiveId===mission.target));
   await page.locator('#toggle-session').click();
   await settings();await heading('Settings');await page.locator('#adventure-visible').uncheck();
   const hidden=await downloadProfile();assert.equal(hidden.activeSession.sessionId,mission.sessionId);assert.deepEqual(hidden.evidence,expanded.evidence);assert.deepEqual(hidden.reviewRecords,expanded.reviewRecords);
   await page.locator('.nav a[href="#home"]').click();await heading('Your new learning journey');assert.equal(await page.locator('#open-adventure').count(),0);
   await page.locator('a[href="#session"]').first().click();await heading('Learning session');
   await page.locator('#toggle-session').click();await page.locator('#begin-learning').click();
   for(const id of mission.planIds){const item=LEARNING_BY_ID[id];await answerTask(item);if(item.phase!=='checkpoint')await page.locator('#learning-next').click();}
   await heading('Competency profile');
   const afterMission=await downloadProfile();
   await settings();await heading('Settings');await page.locator('#adventure-visible').check();
   await page.locator('.nav a[href="#adventure"]').click();await heading('Adventure');
   const restoredAdventure=await downloadProfile();
   assert.deepEqual(restoredAdventure.evidence,afterMission.evidence);assert.deepEqual(restoredAdventure.reviewRecords,afterMission.reviewRecords);
   await page.locator('.nav a[href="#home"]').click();await heading('Your new learning journey');
   assert.equal(await page.evaluate(()=>window.testLegacy()),legacy);
   assert.deepEqual(await page.evaluate(()=>window.storageAttempts),[]);assert.deepEqual(storageEvents,[]);assert.deepEqual(denied,[]);assert.deepEqual(errors,[]);
   await context.close();
  }
  console.log('Journey R1–R7 cutover and browser smoke passed at 360px and 1280px');
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
})().catch(err=>{console.error(err);process.exitCode=1;});
