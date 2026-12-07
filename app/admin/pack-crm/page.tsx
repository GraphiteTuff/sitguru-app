import {redirect} from "next/navigation";
import {crmActor} from "@/lib/pack-crm/server";
import PackCrm from "@/components/pack-crm/PackCrm";
export const dynamic="force-dynamic";
export default async function Page(){const actor=await crmActor();if(!actor||actor.role==="intern")redirect("/admin/login");return <PackCrm audience="admin"/>;}
