export function h(tag,attrs={},...children){
 const el=document.createElement(tag);
 for(const [key,val] of Object.entries(attrs)){
  if(val===null||val===undefined||val===false)continue;
  if(key.startsWith('on')&&typeof val==='function')el.addEventListener(key.slice(2).toLowerCase(),val);
  else if(key==='class')el.className=val;
  else if(val===true)el.setAttribute(key,'');
  else el.setAttribute(key,String(val));
 }
 for(const child of children.flat(Infinity))if(child!==null&&child!==undefined&&child!==false)el.append(child instanceof Node?child:document.createTextNode(String(child)));
 return el;
}
export const button=(label,onClick,attrs={})=>h('button',{type:'button',onClick,...attrs},label);
export const link=(label,href,attrs={})=>h('a',{href,...attrs},label);
