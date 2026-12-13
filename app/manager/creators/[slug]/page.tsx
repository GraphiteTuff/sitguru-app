import CreatorStaffWorkspace from "@/components/creators/CreatorStaffWorkspace";
export const dynamic="force-dynamic";
export const metadata={title:"Creator Workspace | SitGuru Manager Portal",robots:{index:false,follow:false}};
export default function Page({params}:{params:Promise<{slug:string}>}){
 return <CreatorStaffWorkspace portal="manager" params={params}/>;
}
