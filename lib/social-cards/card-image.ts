import sharp from "sharp";
import QRCode from "qrcode";
import {readFile} from "node:fs/promises";
import path from "node:path";
import {cardFont,renderedText,guruCardInitials} from "@/lib/guru-match/card-image";
import {guruMeetCta,type PublicSocialCard,type SocialCardFormat} from "./metadata";

type Layer={input:Buffer;left:number;top:number};
type TextLayer={value:string;left:number;top:number;size:number;color:string;maxWidth:number;maxHeight?:number;bold?:boolean};
type ServiceSlot={value:string;x:number;y:number;w:number;h:number;iconSize:number};
const forest="#104B35",deep="#103F30",cream="#FFFCF4",leaf="#A8D75B",gold="#F7C85A";
const rect=(x:number,y:number,w:number,h:number,fill:string,rx=0,stroke="",sw=1)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'" fill="'+fill+'"'+(stroke?' stroke="'+stroke+'" stroke-width="'+sw+'"':'')+'/>';
const circle=(x:number,y:number,r:number,fill:string)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>';
const group=(x:number,y:number,scale:number,body:string)=>'<g transform="translate('+x+' '+y+') scale('+scale+')">'+body+'</g>';
const heart=(x:number,y:number,scale:number,color=gold)=>group(x,y,scale,'<path d="M2 9 C2 -1 13 -2 18 6 C23 -2 34 -1 34 9 C34 19 18 30 18 30 C18 30 2 19 2 9Z" fill="none" stroke="'+color+'" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>');
const paw=(x:number,y:number,scale:number,color:string)=>group(x,y,scale,'<path d="M9 26 C9 19 15 14 20 14 C25 14 31 19 31 26 C31 32 24 33 20 30 C16 33 9 32 9 26Z" fill="'+color+'"/>'+circle(5,14,4,color)+circle(13,5,4.5,color)+circle(25,5,4.5,color)+circle(34,14,4,color));
function pictogram(value:string,x:number,y:number,size:number,color=forest){
  const key=value.toLowerCase();
  let p="";
  if(/walk/.test(key))p='<path d="M6 22 C-2 13 12 3 22 5 C30 7 23 15 13 20 C3 25 7 34 16 31 L25 25 M24 20 L30 25 L25 31" fill="none" stroke="'+color+'" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>';
  else if(/visit|house|boarding|day care|daycare/.test(key))p='<path d="M3 16 L18 3 L33 16 M7 14 V32 H29 V14" fill="none" stroke="'+color+'" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 19 C12 15 17 15 18 18 C19 15 24 15 24 19 C24 23 18 27 18 27 C18 27 12 23 12 19Z" fill="'+color+'"/>';
  else if(/taxi|transport/.test(key))p='<path d="M5 17 L9 7 H27 L31 17 V28 H5 Z M4 18 H32 M10 28 V32 M26 28 V32" fill="none" stroke="'+color+'" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'+circle(11,23,2,color)+circle(25,23,2,color);
  else if(/medicat/.test(key))p='<path d="M13 4 H23 V13 H32 V23 H23 V32 H13 V23 H4 V13 H13Z" fill="'+color+'"/>';
  else if(/location/.test(key))p='<path d="M18 2 C8 2 4 9 4 16 C4 25 18 35 18 35 C18 35 32 25 32 16 C32 9 28 2 18 2Z" fill="'+color+'"/>'+circle(18,15,5,deep);
  else if(/experience/.test(key))p='<rect x="4" y="8" width="28" height="25" rx="4" fill="none" stroke="'+color+'" stroke-width="3"/><path d="M4 16 H32 M11 4 V12 M25 4 V12" fill="none" stroke="'+color+'" stroke-width="3" stroke-linecap="round"/>';
  else return paw(x,y,size/40,color);
  return group(x,y,size/36,p);
}
export function allCardServices(card:PublicSocialCard):string[]{
  return [...new Set((card.services||[]).map(s=>s.trim()).filter(Boolean))];
}
function serviceSlots(services:string[],portrait:boolean):ServiceSlot[]{
  if(!services.length)return [];
  const count=services.length;
  const columns=portrait?(count>8?2:1):(count>8?3:count>1?2:1);
  const rows=Math.ceil(count/columns);
  const area=portrait?{x:636,y:472,w:394,h:331}:{x:385,y:236,w:777,h:166};
  const gap=portrait?Math.min(10,Math.max(3,Math.floor(30/rows))):5;
  const h=Math.max(10,Math.min(portrait?88:52,Math.floor((area.h-gap*(rows-1))/rows)));
  const w=Math.floor((area.w-gap*(columns-1))/columns);
  const y=area.y+Math.max(0,Math.floor((area.h-(rows*h+(rows-1)*gap))/2));
  return services.map((value,i)=>({value,x:area.x+Math.floor(i/rows)*(w+gap),y:y+(i%rows)*(h+gap),w,h,iconSize:Math.max(10,Math.min(portrait?40:26,h-8))}));
}
export function serviceTextLayers(services:string[],portrait:boolean):TextLayer[]{
  return serviceSlots(services,portrait).map(s=>({
    value:s.value,left:s.x+s.iconSize+17,top:s.y+Math.max(2,Math.floor(s.h*.20)),
    size:Math.max(10,Math.min(portrait?33:25,Math.floor(s.h*.62))),color:deep,bold:true,
    maxWidth:Math.max(10,s.w-s.iconSize-25),maxHeight:Math.max(8,Math.floor(s.h*.65)),
  }));
}
function serviceArt(services:string[],portrait:boolean){
  return serviceSlots(services,portrait).map(s=>rect(s.x,s.y+2,s.w,s.h,"#D7E8BC",Math.floor(s.h/2))+rect(s.x,s.y,s.w,s.h,cream,Math.floor(s.h/2))+circle(s.x+6+s.iconSize/2,s.y+s.h/2,s.iconSize/2+2,"#E3F0C8")+pictogram(s.value,s.x+6,s.y+(s.h-s.iconSize)/2,s.iconSize)).join("");
}
export function personalizedCardCta(card:PublicSocialCard){
  return card.kind==="guru"||(card.kind==="guru-match"&&!card.community)?guruMeetCta(card.name):card.community?"Scan to Explore Local Pet Care!":"Scan to Meet Our Partner!";
}
/** Remove only paired, obvious black letterbox bars. Do not crop people or pets or alter photos. */
async function removeBlackPadding(photo:Buffer):Promise<Buffer>{
  const source=await sharp(photo,{limitInputPixels:40_000_000}).rotate().flatten({background:cream}).png().toBuffer();
  const meta=await sharp(source).metadata();
  const w=meta.width||0,h=meta.height||0;
  if(w<64||h<64)return source;
  const {data,info}=await sharp(source).resize(64,96,{fit:"fill"}).removeAlpha().raw().toBuffer({resolveWithObject:true});
  const black=(row:number)=>{
    let n=0;
    for(let x=14;x<50;x++){
      const i=(row*info.width+x)*info.channels;
      if(data[i]<18&&data[i+1]<18&&data[i+2]<18)n++;
    }
    return n>=34;
  };
  let top=0,bottom=0;
  while(top<21&&black(top))top++;
  while(bottom<21&&black(95-bottom))bottom++;
  if(top<3||bottom<3||Math.abs(top-bottom)>9||black(48))return source;
  const t=Math.floor((top-1)*h/96),b=Math.floor((bottom-1)*h/96);
  return sharp(source).extract({left:0,top:t,width:w,height:h-t-b}).png().toBuffer();
}
export async function renderPublicSocialCard(card:PublicSocialCard,format:SocialCardFormat,photo:Buffer|null):Promise<Buffer>{
  const portrait=format==="portrait",width=portrait?1080:1200,height=portrait?1350:630;
  const isGuru=card.kind==="guru"||(card.kind==="guru-match"&&!card.community);
  const services=card.profileOnly?[]:allCardServices(card);
  const rows=services.length?services:[card.detail||"Explore local pet care"];
  const logo=portrait?{x:54,y:33,w:487,h:153}:{x:38,y:17,w:266,h:73};
  const frame=portrait?{x:42,y:217,w:558,h:600,r:53}:{x:30,y:103,w:321,h:300,r:33};
  const qr=portrait?{x:718,y:888,size:306}:{x:1002,y:421,size:170};
  const experience=card.experienceYears&&card.experienceYears>0?card.experienceYears+" "+(card.experienceYears===1?"year":"years")+" of experience":"";
  const cta=personalizedCardCta(card);
  const nameWords=card.name.trim().split(/\s+/);
  let name1=card.name,name2="";
  if(portrait&&card.name.length>18&&nameWords.length>1){const split=Math.ceil(nameWords.length/2);name1=nameWords.slice(0,split).join(" ");name2=nameWords.slice(split).join(" ");}
  const defs='<defs><linearGradient id="green" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#123D38"/><stop offset=".55" stop-color="#18593E"/><stop offset="1" stop-color="#367E49"/></linearGradient><linearGradient id="button" x1="0" y1="0" x2="1" y2=".8"><stop stop-color="#286638"/><stop offset="1" stop-color="#518B36"/></linearGradient><linearGradient id="panel" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="#F4F9E7"/><stop offset="1" stop-color="#D7EBB1"/></linearGradient></defs>';
  const frameArt=rect(frame.x-6,frame.y-6,frame.w+12,frame.h+12,cream,frame.r+6)+rect(frame.x,frame.y,frame.w,frame.h,"#E7EFDB",frame.r);
  const qrArt=rect(qr.x-13,qr.y-13,qr.size+26,qr.size+26,"#FFFFFF",26,"#85B93C",6);
  let art=rect(0,0,width,height,cream);
  if(portrait){
    art+=rect(0,0,width,855,"url(#green)")+
      '<path d="M0 0 H672 C647 115 594 178 478 206 H0Z" fill="'+cream+'"/><path d="M0 208 C180 173 360 204 477 205 C574 187 642 108 671 0" stroke="'+leaf+'" stroke-width="15" fill="none"/>'+
      '<circle cx="1040" cy="120" r="185" fill="#77B85D" opacity=".15"/><path d="M620 285 C780 139 975 232 1080 141 V415 C950 505 830 338 620 393Z" fill="#D4EA9C" opacity=".08"/>'+
      '<path d="M0 785 C200 747 334 815 539 812 C742 855 929 847 1080 775 V863 C862 911 640 823 443 843 C239 833 97 838 0 865Z" fill="'+leaf+'"/><path d="M0 826 C218 776 352 843 540 837 C756 878 928 869 1080 805 V1268 H0Z" fill="'+cream+'"/>'+
      frameArt+heart(946,147,1.35)+
      '<path d="M712 169 Q818 147 915 157" stroke="'+gold+'" stroke-width="4" fill="none" stroke-linecap="round"/>'+
      rect(630,356,400,49,"#21583C",24)+pictogram("location",644,365,31,gold)+
      rect(619,438,429,382,"#FFFFFF",36)+rect(624,443,419,372,"url(#panel)",32)+rect(730,420,205,51,gold,25)+
      serviceArt(rows,true)+
      paw(30,851,1.55,"#DAE9B6")+heart(561,909,1.5)+paw(613,1010,1.1,"#DAE9B6")+
      '<path d="M137 989 Q317 963 531 980" stroke="'+gold+'" stroke-width="8" fill="none" stroke-linecap="round"/>'+
      rect(62,1011,574,57,"#E6F0CE",28)+pictogram("experience",82,1022,33)+
      rect(62,1091,574,75,"url(#button)",37)+
      '<path d="M650 1140 Q672 1144 694 1121 M680 1121 L694 1121 L693 1135" stroke="#397A39" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'+
      qrArt+
      '<path d="M0 1248 C207 1199 327 1267 516 1250 C727 1218 923 1202 1080 1248 V1350 H0Z" fill="'+leaf+'"/><path d="M0 1271 C210 1233 337 1280 516 1264 C729 1230 923 1229 1080 1264 V1350 H0Z" fill="url(#green)"/>'+
      paw(60,1291,1.05,leaf)+heart(1019,1290,.85);
  }else{
    art+=rect(0,0,width,431,"url(#green)")+
      '<path d="M0 0 H337 Q319 60 273 93 H0Z" fill="'+cream+'"/><path d="M0 94 H272 Q315 66 337 0" fill="none" stroke="'+leaf+'" stroke-width="7"/>'+
      '<circle cx="1102" cy="35" r="154" fill="#76B961" opacity=".16"/><path d="M0 409 C266 372 437 422 660 411 C902 449 1080 392 1200 401 V431 H0Z" fill="'+leaf+'"/>'+
      '<path d="M0 424 C249 390 439 439 660 425 C923 457 1084 408 1200 415 V598 H0Z" fill="'+cream+'"/>'+
      frameArt+heart(1121,41,1.1)+rect(376,173,770,45,"#21583C",22)+pictogram("location",391,180,28,gold)+
      rect(370,217,808,194,"#FFFFFF",24)+rect(374,221,800,186,"url(#panel)",20)+rect(691,212,164,29,gold,14)+serviceArt(rows,false)+
      paw(22,442,.9,"#D9E7B2")+heart(428,445,.95)+
      rect(37,526,421,46,"#E6F0CE",23)+pictogram("experience",50,534,28)+
      rect(479,489,492,60,"url(#button)",30)+
      qrArt+rect(0,598,1200,32,"url(#green)")+paw(23,604,.6,leaf)+heart(1166,601,.65);
  }
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'" viewBox="0 0 '+width+' '+height+'">'+defs+art+'</svg>';
  const text:TextLayer[]=portrait?[
    {value:card.isDemo?"SITGURU":"MEET YOUR",left:711,top:54,size:37,color:cream,bold:true,maxWidth:328,maxHeight:50},
    {value:card.isDemo?"DEMO PROFILE":isGuru?"LOCAL GURU!":card.community?"LOCAL PET CARE!":"SITGURU PARTNER!",left:650,top:104,size:43,color:gold,bold:true,maxWidth:394,maxHeight:53},
    {value:name1,left:633,top:name2?223:244,size:name1.length>16?53:84,color:cream,bold:true,maxWidth:403,maxHeight:name2?67:100},
    {value:name2,left:633,top:290,size:54,color:cream,bold:true,maxWidth:403,maxHeight:61},
    {value:card.location,left:686,top:366,size:31,color:cream,bold:true,maxWidth:336,maxHeight:36},
    {value:card.profileOnly?"PROFILE":isGuru?"SERVICES":card.community?"LOCAL CARE":"SPECIALTY",left:753,top:432,size:25,color:deep,bold:true,maxWidth:164,maxHeight:30},
    ...serviceTextLayers(rows,true),
    {value:card.profileOnly?"Meet your local":"Reliable care for",left:102,top:859,size:54,color:deep,bold:true,maxWidth:551,maxHeight:66},
    {value:card.profileOnly?"pet care community!":"happier pets!",left:102,top:922,size:57,color:deep,bold:true,maxWidth:450,maxHeight:65},
    {value:card.isDemo?"Demo profile — not bookable":experience||(isGuru?"Get to know your local Guru":"Meet our pet care community"),left:126,top:1024,size:32,color:deep,bold:true,maxWidth:493,maxHeight:39},
    {value:cta,left:80,top:1112,size:37,color:cream,bold:true,maxWidth:538,maxHeight:45},
    {value:card.isDemo?"Explore this demonstration profile.":card.footer,left:75,top:1183,size:26,color:"#39554A",maxWidth:600,maxHeight:45},
    {value:"sitguru.com",left:111,top:1297,size:34,color:cream,bold:true,maxWidth:321,maxHeight:45},
    {value:"LOCAL PET CARE.",left:478,top:1300,size:27,color:cream,bold:true,maxWidth:290,maxHeight:38},
    {value:"BIG HEART.",left:777,top:1300,size:27,color:gold,bold:true,maxWidth:227,maxHeight:38},
  ]:[
    {value:card.eyebrow,left:365,top:32,size:30,color:gold,bold:true,maxWidth:735,maxHeight:43},
    {value:card.name,left:378,top:94,size:64,color:cream,bold:true,maxWidth:776,maxHeight:74},
    {value:card.location,left:430,top:181,size:29,color:cream,bold:true,maxWidth:700,maxHeight:34},
    {value:card.profileOnly?"PROFILE":isGuru?"SERVICES":card.community?"LOCAL CARE":"SPECIALTY",left:708,top:215,size:18,color:deep,bold:true,maxWidth:134,maxHeight:21},
    ...serviceTextLayers(rows,false),
    {value:card.profileOnly?"Meet your local":"Reliable care for",left:75,top:441,size:34,color:deep,bold:true,maxWidth:365,maxHeight:41},
    {value:card.profileOnly?"pet care community!":"happier pets!",left:75,top:480,size:35,color:deep,bold:true,maxWidth:340,maxHeight:41},
    {value:card.isDemo?"Demo profile — not bookable":experience||(isGuru?"Meet your local Guru":"Meet our community"),left:91,top:536,size:22,color:deep,bold:true,maxWidth:350,maxHeight:29},
    {value:cta,left:500,top:506,size:34,color:cream,bold:true,maxWidth:450,maxHeight:39},
    {value:card.isDemo?"Explore this demonstration profile.":card.footer,left:484,top:559,size:22,color:"#39554A",maxWidth:492,maxHeight:29},
    {value:"sitguru.com",left:55,top:603,size:20,color:cream,bold:true,maxWidth:260,maxHeight:24},
    {value:"LOCAL PET CARE. BIG HEART.",left:713,top:603,size:19,color:gold,bold:true,maxWidth:443,maxHeight:24},
  ];
  const layers:Layer[]=[];
  const [fontfile,brand]=await Promise.all([cardFont(),readFile(path.join(process.cwd(),"public/images/sitguru-logo-cropped.png")).catch(()=>null)]);
  if(brand)layers.push({input:await sharp(brand).resize(logo.w,logo.h,{fit:"contain",background:cream}).png().toBuffer(),left:logo.x,top:logo.y});
  else text.push({value:"SitGuru",left:logo.x+10,top:logo.y+8,size:portrait?65:40,color:deep,bold:true,maxWidth:logo.w-20,maxHeight:logo.h-16});
  let hasPhoto=false;
  if(photo)try{
    const image=await removeBlackPadding(photo);
    // Preserve the original photo aspect ratio; use a soft, blurred copy only as the backdrop.
    const backdrop=isGuru||card.community?await sharp(image).resize(frame.w,frame.h,{fit:"cover"}).blur(24).modulate({brightness:.8,saturation:.75}).png().toBuffer():await sharp({create:{width:frame.w,height:frame.h,channels:3,background:cream}}).png().toBuffer();
    const foreground=await sharp(image).resize(frame.w,frame.h,{fit:"inside"}).png().toBuffer();
    const m=await sharp(foreground).metadata();
    const joined=await sharp(backdrop).composite([{input:foreground,left:Math.floor((frame.w-(m.width||frame.w))/2),top:Math.floor((frame.h-(m.height||frame.h))/2)}]).png().toBuffer();
    const mask=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+frame.w+'" height="'+frame.h+'">'+rect(0,0,frame.w,frame.h,"white",frame.r)+'</svg>');
    layers.push({input:await sharp(joined).ensureAlpha().composite([{input:mask,blend:"dest-in"}]).png().toBuffer(),left:frame.x,top:frame.y});hasPhoto=true;
  }catch{/* Fall back without inventing a person's photo. */}
  if(!hasPhoto)text.push({value:guruCardInitials(card.name),left:frame.x+Math.round(frame.w*.30),top:frame.y+Math.round(frame.h*.34),size:portrait?145:95,color:forest,bold:true,maxWidth:Math.round(frame.w*.55),maxHeight:Math.round(frame.h*.40)});
  const png=await QRCode.toBuffer(card.qrUrl,{type:"png",width:qr.size,margin:4,errorCorrectionLevel:"H",color:{dark:"#07132F",light:"#FFFFFF"}});
  layers.push({input:await sharp(png).resize(qr.size,qr.size,{kernel:"nearest",fit:"contain",background:"#FFFFFF"}).png().toBuffer(),left:qr.x,top:qr.y});
  layers.push(...await Promise.all(text.filter(item=>item.value.trim()).map(item=>renderedText(item,fontfile))));
  return sharp(Buffer.from(svg)).composite(layers).png({compressionLevel:9}).toBuffer();
}
