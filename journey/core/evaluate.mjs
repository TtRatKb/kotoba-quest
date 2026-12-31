/* Shared conservative evaluation primitives; no state writes. */
const foldKana=s=>s.replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60));
import {toHiragana} from './romaji.mjs';
export function normalizeJapanese(raw){
 const s=String(raw??'').normalize('NFKC').trim().replace(/\s+/gu,'').replace(/[。．.!！?？]+$/u,'');
 return foldKana(toHiragana(s,true));
}
export function evaluateItem(item,response){
 if(item.type==='choice'){
  if(!Number.isInteger(response)||response<0||response>=item.options.length)return null;
  return response===item.correct?'matched':'unmatched';
 }
 if(item.type==='order'){
  if(!Array.isArray(response)||response.length!==item.tokens.length||new Set(response).size!==response.length||response.some(i=>!Number.isInteger(i)||i<0||i>=item.tokens.length))return null;
  const orders=[item.tokens.map((_,i)=>i),...(item.acceptedOrders??[])];
  return orders.some(order=>order.every((v,i)=>v===response[i]))?'matched':'unmatched';
 }
 if(item.type==='typed'){
  if(typeof response!=='string'||!response.trim()||response.length>300)return null;
  return item.accepted.some(x=>normalizeJapanese(x)===normalizeJapanese(response))?'matched':'unmatched';
 }
 return null;
}
