import { requireGrowthWorkplace } from "@/lib/admin/growth/workplace";
import PackFollowUps from "@/components/pack-followups/PackFollowUps";
export const dynamic="force-dynamic";
export default async function Page(){const access=await requireGrowthWorkplace("manager");if(!access.ok)return access.ui;return <PackFollowUps audience="manager" actorId={access.actor.id}/>;}
