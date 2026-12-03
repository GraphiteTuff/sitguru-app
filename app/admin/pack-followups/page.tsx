import { getAdminIdentity } from "@/lib/admin/access";
import PackFollowUps from "@/components/pack-followups/PackFollowUps";
import { redirect } from "next/navigation";
export const dynamic="force-dynamic";
export default async function Page(){const admin=await getAdminIdentity();if(!admin?.canAccessAdmin)redirect("/admin/login");return <PackFollowUps audience="admin" actorId={admin.id}/>;}
