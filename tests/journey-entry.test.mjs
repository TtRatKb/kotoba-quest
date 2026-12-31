import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../journey/entry.js',import.meta.url),'utf8');
const run=(url,embedded=false)=>{
 const window={};window.top=embedded?{}:window;
 const events=[],location=new URL(url);
 location.replace=target=>events.push(['redirect',target]);
 const document={createElement:tag=>({tag}),head:{append:node=>events.push(['policy',node])}};
 runInNewContext(source,{URL,window,location,document});return events;
};
test('only explicit main launch routes redirect, blocking outgoing legacy script execution first',()=>{
 for(const [url,to] of [['https://example.test/kotoba-quest/','https://example.test/kotoba-quest/journey.html'],['https://example.test/kotoba-quest/cloud.html?source=homescreen','https://example.test/kotoba-quest/journey.html?source=homescreen']]){
  const events=run(url);assert.equal(events[0][0],'policy');assert.match(events[0][1].content,/script-src 'none'/);assert.deepEqual(events[1],['redirect',to]);assert.deepEqual(run(url,true),[]);
 }
 for(const suffix of ['index.html','cloud.html','cloud.html?source=homescreen#auth','cloud.html?code=test','index.html?from=lab','?legacy=1','#dashboard','journey.html']){
  assert.deepEqual(run('https://example.test/kotoba-quest/'+suffix),[]);
 }
});
test('both legacy documents install launch guard before legacy script references, retain direct routes and original cloud loader',()=>{
 for(const name of ['cloud.html','index.html']){
  const html=readFileSync(new URL('../'+name,import.meta.url),'utf8');
  assert.match(html,/<head>\s*<meta charset="UTF-8" \/>\s*<script src="\.\/journey\/entry\.js"><\/script>/);
  assert.match(html,/href="\.\/journey\.html"/);assert.match(html,/kotobaQuestDataV3/);
  if(name==='cloud.html')assert.match(html,/const APP_URL = "\.\/index\.html"/);
 }
 assert.doesNotMatch(source,/\b(?:localStorage|sessionStorage|indexedDB|firebase|fetch|serviceWorker)\b/);
});
