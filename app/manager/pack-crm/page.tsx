import {requireGrowthWorkplace} from "@/lib/admin/growth/workplace";
import PackCrm from "@/components/pack-crm/PackCrm";
export const dynamic="force-dynamic";
export default async function Page(){const access=await requireGrowthWorkplace("manager");if(!access.ok)return access.ui;return <PackCrm audience="manager"/>;}
