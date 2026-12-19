import { supabase } from "@/lib/supabase";
import { bucket, extension, type Memory } from "./parent-gallery";
import { uploadPetMediaWithProgress, insertPetMediaRow } from "./pet-media-upload";

const storage = () => supabase.storage.from(bucket);

export async function loadGallery(owner:string) {
  const {data} = await supabase.from("parent_gallery").select("*").eq("owner_id",owner)
    .order("created_at",{ascending:false}).throwOnError();
  if (!data?.length) return [];
  const links = await storage().createSignedUrls(data.map(row=>row.path),3600);
  if (links.error) throw links.error;
  return data.map((row,i):Memory=>({...row,url:links.data[i]?.signedUrl || ""}));
}

export async function saveFile(owner:string,pet:string,file:File,caption:string) {
  const path = owner+"/"+pet+"/"+crypto.randomUUID()+"."+extension(file);
  const {error} = await storage().upload(path,file,{contentType:file.type,upsert:false});
  if (error) throw error;
  try {
    await supabase.from("parent_gallery").insert({path,pet_id:pet,caption}).throwOnError();
  } catch (error) {
    await storage().remove([path]);
    throw error;
  }
}

export async function editItem(item:Memory, patch:Partial<Pick<Memory,"caption"|"favorite"|"shared_booking"|"shared_guru">>) {
  await supabase.from("parent_gallery").update(patch).eq("id",item.id).select("id").single().throwOnError();
}

export async function removeItem(item:Memory) {
  const {error} = await storage().remove([item.path]);
  if (error) throw error;
  await supabase.from("parent_gallery").delete().eq("id",item.id).throwOnError();
}

export async function fetchFile(url:string) {
  const response = await fetch(url,{redirect:"error",credentials:"omit"});
  if (!response.ok) throw Error("Media unavailable");
  const blob = await response.blob();
  return new File([blob],"memory."+extension(blob),{type:blob.type});
}

// Create a separate JPEG for the legacy public Passport, stripping camera metadata.
export async function setPortrait(owner:string,item:Memory) {
  const image = await createImageBitmap(await fetchFile(item.url));
  const canvas = document.createElement("canvas");
  const ratio = Math.min(1,1600/Math.max(image.width,image.height));
  canvas.width = Math.round(image.width*ratio);
  canvas.height = Math.round(image.height*ratio);
  const context = canvas.getContext("2d");
  if (!context) throw Error("Unable to prepare photo");
  context.fillStyle = "white";
  context.fillRect(0,0,canvas.width,canvas.height);
  context.drawImage(image,0,0,canvas.width,canvas.height);
  image.close();
  const jpeg = await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,"image/jpeg",0.9));
  if (!jpeg) throw Error("Unable to prepare photo");
  const file = new File([jpeg],"portrait.jpg",{type:"image/jpeg"});
  const options = {userId:owner,petId:item.pet_id,kind:"photo" as const};
  const upload = await uploadPetMediaWithProgress(file,options);
  try {
    await insertPetMediaRow({...options,...upload,file});
  } catch (error) {
    await supabase.storage.from(upload.bucket).remove([upload.path]);
    throw error;
  }
  await supabase.from("pets").select("id").eq("id",item.pet_id).eq("owner_id",owner)
    .eq("photo_url",upload.publicUrl).single().throwOnError();
  return upload.publicUrl;
}
