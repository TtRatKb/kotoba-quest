import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {conversations} from '../content/language/conversations-v1.mjs';
import {startConversation,completePlayback,revealListeningSupport,rateListening,responseReady,revealTurn,advanceTurn,endConversation,listeningSummary} from '../language-lab-conversation.mjs';

test('audio-first gate requires finished playback and an explicit self-check or text support',()=>{
  let s=startConversation(conversations[0],'listen');
  assert.equal(responseReady(s),false);
  assert.equal(rateListening(s,'understood'),s);assert.equal(revealTurn(s,'はい'),s);
  s=completePlayback(s);assert.equal(responseReady(s),false);
  s=rateListening(s,'understood');assert.equal(responseReady(s),true);
  assert.equal(rateListening(s,'practice'),s);
  s=advanceTurn(revealTurn(s,'はい'),'recalled');
  assert.equal(responseReady(s),false);assert.equal(s.listening.heard,false);
  assert.deepEqual(listeningSummary(s),{understood:1,practice:0,assisted:0,unchecked:0});
});
test('support before rating is not independent hearing evidence; optional unchecked and early stop',()=>{
  let s=startConversation(conversations[0],'listen');
  s=revealListeningSupport(s);s=completePlayback(s);
  assert.equal(rateListening(s,'understood'),s);
  s=advanceTurn(revealTurn(s,'',{skip:true}),'skipped');
  s=rateListening(completePlayback(s),'unchecked');
  s=advanceTurn(revealTurn(s,'はい'),'practice');
  s=rateListening(completePlayback(s),'practice');s=revealListeningSupport(s);
  const ended=endConversation(s);
  assert.deepEqual(listeningSummary(ended),{understood:0,practice:0,assisted:1,unchecked:2});
  s=advanceTurn(revealTurn(s,'はい'),'recalled');
  assert.deepEqual(listeningSummary(s),{understood:0,practice:1,assisted:2,unchecked:2});
});
test('reading path unaffected and never generates hearing evidence',()=>{
  let s=startConversation(conversations[1]);assert(responseReady(s));
  assert.equal(completePlayback(s),s);assert.equal(rateListening(s,'understood'),s);
  s=advanceTurn(revealTurn(s,'はい'),'recalled');
  assert.deepEqual(listeningSummary(s),{understood:0,practice:0,assisted:0,unchecked:0});
});
test('listening UI: local voice only, hidden text and intent, replay, error fallback, stale events, and separate self-check',async()=>{
  class El{
    constructor(){this.value='';this.hidden=false;this.children=[];this.handlers={};this.textContent='';}
    setAttribute(){} addEventListener(name,fn){this.handlers[name]=fn;}
    replaceChildren(...children){this.children=children;}
    trigger(name){this.handlers[name]?.({preventDefault(){}});}
  }
  const html=readFileSync(new URL('../language-lab-conversation.html',import.meta.url),'utf8');
  const els=new Map([...html.matchAll(/id="conversation-([^"]+)"/g)].map(([,id])=>[id,new El()]));
  const get=id=>els.get(id);get('mode').value='listen';
  const remote={lang:'ja-JP',localService:false},local={lang:'ja-JP',localService:true};
  let voices=[remote],voiceChange,utterances=[],cancelled=0;
  globalThis.document={getElementById:id=>get(id.replace('conversation-','')),createElement:()=>new El()};
  globalThis.speechSynthesis={getVoices:()=>voices,addEventListener(n,f){voiceChange=f;},speak(u){utterances.push(u);},cancel(){cancelled++;}};
  globalThis.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};
  try{
    await import('../language-lab-conversation-ui.mjs');
    assert.equal(get('listen-option').disabled,true);
    voices=[remote,local];voiceChange();assert.equal(get('listen-option').disabled,false);
    get('scenes').children[0].trigger('click');
    assert.equal(get('partner').textContent,'');assert.equal(get('intent').textContent,'');assert.equal(get('form').hidden,true);
    get('understood').trigger('click');assert.equal(get('form').hidden,true);
    get('play').trigger('click');assert.equal(utterances[0].voice,local);
    assert.equal(utterances[0].text,conversations[0].turns[0].partner);
    get('slow').trigger('click');assert.equal(utterances[1].rate,.8);assert.equal(cancelled,1);
    utterances[0].onend();assert.equal(get('listen-check').hidden,true);
    utterances[1].onend();assert.equal(get('listen-check').hidden,false);assert.equal(get('form').hidden,true);
    get('understood').trigger('click');assert.equal(get('form').hidden,false);
    assert.equal(get('partner').textContent,'');assert.equal(get('intent').textContent,conversations[0].turns[0].intent);
    get('answer').value='アイスラテをお願いします';get('form').trigger('submit');
    assert.equal(get('partner').textContent,conversations[0].turns[0].partner);
    get('recalled').trigger('click');assert.equal(get('partner').textContent,'');assert.equal(get('intent').textContent,'');
    get('play').trigger('click');utterances[2].onerror();
    assert.equal(get('listen-check').hidden,true);assert.match(get('audio-status').textContent,/could not finish/);
    get('transcript').trigger('click');assert.equal(get('form').hidden,false);assert.equal(get('partner').textContent,conversations[0].turns[1].partner);
    get('understood').trigger('click');assert.equal(get('listen-result').hidden,true);
    get('skip').trigger('click');get('continue').trigger('click');
    voices=[remote];voiceChange();
    assert.equal(get('play').disabled,true);assert.match(get('audio-status').textContent,/unavailable/);
    get('play').trigger('click');assert.equal(utterances.length,3);
    get('hint').trigger('click');assert.equal(get('form').hidden,false);assert.equal(get('meaning').hidden,false);
    get('answer').value='持ち帰ります';get('form').trigger('submit');get('practice').trigger('click');
    assert.match(get('listen-summary').textContent,/1 understood.*0 need practice.*2 not rated.*2 used text/);
    voices=[local];voiceChange();get('repeat').trigger('click');
    get('play').trigger('click');get('end').trigger('click');utterances[3].onend();
    assert.match(get('listen-summary').textContent,/0 understood/);assert.equal(get('summary').hidden,false);
  }finally{delete globalThis.document;delete globalThis.speechSynthesis;delete globalThis.SpeechSynthesisUtterance;}
});
