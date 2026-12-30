import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {posix as path} from 'node:path';
const root=new URL('../',import.meta.url);
const source=name=>readFileSync(new URL(name,root),'utf8');
const pages=['language-lab.html','language-lab-conversation.html','language-lab-core-context.html'];
const local=(from,ref)=>path.normalize(path.join(path.dirname(from),ref));
test('all Lab entry points, navigation targets, styles and page-local IDs are valid',()=>{
  assert.match(source('daily.html'),/href="\.\/language-lab.html"/);
  for(const page of pages){
    const html=source(page),ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
    assert.equal(ids.length,new Set(ids).size,page+' duplicate id');
    for(const [,ref] of html.matchAll(/\b(?:href|src)="([^"]+)"/g)){
      assert(ref.startsWith('./'),page+' external reference '+ref);
      assert(existsSync(new URL(local(page,ref),root)),page+' missing '+ref);
    }
    assert.match(html,page===pages[0]?/href="\.\/daily.html"/:/href="\.\/language-lab.html"/);
  }
  const lab=source(pages[0]);
  assert(lab.indexOf('id="practice-launch"')<lab.indexOf('id="lab-alternative-modes"'));
  for(const page of pages.slice(1))assert(lab.includes('href="./'+page+'"'));
});
test('all transitive Lab script dependencies stay in the standalone read-only module boundary',()=>{
  const visited=new Set(),permitted=name=>/^(?:language-(?:lab|practice)[\w-]*\.mjs|content\/language\/[\w-]+\.mjs)$/.test(name);
  function visit(name){
    if(visited.has(name))return;
    assert(permitted(name),'unexpected import '+name);visited.add(name);
    const code=source(name);
    assert.doesNotMatch(code,/\b(?:localStorage|sessionStorage|indexedDB|firebase|setDoc|updateDoc|postMessage|sendBeacon|KotobaQuestExternalReviewApi|XMLHttpRequest)\b/i,name);
    const reads=[...code.matchAll(/\bfetch\s*\(/g)];
    if(reads.length){
      assert(['language-lab-ui.mjs','language-lab-core-context-ui.mjs'].includes(name));
      assert.equal(reads.length,1);
      assert.match(code,/fetch\('\.\/index\.html',\{cache:'no-store',credentials:'omit'\}\)/);
      assert.match(code,/\.text\(\)/);
    }
    for(const [,ref] of code.matchAll(/^import\s+.*?\sfrom\s+['"]([^'"]+)['"]/gm)){
      assert(ref.startsWith('./'),name+' external module '+ref);visit(local(name,ref));
    }
    assert.doesNotMatch(code,/\bimport\s*\(/,name+' dynamic import unreviewed');
  }
  for(const page of pages){
    const html=source(page),scripts=[...html.matchAll(/<script\s+type="module"\s+src="([^"]+)"/g)];
    assert.equal(scripts.length,1,page);
    assert.equal((html.match(/<script\b/g)||[]).length,1,page);
    visit(local(page,scripts[0][1]));
  }
  assert(visited.has('content/language/core-context-retry-v1.mjs'));
  assert(visited.has('content/language/conversation-transfer-v1.mjs'));
  assert(visited.has('language-practice.mjs'));
});
