import CreatorStaff,{type CreatorStaffQuery} from "@/components/creators/CreatorStaffDashboard";
export const dynamic="force-dynamic";
export const metadata={title:"Creator Network | SitGuru Manager Portal",robots:{index:false,follow:false}};
export default function Page({searchParams}:{searchParams:Promise<CreatorStaffQuery>}){return <CreatorStaff portal="manager" searchParams={searchParams}/>;}
