export const CREATOR_KINDS = {
  episode:"Podcast episode", product:"Product / merchandise", book:"Book", video:"Video",
  event:"Event / workshop", donation:"Official donation page", brand_asset:"Brand asset", podcast_feed:"Podcast RSS feed"
} as const;
export type CreatorKind=keyof typeof CREATOR_KINDS;
export type CreatorStatus="submitted"|"published"|"changes_requested"|"withdrawn"|"accepted";
export type CreatorProfile={slug:string;public_name:string;organization:string;show_name:string;bio:string;website:string|null;avatar_url:string|null;founding:boolean;active:boolean};
export type CreatorItem={id:string;creator_slug:string;kind:CreatorKind;title:string;description:string;url:string;image_url:string|null;price_label:string|null;event_date:string|null;status:CreatorStatus;review_note?:string|null;created_at:string};
export const CREATOR_SECTIONS=[
  {kind:"episode",label:"On the Mic",description:"Podcast episodes and conversations",tone:"border-violet-200 bg-violet-50"},
  {kind:"product",label:"Shop the collection",description:"Products and merchandise from the creator",tone:"border-emerald-200 bg-emerald-50"},
  {kind:"book",label:"Books & Reads",description:"Books, stories and publications",tone:"border-blue-200 bg-blue-50"},
  {kind:"video",label:"Watch & Learn",description:"Videos and inspiring conversations",tone:"border-rose-200 bg-rose-50"},
  {kind:"event",label:"Upcoming events",description:"Workshops, appearances and community events",tone:"border-amber-200 bg-amber-50"},
  {kind:"donation",label:"Support the mission",description:"Official ways to support the organization",tone:"border-pink-200 bg-pink-50"},
] as const;
export function validCreatorSlug(s:string){return /^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$/.test(s)&&!["studio","staff","brand-kit","auth","out","share","sign-in"].includes(s);}
export function publicHttps(value:unknown):string|null{
  if(typeof value!=="string"||value.length>2048||/[\\\u0000-\u0020]/.test(value))return null;
  try{const u=new URL(value);const h=u.hostname.toLowerCase();if(u.protocol!=="https:"||u.username||u.password||u.port||!/^([a-z0-9-]+\.)+[a-z][a-z0-9-]*$/.test(h)||/\.(local|internal|localhost|lan|test|invalid)$/.test(h))return null;return u.href;}catch{return null;}
}
export function publicAvatar(value:string|null){return value?.startsWith("/images/")&&!value.includes("..")&&!value.includes("\\")?value:publicHttps(value);}
export function episodeMedia(value:string){
 const u=publicHttps(value);if(!u)return {embed:null,youtube:null};const url=new URL(u);const h=url.hostname;let youtube:string|null=null;
 if(h==="youtu.be")youtube=url.pathname.split("/")[1]||null;
 if(["youtube.com","www.youtube.com","m.youtube.com","www.youtube-nocookie.com"].includes(h))youtube=url.searchParams.get("v")||url.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)$/)?.[1]||null;
 if(youtube&&!/^[A-Za-z0-9_-]{11}$/.test(youtube))youtube=null;
 if(youtube)return {embed:null,youtube};
 if(h==="open.spotify.com"){const id=url.pathname.match(/^\/(?:embed\/)?episode\/([A-Za-z0-9]+)\/?$/)?.[1];if(id)return {embed:"https://open.spotify.com/embed/episode/"+id,youtube:null};}
 if(h==="embed.podcasts.apple.com"&&url.pathname.includes("/podcast/"))return {embed:u,youtube:null};
 // Only unsigned direct audio files. Never fetch remote media on the server.
 if(/\.(mp3|m4a|aac|ogg|opus|wav)$/i.test(url.pathname)&&![...url.searchParams.keys()].some(k=>/^(token|auth|authorization|signature|sig|key|expires|policy|x-amz-.*|x-goog-.*)$/i.test(k)))return {embed:u,youtube:null};
 return {embed:null,youtube:null};
}
export const SITE="https://www.sitguru.com";
export function creatorProfileUrl(slug:string){return SITE+"/reads/creators/"+slug;}
export function creatorVisitUrl(slug:string,channel:"link"|"qr"|"social"="link"){return SITE+"/api/creators/visit/"+slug+"?via="+channel;}
export const OFFICIAL_LOGOS=[
 {title:"Full SitGuru logo (PNG)",path:"/images/brand/intern/sitguru-logo-cropped.png"},
 {title:"Full vector logo (SVG)",path:"/images/brand/intern/sitguru-full-logo-vector.svg"},
 {title:"Transparent icon (SVG)",path:"/images/brand/intern/sitguru-icon-transparent.svg"},
 {title:"Green icon (SVG)",path:"/images/brand/intern/sitguru-icon-green.svg"},
 {title:"Dark logo (PNG)",path:"/images/brand/intern/sitguru-logo-dark.png"},
] as const;
export function creatorCaption(p:Pick<CreatorProfile,"public_name"|"organization"|"slug">){return "I'm excited to partner with SitGuru's Creator Network! Explore "+p.organization+" and discover SitGuru, a pet care marketplace connecting Pet Parents with pet care Gurus. Meet our community: "+creatorVisitUrl(p.slug,"social")+" #SitGuru #CreatorPartner";}
