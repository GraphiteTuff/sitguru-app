import {redirect} from "next/navigation";
import CreatorStaff,{type CreatorStaffQuery} from "@/components/creators/CreatorStaffDashboard";
import {requireReadsPortal} from "@/lib/reads/portal-access";
export const dynamic="force-dynamic";
export const metadata={title:"Creator Network oversight | SitGuru",robots:{index:false,follow:false}};
export default async function LegacyCreatorStaff({searchParams}:{searchParams:Promise<CreatorStaffQuery>}){
 const access=await requireReadsPortal("intern");if(!access.ok)return access.ui;
 const query=await searchParams;
 const role=access.identity.staffRole;
 if(role==="admin"||role==="manager"){
  const params=new URLSearchParams();
  for(const k of ["result","kind","status"] as const){const value=query[k];if(typeof value==="string")params.set(k,value);}
  const target=role==="admin"?"/admin/creators":"/manager/creators";
  redirect(target+(params.size?"?"+params.toString():""));
 }
 return <CreatorStaff portal="intern" searchParams={searchParams}/>;
}
