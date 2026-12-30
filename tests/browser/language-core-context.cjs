/* Isolated browser smoke: static public files only; no existing browser profile or account. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs/promises');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');
(async()=>{
 const server=http.createServer(async(req,res)=>{
  const file=path.resolve(root,new URL(req.url,'http://localhost').pathname.slice(1));
  if(!file.startsWith(root+'/')||!/\.(html|mjs|css)$/.test(file)){res.writeHead(404);res.end();return;}
  try{res.setHeader('Content-Type',file.endsWith('.html')?'text/html':file.endsWith('.css')?'text/css':'text/javascript');res.end(await fs.readFile(file));}catch{res.writeHead(404);res.end();}
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 let browser;
 try{
  const origin='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox']});
  for(const viewport of [{width:390,height:844},{width:1280,height:800}]){
   const context=await browser.newContext({viewport,serviceWorkers:'block'}),page=await context.newPage(),errors=[],requests=[];
   page.on('pageerror',e=>errors.push(e.message));
   await context.route('**/*',r=>{requests.push([r.request().method(),r.request().url()]);return r.request().url().startsWith(origin)?r.continue():r.abort();});
   await context.addInitScript(()=>{
    window.accesses=[];
    for(const k of ['setItem','getItem','removeItem','clear','key'])Storage.prototype[k]=()=>{window.accesses.push(k);throw Error('Storage access');};
    indexedDB.open=()=>{window.accesses.push('idb');throw Error('IDB access');};
   });
   await page.goto(origin+'/language-lab.html');
   await page.getByRole('link',{name:'Practise 16 words'}).click();
   await page.locator('#context-panel').waitFor();
   assert.equal(await page.locator('#context-progress').textContent(),'1 / 16');
   assert.equal(await page.locator('#context-example').textContent(),'');
   assert(await page.locator('#context-solution').isHidden());
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await page.locator('#context-answer').fill('練習して');
   await page.locator('#context-answer').dispatchEvent('keydown',{key:'Enter',isComposing:true});
   assert(await page.locator('#context-solution').isHidden());
   await page.getByRole('button',{name:'Reveal',exact:true}).click();
   assert.equal(await page.locator('#context-own').textContent(),'練習して');
   assert.equal(await page.locator('#context-example').textContent(),'先生にピアノを習っています。');
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await page.getByRole('button',{name:'Next',exact:true}).click();
   assert.equal(await page.locator('#context-example').textContent(),'');
   assert.equal(await page.locator('#context-answer').inputValue(),'');
   await page.getByRole('button',{name:'Skip',exact:true}).click();
   await page.getByRole('button',{name:'End session'}).click();
   assert.match(await page.locator('#context-summary').textContent(),/1 model answers viewed · 1 skipped · 14 not completed/);
   await page.getByRole('button',{name:'Start again'}).click();
   for(let i=1;i<=16;i++){
    assert.equal(await page.locator('#context-progress').textContent(),i+' / 16');
    await page.getByRole('button',{name:'Reveal',exact:true}).click();
    assert(await page.locator('#context-example').textContent());
    if(i===1)await page.getByRole('button',{name:'Mark for another context'}).click();
    await page.getByRole('button',{name:'Next',exact:true}).click();
   }
   assert.match(await page.locator('#context-summary').textContent(),/16 model answers viewed · 0 skipped · 0 not completed/);
   await page.getByRole('button',{name:'Practise marked words (1)'}).click();
   assert.equal(await page.locator('#context-progress').textContent(),'New context · 1 / 1');
   assert.equal(await page.locator('#context-example').textContent(),'');
   await page.getByRole('button',{name:'Reveal',exact:true}).click();
   assert.equal(await page.locator('#context-example').textContent(),'友達に料理を習っている。');
   assert(await page.locator('#context-mark').isHidden());
   await page.getByRole('button',{name:'Next',exact:true}).click();
   assert(await page.locator('#context-retry-start').isHidden());
   await page.reload();await page.locator('#context-panel').waitFor();
   assert.equal(await page.locator('#context-progress').textContent(),'1 / 16');
   assert.deepEqual(await page.evaluate(()=>window.accesses),[]);
   assert.deepEqual(errors,[]);
   assert(requests.every(([m,url])=>m==='GET'&&url.startsWith(origin)));
   await page.route('**/index.html',r=>r.fulfill({status:503,body:'unavailable'}));
   await page.reload();
   await page.getByText('Core catalog could not be verified.',{exact:false}).waitFor();
   assert(await page.locator('#context-panel').isHidden());
   await context.close();
  }
  console.log('Core context browser smoke passed at 390×844 and 1280×800; no storage or non-local requests.');
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
