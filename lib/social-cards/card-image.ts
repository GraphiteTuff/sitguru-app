import sharp from "sharp";
import QRCode from "qrcode";
import {readFile} from "node:fs/promises";
import path from "node:path";
import {cardFont,renderedText,guruCardInitials,guruMatchCardSvg} from "@/lib/guru-match/card-image";
import type {PublicSocialCard,SocialCardFormat} from "./metadata";
type Layer={input:Buffer;left:number;top:number};
type TextLayer={value:string;left:number;top:number;size:number;color:string;maxWidth:number;maxHeight?:number;bold?:boolean};
const rect=(x:number,y:number,w:number,h:number,fill:string,rx=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'" fill="'+fill+'"/>';
export function allCardServices(card:PublicSocialCard):string[]{
  return [...new Set((card.services||[]).map(s=>s.trim()).filter(Boolean))];
}
/** All public services are rendered individually, not joined into a truncated label. */
export function serviceTextLayers(services:string[],portrait:boolean):TextLayer[]{
  if(!services.length)return [];
  const columns=portrait?(services.length>11?2:1):(services.length>9?4:3);
  const rows=Math.ceil(services.length/columns);
  const available=portrait?340:145;
  const step=Math.min(portrait?43:35,Math.floor(available/rows));
  const columnWidth=portrait?Math.floor(346/columns):Math.floor(870/columns);
  return services.map((value,i)=>({
    value:"• "+value,left:(portrait?675:302)+Math.floor(i/rows)*columnWidth,
    top:(portrait?535:205)+(i%rows)*step,
    size:Math.max(12,Math.min(portrait?32:27,step-5)),color:portrait?"#103743":"#FFFFFF",
    bold:true,maxWidth:columnWidth-9,maxHeight:Math.max(8,step-3),
  }));
}
export async function renderPublicSocialCard(card:PublicSocialCard,format:SocialCardFormat,photo:Buffer|null):Promise<Buffer>{
  const portrait=format==="portrait",width=portrait?1080:1200,height=portrait?1350:630;
  const isGuru=card.kind==="guru"||(card.kind==="guru-match"&&!card.community);
  const services=allCardServices(card),multi=services.length>1;
  const logo=portrait?{x:60,y:37,w:480,h:170}:{x:30,y:22,w:180,h:62};
  const frame=portrait?{x:54,y:259,w:574,h:648}:{x:30,y:102,w:242,h:235};
  const qr=portrait?{x:712,y:947,size:306}:{x:954,y:382,size:218};
  const experience=card.experienceYears&&card.experienceYears>0?card.experienceYears+" "+(card.experienceYears===1?"year":"years")+" of experience":"";
  const nameWords=card.name.trim().split(/\s+/);
  let firstName=card.name,secondName="";
  if(card.name.length>18&&nameWords.length>1){const split=Math.ceil(nameWords.length/2);firstName=nameWords.slice(0,split).join(" ");secondName=nameWords.slice(split).join(" ");}
  let svg:string;
  if(portrait){
    svg=guruMatchCardSvg({guruName:card.name,city:card.location,state:"",serviceLabel:card.detail,logoPng:Buffer.alloc(0),qrPng:Buffer.alloc(0),photoPng:null,promotionType:isGuru?"guru":"community"});
    if(multi){
      // Cover the original single-service/checklist panel; retain the exact header, photo and QR artwork.
      svg=svg.replace("</svg>",rect(650,505,386,375,"#E5F9C3",30)+"</svg>");
    }
  }else{
    svg='<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><defs><linearGradient id="forest" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#103743"/><stop offset="1" stop-color="#07583F"/></linearGradient></defs>'+
      rect(0,0,width,height,"#FFFFFF")+rect(0,0,width,357,"url(#forest)")+rect(0,357,width,5,"#84CC16")+
      rect(logo.x-2,logo.y-2,logo.w+4,logo.h+4,"#84CC16",16)+rect(logo.x,logo.y,logo.w,logo.h,"#FFFFFF",14)+
      rect(frame.x,frame.y,frame.w,frame.h,"#D4ECDF",20)+rect(qr.x-4,qr.y-4,qr.size+8,qr.size+8,"#84CC16",12)+rect(qr.x,qr.y,qr.size,qr.size,"#FFFFFF",9)+
      (!multi?rect(300,268,865,50,"#E5F9C3",22):"")+"</svg>";
  }
  const text:TextLayer[]=portrait?[
    {value:card.isDemo?"SITGURU":"MEET YOUR",left:724,top:75,size:36,color:"#FFFFFF",bold:true,maxWidth:306,maxHeight:55},
    {value:card.isDemo?"DEMO PROFILE":isGuru?"LOCAL GURU!":card.community?"LOCAL PET CARE":"SITGURU PARTNER",left:680,top:124,size:42,color:"#D8FFAE",bold:true,maxWidth:350,maxHeight:65},
    {value:firstName,left:668,top:secondName?283:315,size:firstName.length>18?48:66,color:"#FFFFFF",bold:true,maxWidth:367,maxHeight:84},
    {value:secondName,left:668,top:362,size:55,color:"#FFFFFF",bold:true,maxWidth:367,maxHeight:70},
    {value:card.location,left:668,top:454,size:30,color:"#ECFFF0",bold:true,maxWidth:367,maxHeight:48},
    ...(!multi?[
      {value:services[0]||card.detail,left:680,top:540,size:31,color:"#103743",bold:true,maxWidth:333,maxHeight:48},
      {value:card.isDemo?"Demo listing":isGuru?"Explore services":"Learn about our Partner",left:714,top:627,size:25,color:"#FFFFFF",bold:true,maxWidth:308,maxHeight:43},
      {value:card.isDemo?"Not available for booking":isGuru?"Check availability":"Discover their services",left:714,top:699,size:25,color:"#FFFFFF",bold:true,maxWidth:308,maxHeight:43},
      {value:card.isDemo?"Explore SitGuru":experience||(isGuru?"Get to know your Guru":"Connect with our community"),left:714,top:771,size:24,color:"#FFFFFF",bold:true,maxWidth:310,maxHeight:43},
    ]:[{value:"SERVICES",left:675,top:516,size:19,color:"#103743",bold:true,maxWidth:330,maxHeight:23},...serviceTextLayers(services,true)]),
    {value:"Reliable care",left:68,top:991,size:55,color:"#0F2744",bold:true,maxWidth:590,maxHeight:81},
    {value:"for happier pets!",left:68,top:1052,size:53,color:"#0F2744",bold:true,maxWidth:597,maxHeight:85},
    {value:card.callToAction.toUpperCase(),left:72,top:1163,size:29,color:"#0D5C3A",bold:true,maxWidth:588,maxHeight:50},
    {value:multi&&experience?experience+" · "+card.footer:card.footer,left:72,top:1210,size:25,color:"#42576B",maxWidth:583,maxHeight:49},
    {value:"sitguru.com",left:138,top:1294,size:35,color:"#FFFFFF",bold:true,maxWidth:330,maxHeight:52},
    {value:"LOCAL PET CARE. BIG HEART.",left:516,top:1298,size:28,color:"#D8FFAE",bold:true,maxWidth:520,maxHeight:48},
  ]:[
    {value:card.eyebrow,left:233,top:42,size:28,color:"#D8FFAE",bold:true,maxWidth:925,maxHeight:41},
    {value:card.name,left:300,top:multi?95:120,size:multi?48:59,color:"#FFFFFF",bold:true,maxWidth:865,maxHeight:68},
    {value:card.location,left:300,top:multi?160:206,size:multi?28:33,color:"#ECFFF0",bold:true,maxWidth:865,maxHeight:40},
    ...(!multi?[{value:services[0]||card.detail,left:320,top:280,size:28,color:"#103743",bold:true,maxWidth:825,maxHeight:33}]:serviceTextLayers(services,false)),
    {value:card.callToAction,left:35,top:413,size:40,color:"#0F172A",bold:true,maxWidth:885,maxHeight:55},
    {value:card.footer,left:35,top:478,size:27,color:"#475569",maxWidth:885,maxHeight:40},
    {value:"sitguru.com",left:35,top:555,size:31,color:"#0D5C3A",bold:true,maxWidth:400,maxHeight:43},
    {value:experience||"LOCAL PET CARE. BIG HEART.",left:450,top:558,size:25,color:"#0D5C3A",bold:true,maxWidth:460,maxHeight:35},
  ];
  const layers:Layer[]=[];
  const [fontfile,brand]=await Promise.all([cardFont(),readFile(path.join(process.cwd(),"public/images/sitguru-logo-cropped.png")).catch(()=>null)]);
  if(brand)layers.push({input:await sharp(brand).resize(logo.w-14,logo.h-10,{fit:"contain",background:"#FFFFFF"}).png().toBuffer(),left:logo.x+7,top:logo.y+5});
  else text.push({value:"SitGuru",left:logo.x+12,top:logo.y+12,size:30,color:"#0D5C3A",bold:true,maxWidth:logo.w-24,maxHeight:logo.h-20});
  let hasPhoto=false;
  if(photo)try{
    const image=await sharp(photo,{limitInputPixels:40_000_000}).rotate().resize(frame.w,frame.h,{fit:"contain",background:"#D4ECDF"}).png().toBuffer();
    const mask=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+frame.w+'" height="'+frame.h+'">'+rect(0,0,frame.w,frame.h,"white",portrait?34:20)+'</svg>');
    layers.push({input:await sharp(image).ensureAlpha().composite([{input:mask,blend:"dest-in"}]).png().toBuffer(),left:frame.x,top:frame.y});hasPhoto=true;
  }catch{/* Render full branded card when photo fails. */}
  if(!hasPhoto)text.push({value:guruCardInitials(card.name),left:frame.x+Math.round(frame.w*.30),top:frame.y+Math.round(frame.h*.29),size:portrait?148:83,color:"#0D5C3A",bold:true,maxWidth:Math.round(frame.w*.55),maxHeight:Math.round(frame.h*.42)});
  const png=await QRCode.toBuffer(card.qrUrl,{type:"png",width:qr.size,margin:4,errorCorrectionLevel:"H",color:{dark:"#07132F",light:"#FFFFFF"}});
  layers.push({input:await sharp(png).resize(qr.size,qr.size,{kernel:"nearest",fit:"contain",background:"#FFFFFF"}).png().toBuffer(),left:qr.x,top:qr.y});
  layers.push(...await Promise.all(text.filter(item=>item.value.trim()).map(item=>renderedText(item,fontfile))));
  return sharp(Buffer.from(svg)).composite(layers).png().toBuffer();
}
