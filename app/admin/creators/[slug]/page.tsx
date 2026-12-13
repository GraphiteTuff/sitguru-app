import CreatorStaffWorkspace from "@/components/creators/CreatorStaffWorkspace";
export const dynamic="force-dynamic";
export const metadata={title:"Creator Workspace | SitGuru Admin HQ",robots:{index:false,follow:false}};
export default function Page({params}:{params:Promise<{slug:string}>}){
 return <CreatorStaffWorkspace portal="admin" params={params}/>;
}
