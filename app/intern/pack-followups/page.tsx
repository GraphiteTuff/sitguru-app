import { requireGrowthWorkplace } from "@/lib/admin/growth/workplace";
import PackFollowUps from "@/components/pack-followups/PackFollowUps";
export const dynamic="force-dynamic";
export default async function Page(){const access=await requireGrowthWorkplace("intern");if(!access.ok)return access.ui;return <PackFollowUps audience="intern" actorId={access.actor.id}/>;}
