/* Local isolated UI smoke for Hero Life. No original save, account or external requests. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),http=require('node:http'),path=require('node:path'),fs=require('node:fs/promises');
const root=path.resolve(__dirname,'../..');
(async()=>{
 const server=http.createServer(async(req,res)=>{
  const file=path.resolve(root,new URL(req.url,'http://localhost').pathname.slice(1));
  if(!file.startsWith(root+'/')||!/\.(html|mjs|js|css)$/.test(file)){res.writeHead(404);res.end();return;}
  try{res.setHeader('Content-Type',file.endsWith('.html')?'text/html':file.endsWith('.css')?'text/css':'text/javascript');res.end(await fs.readFile(file));}catch{res.writeHead(404);res.end();}
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 let browser;
 try{
  browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{}),args:['--no-sandbox']});
  for(const viewport of [{width:360,height:800},{width:1280,height:850}]){
   const context=await browser.newContext({viewport});const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(String(e)));await context.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
   await context.addInitScript(()=>{window.writes=[];for(const k of ['setItem','removeItem','clear'])Storage.prototype[k]=()=>{window.writes.push(k);throw Error('Storage write');};indexedDB.open=()=>{window.writes.push('idb');throw Error('IDB open');};});
   const noOverflow=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Horizontal overflow '+viewport.width);
   await page.goto(origin+'/hero-life.html');await page.getByRole('heading',{name:'Hero Life'}).waitFor();await noOverflow();
   await page.locator('[data-scene=k5-agency-roster]').click();await page.getByRole('heading',{name:'Your reply'}).waitFor();assert(await page.locator('ruby').count()>0);assert.equal(await page.locator('.hl-de').count(),0);
   await page.getByLabel('Furigana').uncheck();assert.equal(await page.locator('ruby').count(),0);await page.getByLabel('Deutsch').check();assert(await page.locator('.hl-de').count()>0);
   await page.locator('#hl-draft').fill('私の答え');await page.getByRole('button',{name:'Compare with model'}).click();await noOverflow();
   await page.locator('[data-reply=later]').focus();await page.keyboard.press('Enter');await page.getByRole('button',{name:'Pause for later'}).click();
   await page.locator('[data-scene=k5-agency-roster]').click();assert.equal(await page.locator('#hl-draft').inputValue(),'私の答え');await page.getByRole('button',{name:'Finish conversation'}).click();
   await page.getByRole('button',{name:'View memories'}).click();await page.getByText('You asked to move the meeting; they adjusted without making it a debt.').waitFor();
   await page.getByRole('button',{name:'Archive',exact:true}).click();await page.locator('[data-scene=k5-agency-notes]').click();await page.getByText(/Kein Stress. Ich habe das/).waitFor();await noOverflow();await page.locator('.hl-back').click();
   await page.locator('[data-scene=k5-mina-colours]').click();await page.locator('[data-reply=join]').click();await page.getByText(/Im Laden legten die beiden/).waitFor();await noOverflow();
   assert.deepEqual(await page.evaluate(()=>window.writes),[]);assert.deepEqual(errors,[]);await context.close();
  }
  console.log('Hero Life browser smoke passed at 360px and 1280px');
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
})().catch(err=>{console.error(err);process.exitCode=1;});
