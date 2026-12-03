import PartnerPage, { getPartnerSocialCardData } from "./_profile-page";
import { publicSocialMetadata } from "@/lib/social-cards/metadata";

export const dynamic = "force-dynamic";

export async function generateMetadata({params}:{params:Promise<{slug:string}>}) {
  return publicSocialMetadata(await getPartnerSocialCardData((await params).slug));
}

export default PartnerPage;
