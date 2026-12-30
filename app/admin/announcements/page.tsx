import AnnouncementPublisher from "@/components/announcements/AnnouncementPublisher";
export const dynamic="force-dynamic";
export default function Page({searchParams}:{searchParams?:Promise<Record<string,string|string[]|undefined>>}){return <AnnouncementPublisher mode="admin" searchParams={searchParams}/>;}
