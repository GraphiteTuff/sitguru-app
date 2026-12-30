import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import AnnouncementInbox from "@/components/announcements/AnnouncementInbox";
import { loadInbox } from "@/lib/announcements/server";
export const dynamic="force-dynamic";
export default async function Page(){const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login?next=%2Fannouncements");return <AnnouncementInbox {...await loadInbox("member",user.id)} kind="member"/>;}
