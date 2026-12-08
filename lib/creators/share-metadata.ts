import type {Metadata} from "next";
export function creatorShareMetadata(slug:string,name:string,description:string):Metadata{
 const url="https://www.sitguru.com/reads/creators/"+slug;
 const title=name+" · Heard on SitGuru";
 const images=["https://www.sitguru.com/api/reads/share/creator/"+slug];
 return {title,description,alternates:{canonical:url},openGraph:{title,description,url,images},twitter:{card:"summary_large_image",title,description,images}};
}
