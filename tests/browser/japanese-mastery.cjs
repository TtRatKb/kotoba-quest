/* Local isolated UI smoke. No account data; no real speech required. */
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
   const context=await browser.newContext({viewport,acceptDownloads:true});const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(String(e)));await context.route('**/*',r=>r.request().url().startsWith(origin)||r.request().url().startsWith('blob:')?r.continue():r.abort());
   await context.addInitScript(()=>{window.writes=[];for(const k of ['setItem','removeItem','clear'])Storage.prototype[k]=()=>{window.writes.push(k);throw Error('Storage write');};indexedDB.open=()=>{window.writes.push('idb');throw Error('IDB open');};});
   const noOverflow=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Horizontal overflow '+viewport.width);
   await page.goto(origin+'/japanese-mastery.html');await page.getByText('Unknown is not zero.',{exact:false}).waitFor();await noOverflow();
   await page.locator('[data-start="A"]').click();await page.locator('#jm-draft').fill('vorsichtshalber');await page.locator('[data-action="preview-import"]').count();
   await page.getByRole('button',{name:'Check target'}).click();await page.locator('[data-action="next"]').click();
   await page.locator('[data-action="skip"]').click();await page.locator('[data-action="next"]').click();
   await page.locator('[data-action="reveal"]').click();await page.locator('[data-action="next"]').click();
   await page.locator('[data-action="end"]').click();await page.getByText('Report ready.',{exact:false}).waitFor();await noOverflow();
   const downloadPromise=page.waitForEvent('download');await page.getByRole('button',{name:'Save report JSON'}).click();const d=await downloadPromise;const json=await fs.readFile(await d.path(),'utf8');const r=JSON.parse(json);assert.equal(r.results[0].status,'matched');assert.equal(r.results[1].status,'unobserved');assert.equal(r.results[2].status,'assisted');
   await page.reload();await page.getByText('Unknown is not zero.',{exact:false}).waitFor();await page.getByText('Load a saved report',{exact:true}).click();
   await page.locator('#jm-import').fill(json);await page.locator('[data-action="preview-import"]').click();assert(await page.locator('[data-action="accept-import"]').isDisabled());await page.locator('#jm-import-consent').check();await page.locator('[data-action="accept-import"]').click();await page.getByText('Report added to this page only.').waitFor();
   await page.locator('[data-tab="challenges"]').click();await page.locator('[data-challenge]').first().click();await page.locator('[data-action="challenge-quest"]').click();assert((await page.locator('#jm-quest-prompt').inputValue()).includes('QUEST:'));await noOverflow();
   assert.deepEqual(await page.evaluate(()=>window.writes),[]);assert.deepEqual(errors,[]);await context.close();
  }
  console.log('Japanese Mastery browser smoke passed at 360px and 1280px');
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
})().catch(err=>{console.error(err);process.exitCode=1;});
