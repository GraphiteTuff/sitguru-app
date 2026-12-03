import assert from "node:assert/strict";
import test from "node:test";
import sharp from "sharp";
import { publicSocialMetadata,socialCardPath,guruCardPathFromUrl,type PublicSocialCard } from "./metadata";
import { renderPublicSocialCard } from "./card-image";
const card:PublicSocialCard={kind:"guru",slug:"alex-rivera-12345678",name:"Alex Rivera",location:"Brooklyn, NY",eyebrow:"MEET YOUR LOCAL GURU",detail:"Pet Sitting • Dog Walking",title:"Meet Alex Rivera on SitGuru",description:"Explore Alex's pet care services",callToAction:"Scan to view this Guru",footer:"See services and profile details.",pageUrl:"https://www.sitguru.com/guru/alex-rivera-12345678",qrUrl:"https://www.sitguru.com/guru/alex-rivera-12345678",photos:[]};
test("large branded preview replaces icon and uses safe public URLs",()=>{
 const meta=publicSocialMetadata(card),image=Array.isArray(meta.openGraph?.images)?meta.openGraph.images[0]:null;
 assert.ok(image&&typeof image==="object"&&"width" in image);
 assert.equal(image.width,1200);assert.equal(image.height,630);
 assert.equal(String(image.url),"https://www.sitguru.com/api/social-card/guru/alex-rivera-12345678/landscape");
 assert.equal(meta.twitter?.card,"summary_large_image");
 assert.deepEqual(publicSocialMetadata(null),{});
 assert.equal(socialCardPath("guru","../private"),"");
 assert.equal(guruCardPathFromUrl(card.pageUrl),"/api/social-card/guru/alex-rivera-12345678/portrait");
});
test("both complete card formats render with and without a photo",async()=>{
 const photo=await sharp({create:{width:120,height:240,channels:3,background:"#B96545"}}).png().toBuffer();
 for(const [format,width,height] of [["landscape",1200,630],["portrait",1080,1350]] as const)
 for(const asset of [photo,null]){
   const png=await renderPublicSocialCard(card,format,asset),meta=await sharp(png).metadata();
   assert.equal(meta.format,"png");assert.equal(meta.width,width);assert.equal(meta.height,height);assert.ok(png.length>10000);
 }
});
