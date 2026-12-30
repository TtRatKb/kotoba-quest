/* Isolated real-browser smoke. No live app, storage or external requests. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const http=require('node:http');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');
(async()=>{
 const server=http.createServer(async(req,res)=>{
  const name=new URL(req.url,'http://localhost').pathname.slice(1),file=path.resolve(root,name);
  if(!file.startsWith(root+'/')||!/\.(html|mjs|js|css)$/.test(file)){res.writeHead(404);res.end();return;}
  try{res.setHeader('Content-Type',file.endsWith('.html')?'text/html':file.endsWith('.css')?'text/css':'text/javascript');res.end(await fs.readFile(file));}catch{res.writeHead(404);res.end();}
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 let browser;
 try{
  browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{}),args:['--no-sandbox']});
  for(const viewport of [{width:360,height:800},{width:1280,height:850}]){
   const context=await browser.newContext({viewport});const page=await context.newPage();const errors=[];
   page.on('pageerror',e=>errors.push(String(e)));
   await context.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
   await context.addInitScript(()=>{Math.random=()=>.42;window.writes=[];for(const k of ['setItem','removeItem','clear'])Storage.prototype[k]=()=>{window.writes.push(k);throw Error('Storage write');};indexedDB.open=()=>{window.writes.push('idb');throw Error('IDB open');};});
   const noOverflow=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Horizontal overflow '+viewport.width);
   await page.goto(origin+'/dungeon-modes.html');await noOverflow();assert.equal(await page.locator('.tc-mode').count(),3);
   await page.getByRole('link',{name:'Enter Tactical'}).click();await page.getByRole('heading',{name:'Your hand'}).waitFor();await noOverflow();
   const first=page.locator('[data-card]:not(:disabled)').first();await first.focus();await page.keyboard.press('Enter');assert(!(await page.locator('.tc-stats').innerText()).includes('3/3'));
   await page.getByRole('button',{name:'End turn'}).click();assert.match(await page.locator('.tc-enemy').innerText(),/Round 2/);
   await page.getByRole('button',{name:'Try a prompt'}).click();await page.locator('#tc-input').fill('しょうがない');await page.locator('#tc-input').press('Enter');await page.getByText('Boost ready!',{exact:true}).waitFor();await noOverflow();
   await page.getByRole('button',{name:'End expedition'}).click();await page.getByRole('heading',{name:'Expedition ended'}).waitFor();assert.deepEqual(await page.evaluate(()=>window.writes),[]);
   await page.getByRole('link',{name:'Choose mode'}).click();await page.getByRole('link',{name:'Try Language Combat'}).click();await page.getByRole('heading',{name:'Language Combat',exact:true}).waitFor();
   await page.getByRole('button',{name:'Try a prompt'}).click();await page.locator('#tc-input').fill('incorrect');await page.locator('#tc-input').press('Enter');await page.getByText(/Target not matched/).waitFor();assert.match(await page.locator('.tc-stats').innerText(),/3\/3/);
   await page.getByRole('button',{name:'End turn'}).click();await page.getByRole('button',{name:'Try a prompt'}).click();await page.getByRole('button',{name:'Show model / skip'}).click();await page.getByText('Model answer',{exact:true}).waitFor();await noOverflow();
   assert.deepEqual(await page.evaluate(()=>window.writes),[]);assert.deepEqual(errors,[]);await context.close();
  }
  console.log('Dungeon tactical browser smoke passed at 360px and 1280px');
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
})().catch(err=>{console.error(err);process.exitCode=1;});
