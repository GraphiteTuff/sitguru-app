import { LocalCarePage, localCareMetadata, type LocalCareParams } from "@/components/seo/LocalCarePage";
export const dynamic = "force-dynamic";
export function generateMetadata(props:LocalCareParams) { return localCareMetadata("doggy-daycare",props); }
export default function Page(props:LocalCareParams) { return <LocalCarePage servicePath="doggy-daycare" {...props}/>; }
