import type { ReadsContent } from "./types";
export function isPublishedPublic(item:Pick<ReadsContent,"status"|"visibility"|"published_at">|null|undefined,now=Date.now()){
 return Boolean(item&&item.status==="published"&&item.visibility==="public"&&(!item.published_at||Date.parse(item.published_at)<=now));
}
export function publicExternalUrl(value:string|null|undefined):string|null{
 if(!value)return null;
 try{const u=new URL(value);return (u.protocol==="https:"||u.protocol==="http:")&&!u.username&&!u.password?u.href:null;}catch{return null;}
}
export function readsSearchTerm(value:string|null|undefined):string{
 return Array.from((value||"").normalize("NFKC")).map(c=>[",","(",")","%","*","\u005c",'"'].includes(c)||c.charCodeAt(0)<32?" ":c).join("").split(" ").filter(Boolean).join(" ").trim().slice(0,160);
}
