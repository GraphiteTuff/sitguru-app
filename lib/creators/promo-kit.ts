import "server-only";
import {readFile} from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import QRCode from "qrcode";
import {creatorProfileUrl,creatorVisitUrl,creatorCaption,OFFICIAL_LOGOS,type CreatorProfile} from "./model";
import {zipCreatorFiles} from "./zip";
const asset=(file:string)=>readFile(path.join(process.cwd(),"public",file.replace(/^\//,"")));
const xml=(s:string)=>s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c]||c));
function wrap(s:string,max:number,maxLines:number){
 const words=s.trim().split(/\s+/).flatMap(w=>w.length>max?w.match(new RegExp(".{1,"+max+"}","gu"))||[w]:[w]);const lines:string[]=[];
 let row="";for(const word of words){if(row&&row.length+word.length+1>max){lines.push(row);row=word;}else row+=(row?" ":"")+word;}if(row)lines.push(row);
 if(lines.length>maxLines){lines.length=maxLines;lines[maxLines-1]=lines[maxLines-1].slice(0,max-1)+"…";}return lines;
}
export function creatorGuide(p:CreatorProfile){return [
 "SITGURU CREATOR NETWORK | "+p.public_name,
 p.organization,"","YOUR PUBLIC CREATOR PAGE",creatorProfileUrl(p.slug),"","YOUR TRACKED SITGURU PROMOTION LINK",creatorVisitUrl(p.slug),"","SUGGESTED CAPTION",creatorCaption(p),"",
 "HOW TO USE YOUR KIT","1. Use the square PNG for feed posts and the vertical PNG for Stories or short-form video backgrounds.","2. Share your tracked link or QR code with followers. Link visits are measured, not paid referral conversions.","3. Use only official, unmodified SitGuru logos. Keep clear space and contrast. Do not imply SitGuru endorses every product or statement.","4. Clearly identify the creator partnership and disclose any material connection. Get team approval before adding compensation claims or running paid ads.","5. Submit episode, book, product, video, event and official support links through https://www.sitguru.com/reads/creators/studio. Submit your authorized RSS feed and original WAVE or creator artwork separately for review.","6. Sales, shipping, refunds and donations remain with your organization or the external seller. Memberships and commissions are not enabled.","","SUPPORT: jason@sitguru.com"
 ].join("\n");}
export async function creatorQr(p:CreatorProfile){return QRCode.toBuffer(creatorVisitUrl(p.slug,"qr"),{type:"png",width:640,margin:4,errorCorrectionLevel:"H",color:{dark:"#102417",light:"#FFFFFF"}});}
export async function creatorGraphic(p:CreatorProfile,format:"square"|"story"){
 const w=1080,h=format==="story"?1920:1080,story=format==="story",y=story?370:210,qrSize=story?340:280,qrY=story?1320:730;
 const lines=wrap(p.public_name,23,2),org=wrap(p.organization,38,3);
 const heading=lines.map((l,i)=>'<text x="540" y="'+(y+i*82)+'" font-size="72" font-weight="700" text-anchor="middle" fill="#ffffff">'+xml(l)+'</text>').join("");
 const orgY=y+lines.length*82+8;
 const orgText=org.map((l,i)=>'<text x="540" y="'+(orgY+i*49)+'" font-size="39" font-weight="600" text-anchor="middle" fill="#d5e7dc">'+xml(l)+'</text>').join("");
 const lower=story?1100:615;
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="#102417"/><path d="M0 0H1080V${story?185:110}Q540 ${story?230:150} 0 ${story?185:110}Z" fill="#1b7c45"/><rect x="54" y="54" width="972" height="${h-108}" rx="40" fill="none" stroke="#ffffff" stroke-opacity=".22" stroke-width="2"/><g font-family="Arial, DejaVu Sans, sans-serif"><text x="540" y="${story?290:152}" font-size="25" font-weight="700" letter-spacing="3" fill="#bcead0" text-anchor="middle">${p.founding?"FOUNDING CREATOR PARTNER":"CREATOR PARTNER"}</text>${heading}${orgText}<text x="540" y="${lower}" text-anchor="middle" font-size="34" font-weight="700" fill="#ffffff">Discover SitGuru</text><text x="540" y="${lower+46}" text-anchor="middle" font-size="25" fill="#d5e7dc">A pet care marketplace and community</text><text x="540" y="${qrY-16}" text-anchor="middle" font-size="24" fill="#d5e7dc">Scan to explore SitGuru</text><text x="540" y="${h-35}" text-anchor="middle" font-size="22" font-weight="700" fill="#d5e7dc">SitGuru.com · Creator Network</text></g></svg>`;
 const [logo,qr]=await Promise.all([asset("/images/brand/intern/sitguru-logo-cropped.png"),creatorQr(p)]);
 const logoPng=await sharp(logo).resize({width:story?370:240,height:story?145:82,fit:"contain",background:"#ffffff"}).flatten({background:"#ffffff"}).png().toBuffer();
 const logoInfo=await sharp(logoPng).metadata();
 const qrPng=await sharp(qr).resize(qrSize,qrSize,{kernel:"nearest"}).png().toBuffer();
 const overlays:sharp.OverlayOptions[]=[{input:logoPng,top:story?85:54,left:Math.floor((w-(logoInfo.width||240))/2)},{input:qrPng,top:qrY,left:Math.floor((w-qrSize)/2)}];
 if(story&&p.slug==="coach-t"){
  const photo=await asset("/images/reads/creators/coach-t/wave-avatar-192.webp");
  const rounded=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="270" height="270"><circle cx="135" cy="135" r="135" fill="#fff"/></svg>');
  const face=await sharp(photo).resize(270,270,{fit:"cover"}).composite([{input:rounded,blend:"dest-in"}]).png().toBuffer();
  overlays.push({input:face,top:760,left:405});
 }
 return sharp(Buffer.from(svg)).composite(overlays).png().toBuffer();
}
export async function creatorBundle(p:CreatorProfile){
 const [qr,square,story,logos]=await Promise.all([creatorQr(p),creatorGraphic(p,"square"),creatorGraphic(p,"story"),Promise.all(OFFICIAL_LOGOS.map(async l=>({name:l.path.split("/").pop()!,data:await asset(l.path)})))]);
 return zipCreatorFiles([{name:"START-HERE.txt",data:Buffer.from(creatorGuide(p))},{name:"social-caption.txt",data:Buffer.from(creatorCaption(p))},{name:"sitguru-tracked-qr.png",data:qr},{name:"creator-square.png",data:square},{name:"creator-story.png",data:story},...logos]);
}
