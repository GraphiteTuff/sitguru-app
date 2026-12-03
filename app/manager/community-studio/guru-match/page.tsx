import GuruMatchBoard from "@/components/guru-match/GuruMatchBoard";
import {requireGrowthWorkplace} from "@/lib/admin/growth/workplace";
export const dynamic="force-dynamic";
export default async function ManagerGuruMatchPage({searchParams}:{searchParams?:Promise<Record<string,string|string[]|undefined>>}){
  const access=await requireGrowthWorkplace("manager");
  if(!access.ok)return access.ui;
  const params=searchParams?await searchParams:{};
  const first=(key:string)=>{const value=params[key];return (Array.isArray(value)?value[0]:value)||"";};
  const city=first("city").trim(),state=first("state").toUpperCase();
  const initialMarket=/^[\p{L} .'-]{1,80}$/u.test(city)&&/^[A-Z]{2}$/.test(state)?{city,state}:undefined;
  return <GuruMatchBoard key={initialMarket?initialMarket.city+"|"+initialMarket.state:"default"} role="manager" initialMarket={initialMarket}/>;
}
