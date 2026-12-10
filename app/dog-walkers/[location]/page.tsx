import { LocalCarePage, localCareMetadata, type LocalCareParams } from "@/components/seo/LocalCarePage";
export const dynamic = "force-dynamic";
export function generateMetadata(props:LocalCareParams) { return localCareMetadata("dog-walkers",props); }
export default function Page(props:LocalCareParams) { return <LocalCarePage servicePath="dog-walkers" {...props}/>; }
