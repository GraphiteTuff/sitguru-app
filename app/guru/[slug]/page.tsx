import ProfilePage, { getGuruSeoMetadata } from "./_profile-page";

export const dynamic = "force-dynamic";

export async function generateMetadata({params}:{params:Promise<{slug:string}>}) {
  return getGuruSeoMetadata((await params).slug);
}

export default ProfilePage;
