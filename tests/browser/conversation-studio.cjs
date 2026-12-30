/* Isolated browser smoke; fake microphone device, no live data or external requests. */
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
  browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{}),args:['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
  for(const viewport of [{width:360,height:800},{width:1280,height:850}]){
   const context=await browser.newContext({viewport,permissions:['microphone']});const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(String(e)));await context.route('**/*',r=>r.request().url().startsWith(origin)||r.request().url().startsWith('blob:')?r.continue():r.abort());
   await context.addInitScript(()=>{window.writes=[];window.micRequests=0;for(const k of ['setItem','removeItem','clear'])Storage.prototype[k]=()=>{window.writes.push(k);throw Error('Storage write');};indexedDB.open=()=>{window.writes.push('idb');throw Error('IDB open');};const original=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);navigator.mediaDevices.getUserMedia=async constraints=>{window.micRequests++;return original(constraints);};});
   const noOverflow=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Horizontal overflow '+viewport.width);
   await page.goto(origin+'/conversation-studio.html');await page.getByRole('heading',{name:'Conversation Studio'}).waitFor();await noOverflow();assert.equal(await page.evaluate(()=>window.micRequests),0);
   await page.getByRole('button',{name:'Show Japanese'}).click();await page.getByRole('button',{name:'Show German'}).click();await page.locator('#cs-draft').fill('I understood the order.');
   await page.getByRole('button',{name:'Enable microphone'}).click();await page.getByText('Microphone ready. Record only when you choose.').waitFor();
   await page.getByRole('button',{name:'Record take'}).click();await page.waitForTimeout(1200);await page.getByRole('button',{name:'Stop recording'}).click();await page.locator('audio[controls]').waitFor();assert.equal(await page.evaluate(()=>window.micRequests),1);
   await page.getByRole('button',{name:'Shadowing',exact:true}).click();await page.getByRole('button',{name:'Next turn'}).click();assert.equal(await page.evaluate(()=>window.micRequests),1);assert.equal(await page.getByRole('button',{name:'Record take'}).isEnabled(),true);await noOverflow();
   await page.getByRole('button',{name:'ChatGPT quest exchange'}).click();await page.getByRole('button',{name:'Create quest'}).click();const prompt=await page.locator('#q-prompt').inputValue(),id=JSON.parse(prompt.split('QUEST:\n')[1].split('\n\nFEEDBACK SHAPE')[0]).id;
   const f={schema:'kotoba-conversation-feedback-v1',questId:id,feedbackId:'browser-test-1',summary:'Example feedback',observations:[{skill:'speaking',status:'uncertain',evidence:'Not observed in this test'}],corrections:[],suggestions:[]};
   await page.locator('#q-feedback').fill(JSON.stringify(f));await page.getByRole('button',{name:'Validate & preview'}).click();assert.equal(await page.getByRole('button',{name:'Accept feedback'}).isDisabled(),true);await page.locator('#q-consent').check();await page.getByRole('button',{name:'Accept feedback'}).click();await page.getByText('Example feedback',{exact:true}).waitFor();await noOverflow();
   await page.getByRole('button',{name:'Validate & preview'}).click();await page.getByText(/already been accepted/).waitFor();assert.deepEqual(await page.evaluate(()=>window.writes),[]);assert.deepEqual(errors,[]);await context.close();
  }
  console.log('Conversation Studio browser smoke passed at 360px and 1280px');
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
})().catch(err=>{console.error(err);process.exitCode=1;});
