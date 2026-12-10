import {BookOpen,Headphones,Newspaper,Video,UserRound} from "lucide-react";
import type {ReadsContentDetail} from "@/lib/reads/types";
export function readsArtwork(item:ReadsContentDetail){
 return item.book?.cover_image_url||item.podcast?.episode_artwork_url||item.person?.headshot_url||item.publication?.logo_url||item.image_url||item.thumbnail_url||null;
}
export function readsArtworkShareUrl(item:ReadsContentDetail):string|undefined{
 const src=readsArtwork(item);if(!src)return undefined;
 try{const u=new URL(src,"https://www.sitguru.com");return u.protocol==="https:"&&!u.username&&!u.password?u.href:undefined;}catch{return undefined;}
}
export default function ReadsArtwork({item,className=""}:{item:ReadsContentDetail;className?:string}){
 const src=readsArtwork(item);
 const safe=src&&((src.startsWith("/")&&!src.startsWith("//")&&!src.includes("\\"))||/^https:\/\//i.test(src))?src:null;
 const Icon=item.content_type==="book"?BookOpen:item.content_type==="podcast"?Headphones:item.content_type==="magazine"||item.content_type==="publication"?Newspaper:item.content_type==="video"?Video:UserRound;
 const portrait=item.content_type==="book"||item.content_type==="magazine"||item.content_type==="publication";
 return <div className={"relative grid shrink-0 place-items-center overflow-hidden rounded-xl bg-[#E8F3EB] text-[#166534] "+className}>
  {safe?
    // eslint-disable-next-line @next/next/no-img-element
    <img src={safe} alt="" loading="lazy" referrerPolicy="no-referrer" className={"absolute inset-0 h-full w-full "+(portrait?"object-contain":"object-cover")}/>:
    <Icon className="h-9 w-9" aria-hidden="true"/>}
 </div>;
}
