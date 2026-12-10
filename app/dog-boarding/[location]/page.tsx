import { LocalCarePage, localCareMetadata, type LocalCareParams } from "@/components/seo/LocalCarePage";
export const dynamic = "force-dynamic";
export function generateMetadata(props:LocalCareParams) { return localCareMetadata("dog-boarding",props); }
export default function Page(props:LocalCareParams) { return <LocalCarePage servicePath="dog-boarding" {...props}/>; }
