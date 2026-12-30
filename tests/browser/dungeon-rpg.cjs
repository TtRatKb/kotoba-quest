/* Local isolated UI smoke for the build camp. Use Playwright with installed Chromium. */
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
   await context.addInitScript(()=>{Math.random=()=>.42;window.writes=[];for(const k of ['setItem','removeItem','clear'])Storage.prototype[k]=()=>{window.writes.push(k);throw Error('Storage write');};indexedDB.open=()=>{window.writes.push('idb');throw Error('IDB open');};});
   const noOverflow=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Horizontal overflow '+viewport.width);
   await page.goto(origin+'/dungeon-modes.html');await page.getByRole('link',{name:/Open Build Camp/}).click();await page.getByRole('heading',{name:'Build Camp'}).waitFor();await noOverflow();
   await page.locator('[data-build=precision]').click();await page.locator('[data-skill=force]').click();await page.locator('[data-skill=execution]').click();assert.equal(await page.locator('[data-skill=execution]').isDisabled(),true);
   await page.getByRole('button',{name:'Start Classic trial'}).click();await page.locator('#classic-input').fill('しょうがない');await page.locator('#classic-input').press('Enter');await page.getByText(/Direct hit ·/).first().waitFor();await noOverflow();
   await page.getByRole('button',{name:'End expedition'}).click();await page.getByRole('button',{name:'Return to build camp'}).click();assert.equal(await page.locator('[data-build=precision]').getAttribute('aria-pressed'),'true');
   await page.getByRole('button',{name:'Start Tactical'}).click();await page.getByText('Your hand',{exact:true}).waitFor();assert.match(await page.locator('.rpg-active').innerText(),/Force/);await noOverflow();await page.locator('[data-card]:not(:disabled)').first().click();await page.getByRole('button',{name:'End expedition'}).click();await page.getByRole('button',{name:'Return to build camp'}).click();
   await page.getByRole('button',{name:'Start Language'}).click();await page.getByRole('heading',{name:'Charge a special attack'}).waitFor();await noOverflow();assert.deepEqual(await page.evaluate(()=>window.writes),[]);assert.deepEqual(errors,[]);await context.close();
  }
  console.log('Build Camp browser smoke passed at 360px and 1280px');
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
})().catch(err=>{console.error(err);process.exitCode=1;});
