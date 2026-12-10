import { LocalCarePage, localCareMetadata, type LocalCareParams } from "@/components/seo/LocalCarePage";
export const dynamic = "force-dynamic";
export function generateMetadata(props:LocalCareParams) { return localCareMetadata("pet-care",props); }
export default function Page(props:LocalCareParams) { return <LocalCarePage servicePath="pet-care" {...props}/>; }
