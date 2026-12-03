import {mkdir,writeFile} from "node:fs/promises";
import sharp from "sharp";
import {renderPublicSocialCard} from "../lib/social-cards/card-image";
import type {PublicSocialCard} from "../lib/social-cards/metadata";

// Synthetic non-personal fixture: render the exact production code with an
// intentionally neutral photo tile. This is layout QA, not a live Guru.
async function main(){
 const dir="artifacts/social-card-review";
 await mkdir(dir,{recursive:true});
 const source=await sharp({create:{width:600,height:660,channels:3,background:"#C7DDBC"}}).png().toBuffer();
 const card:PublicSocialCard={kind:"guru",slug:"review-fixture",name:"Kara",location:"Huntsville, AL",eyebrow:"MEET YOUR LOCAL GURU",detail:"Pet care",title:"Meet Kara on SitGuru",description:"Template layout review",callToAction:"Scan to Meet Kara Today!",footer:"See profile and booking options.",pageUrl:"https://www.sitguru.com/find-care",qrUrl:"https://www.sitguru.com/find-care",photos:[],services:["Pet Sitting","Dog Walking","Drop-In Visits"],experienceYears:6};
 for(const format of ["portrait","landscape"] as const){
  await writeFile(dir+"/guru-"+format+".png",await renderPublicSocialCard(card,format,source));
  await writeFile(dir+"/partner-"+format+".png",await renderPublicSocialCard({...card,kind:"partner",name:"Local Pet Care Partner",services:[],detail:"Pet wellness",eyebrow:"MEET YOUR SITGURU PARTNER",experienceYears:null},format,null));
 }
 await writeFile(dir+"/all-services.png",await renderPublicSocialCard({...card,name:"Example Guru With Long Name",services:["Dog Walking","Pet Sitting","Drop-In Visits","House Sitting","Doggy Day Care","Boarding","Cat Care","Pet Taxi","Medication Help","Training Support","Custom Care"]},"portrait",source));
}
main().catch(error=>{console.error(error);process.exitCode=1;});
