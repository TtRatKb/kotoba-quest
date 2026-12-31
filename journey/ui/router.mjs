export const PRIMARY=Object.freeze(['home','learn','practice','immersion','adventure','progress']);
export const ROUTES=Object.freeze([...PRIMARY,'settings','placement','session']);
export function routeFor(hash,adventureVisible=true){
 const route=String(hash).replace(/^#/,'')||'home';
 return ROUTES.includes(route)&&(route!=='adventure'||adventureVisible)?route:'home';
}
