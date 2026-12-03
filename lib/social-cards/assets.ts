import { readFile } from "node:fs/promises";
import path from "node:path";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { trustedGuruMatchPhotoUrl,MAX_GURU_MATCH_PHOTO_BYTES,GURU_MATCH_PHOTO_TIMEOUT_MS } from "@/lib/guru-match/photo-policy";
import type { PublicSocialCard } from "./metadata";

async function approvedPhoto(raw:string):Promise<Buffer|null>{
  try{
    const local=raw.startsWith("https://www.sitguru.com/images/")?new URL(raw).pathname:raw;
    if(/^\/images\/[A-Za-z0-9/_ .-]+\.(?:png|jpe?g|webp)$/i.test(local)){
      const root=path.resolve(process.cwd(),"public/images"),file=path.resolve(process.cwd(),"public",local.slice(1));
      if(!file.startsWith(root+path.sep))return null;
      const bytes=await readFile(file);return bytes.length<=MAX_GURU_MATCH_PHOTO_BYTES?bytes:null;
    }
    let url=trustedGuruMatchPhotoUrl(raw);
    if(!url){
      const candidate=new URL(raw),configured=new URL(process.env.NEXT_PUBLIC_SUPABASE_URL||"");
      if(candidate.protocol==="https:"&&candidate.origin===configured.origin&&!candidate.username&&!candidate.password&&/^\/storage\/v1\/(?:object|render\/image)\/(?:public|sign)\//.test(candidate.pathname))url=candidate.href;
    }
    if(!url)return null;
    const response=await fetch(url,{signal:AbortSignal.timeout(GURU_MATCH_PHOTO_TIMEOUT_MS),redirect:"error",cache:"no-store"});
    if(!response.ok||!response.body||!/^image\//i.test(response.headers.get("content-type")||""))return null;
    if(Number(response.headers.get("content-length")||0)>MAX_GURU_MATCH_PHOTO_BYTES)return null;
    const reader=response.body.getReader(),chunks:Uint8Array[]=[];
    let size=0;
    try{
      while(true){const chunk=await reader.read();if(chunk.done)break;size+=chunk.value.byteLength;
        if(size>MAX_GURU_MATCH_PHOTO_BYTES){await reader.cancel();return null;}chunks.push(chunk.value);}
    }finally{reader.releaseLock();}
    return size?Buffer.concat(chunks):null;
  }catch{return null;}
}
export async function publicCardPhoto(card:PublicSocialCard):Promise<Buffer|null>{
  if(card.kind==="spotlight"&&card.spotlightImagePath)try{
    const {data,error}=await supabaseAdmin.storage.from("sitguru-community-private").download(card.spotlightImagePath);
    if(!error&&data&&data.size>0&&data.size<=MAX_GURU_MATCH_PHOTO_BYTES)return Buffer.from(await data.arrayBuffer());
  }catch{/* Published spotlight can use its public headshot instead. */}
  for(const raw of [...new Set(card.photos)].slice(0,4)){const photo=await approvedPhoto(raw);if(photo)return photo;}
  return null;
}
