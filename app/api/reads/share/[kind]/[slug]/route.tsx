import {ImageResponse} from "next/og";
import {publicCreator} from "@/lib/creators/server";
import {fetchContentBySlug} from "@/lib/reads/queries";
import sharp from "sharp";
import path from "node:path";
export async function GET(_req:Request,{params}:{params:Promise<{kind:string;slug:string}>}){
 const {kind,slug}=await params;
 const ep=kind==="episode"?await fetchContentBySlug("podcast",slug):null;
 const creator=kind==="creator"?slug:ep?.tags?.find(t=>t.startsWith("creator-network:"))?.slice(16);
 const profile=creator?await publicCreator(creator):null;
 if(!ep&&!profile)return new Response(null,{status:404});
 const title=ep?.title||profile!.public_name;
 const show=profile?.organization||ep?.podcast?.show_name||"Reads & Listens";
 let photo="";
 if(profile?.avatar_url?.startsWith("/images/")&&!profile.avatar_url.includes("..")){
 try{const bytes=await sharp(path.join(process.cwd(),"public",profile.avatar_url)).png().toBuffer();photo="data:image/png;base64,"+bytes.toString("base64");}catch{}
 }
 return new ImageResponse(<div style={{width:"100%",height:"100%",display:"flex",flexDirection:"column",justifyContent:"center",background:"#ede9fe",padding:60,color:"#17203a"}}><div style={{display:"flex",fontSize:36,color:"#6034a9",marginBottom:30}}>Heard on SitGuru</div><div style={{display:"flex",alignItems:"center",background:"white",borderRadius:150,padding:38}}>{photo&&<img src={photo} width={150} height={150} style={{borderRadius:75,marginRight:26}}/>}<div style={{display:"flex",flexDirection:"column",flex:1}}><span style={{fontSize:46,fontWeight:700}}>{title.slice(0,105)}</span><span style={{fontSize:27,marginTop:10}}>{show}</span></div></div></div>,{width:1200,height:630});
}
