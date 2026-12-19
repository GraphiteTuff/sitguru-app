import { createClient } from "@/utils/supabase/server";
import { supabaseAdmin as db } from "@/utils/supabase/admin";
import { bucket, eligible, reportUrl, type Booking, type Choice } from "@/lib/media/parent-gallery";

const reply = (data:unknown,status=200) => Response.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
const fields = "id,pet_id,customer_id,guru_id,sitter_id,booking_status,status";

// A Guru receives only the selected files. Recheck both sides of the booking
// and current pet ownership before issuing short-lived playback links.
async function received(user:string) {
  const {data:gurus} = await db.from("gurus").select("id").eq("user_id",user).throwOnError();
  if (!gurus?.length) return [];
  const {data:items} = await db.from("parent_gallery").select("id,path,caption,owner_id,pet_id,shared_booking,shared_guru")
    .in("shared_guru",gurus.map(g=>g.id)).not("shared_booking","is",null).order("created_at",{ascending:false}).throwOnError();
  if (!items?.length) return [];
  const [{data:bookings},{data:pets}] = await Promise.all([
    db.from("bookings").select(fields).in("id",items.map(i=>i.shared_booking)).throwOnError(),
    db.from("pets").select("id,name,owner_id").in("id",items.map(i=>i.pet_id)).throwOnError(),
  ]);
  const allowed = items.flatMap(i=>{
    const pet = pets?.find(p=>p.id===i.pet_id && p.owner_id===i.owner_id);
    const booking = bookings?.find(b=>b.id===i.shared_booking);
    if (!pet || !booking || !eligible(booking,i.owner_id,i.pet_id,i.shared_guru) ||
      !i.path.startsWith(i.owner_id+"/"+i.pet_id+"/")) return [];
    return [{id:i.id,name:pet.name,path:i.path,caption:i.caption}];
  });
  if (!allowed.length) return [];
  const {data,error} = await db.storage.from(bucket).createSignedUrls(allowed.map(i=>i.path),300);
  if (error) throw error;
  return allowed.flatMap(({path,...item},i)=>data[i]?.signedUrl ? [{...item,url:data[i].signedUrl}] : []);
}

async function sources(user:string) {
  const {data:rows} = await db.from("bookings").select(fields).eq("customer_id",user)
    .not("pet_id","is",null).order("created_at",{ascending:false}).throwOnError();
  const bookings:Booking[] = rows || [];
  if (!bookings.length) return {choices:[],reports:[]};
  const ids = [...new Set(bookings.map(b=>b.guru_id || b.sitter_id).filter((id):id is string=>!!id && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)))];
  const choices:Choice[] = [];
  if (ids.length) {
    const {data} = await db.from("gurus").select("id,full_name").in("id",ids).not("user_id","is",null).throwOnError();
    for (const b of bookings) {
      const g = data?.find(g=>eligible(b,user,b.pet_id,g.id));
      if (g && !choices.some(c=>c.pet===b.pet_id && c.guru===g.id))
        choices.push({booking:b.id,pet:b.pet_id,guru:g.id,name:g.full_name || "Booked Guru"});
    }
  }
  const {data:updates,error} = await db.from("booking_visit_updates").select("id,booking_id,photo_url,created_at")
    .in("booking_id",bookings.map(b=>b.id)).not("photo_url","is",null).order("created_at",{ascending:false});
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_PROJECT_URL || "";
  const reports = (updates||[]).flatMap(u=>{
    const b = bookings.find(b=>b.id===u.booking_id);
    return b && reportUrl(u.photo_url,base) ? [{id:u.id,pet:b.pet_id,url:u.photo_url,date:u.created_at}] : [];
  });
  return {choices,reports,reportError:!!error};
}

export async function GET(request:Request) {
  const client = await createClient();
  const {data:{user}} = await client.auth.getUser();
  if (!user) return reply({},401);
  try {
    return reply(new URL(request.url).searchParams.has("received") ? await received(user.id) : await sources(user.id));
  } catch {
    return reply({},503);
  }
}
