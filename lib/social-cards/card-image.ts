import sharp from "sharp";
import QRCode from "qrcode";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { cardFont, renderedText, guruCardInitials } from "@/lib/guru-match/card-image";
import type { PublicSocialCard, SocialCardFormat } from "./metadata";

type Layer = {input:Buffer;left:number;top:number};
type TextLayer = {value:string;left:number;top:number;size:number;color:string;maxWidth:number;maxHeight?:number;bold?:boolean};

export async function renderPublicSocialCard(card:PublicSocialCard,format:SocialCardFormat,photo:Buffer|null):Promise<Buffer> {
  const portrait=format==="portrait";
  const width=portrait?1080:1200, height=portrait?1350:630, header=portrait?920:357;
  const logo=portrait?{x:48,y:32,w:226,h:80}:{x:30,y:22,w:180,h:62};
  const frame=portrait?{x:48,y:139,w:984,h:492}:{x:30,y:102,w:242,h:235};
  const qr=portrait?{x:735,y:988,size:294}:{x:954,y:382,size:218};
  const rect=(x:number,y:number,w:number,h:number,fill:string,rx=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'" fill="'+fill+'"/>';
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'">'+
    '<defs><linearGradient id="forest" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#103743"/><stop offset="1" stop-color="#07583F"/></linearGradient></defs>'+
    rect(0,0,width,height,"#FFFFFF")+rect(0,0,width,header,"url(#forest)")+rect(0,header,width,5,"#84CC16")+
    rect(logo.x-2,logo.y-2,logo.w+4,logo.h+4,"#84CC16",16)+rect(logo.x,logo.y,logo.w,logo.h,"#FFFFFF",14)+
    rect(frame.x,frame.y,frame.w,frame.h,"#D4ECDF",20)+
    rect(qr.x-4,qr.y-4,qr.size+8,qr.size+8,"#84CC16",12)+rect(qr.x,qr.y,qr.size,qr.size,"#FFFFFF",9)+
    (portrait?rect(48,823,984,60,"#E5F9C3",24):rect(300,268,865,50,"#E5F9C3",22))+"</svg>";
  const text:TextLayer[]=portrait?[
    {value:card.eyebrow,left:302,top:56,size:33,color:"#D8FFAE",bold:true,maxWidth:730,maxHeight:52},
    {value:card.name,left:48,top:657,size:70,color:"#FFFFFF",bold:true,maxWidth:984,maxHeight:88},
    {value:card.location,left:48,top:757,size:37,color:"#ECFFF0",bold:true,maxWidth:984,maxHeight:52},
    {value:card.detail,left:70,top:837,size:32,color:"#103743",bold:true,maxWidth:938,maxHeight:39},
    {value:card.callToAction,left:48,top:1002,size:43,color:"#0F172A",bold:true,maxWidth:652,maxHeight:65},
    {value:card.footer,left:48,top:1092,size:29,color:"#475569",maxWidth:650,maxHeight:50},
    {value:"sitguru.com",left:48,top:1221,size:38,color:"#0D5C3A",bold:true,maxWidth:650,maxHeight:52},
  ]:[
    {value:card.eyebrow,left:233,top:42,size:28,color:"#D8FFAE",bold:true,maxWidth:925,maxHeight:41},
    {value:card.name,left:300,top:120,size:59,color:"#FFFFFF",bold:true,maxWidth:865,maxHeight:77},
    {value:card.location,left:300,top:206,size:33,color:"#ECFFF0",bold:true,maxWidth:865,maxHeight:44},
    {value:card.detail,left:320,top:280,size:28,color:"#103743",bold:true,maxWidth:825,maxHeight:33},
    {value:card.callToAction,left:35,top:413,size:40,color:"#0F172A",bold:true,maxWidth:885,maxHeight:55},
    {value:card.footer,left:35,top:478,size:27,color:"#475569",maxWidth:885,maxHeight:40},
    {value:"sitguru.com",left:35,top:555,size:31,color:"#0D5C3A",bold:true,maxWidth:885,maxHeight:43},
  ];
  const layers:Layer[]=[];
  const [fontfile,brand]=await Promise.all([cardFont(),readFile(path.join(process.cwd(),"public/images/sitguru-logo-cropped.png")).catch(()=>null)]);
  if(brand)layers.push({input:await sharp(brand).resize(logo.w-14,logo.h-10,{fit:"contain",background:"#FFFFFF"}).png().toBuffer(),left:logo.x+7,top:logo.y+5});
  else text.push({value:"SitGuru",left:logo.x+12,top:logo.y+12,size:30,color:"#0D5C3A",bold:true,maxWidth:logo.w-24,maxHeight:logo.h-20});
  let hasPhoto=false;
  if(photo)try{
    const image=await sharp(photo,{limitInputPixels:40_000_000}).rotate().resize(frame.w,frame.h,{fit:"contain",background:"#D4ECDF"}).png().toBuffer();
    const mask=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+frame.w+'" height="'+frame.h+'">'+rect(0,0,frame.w,frame.h,"white",20)+'</svg>');
    layers.push({input:await sharp(image).ensureAlpha().composite([{input:mask,blend:"dest-in"}]).png().toBuffer(),left:frame.x,top:frame.y});hasPhoto=true;
  }catch{ /* Render the full branded card even if its photograph is unavailable. */ }
  if(!hasPhoto)text.push({value:guruCardInitials(card.name),left:frame.x+Math.round(frame.w*.30),top:frame.y+Math.round(frame.h*.29),size:portrait?148:83,color:"#0D5C3A",bold:true,maxWidth:Math.round(frame.w*.55),maxHeight:Math.round(frame.h*.42)});
  const png=await QRCode.toBuffer(card.qrUrl,{type:"png",width:qr.size,margin:4,errorCorrectionLevel:"H",color:{dark:"#07132F",light:"#FFFFFF"}});
  layers.push({input:await sharp(png).resize(qr.size,qr.size,{kernel:"nearest",fit:"contain",background:"#FFFFFF"}).png().toBuffer(),left:qr.x,top:qr.y});
  for(const item of text)if(item.value.trim())layers.push(await renderedText(item,fontfile));
  return sharp(Buffer.from(svg)).composite(layers).png().toBuffer();
}
