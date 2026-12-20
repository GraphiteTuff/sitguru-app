import AccountSettingsWorkspace from "@/components/account/AccountSettingsWorkspace";

export const dynamic = "force-dynamic";
export const metadata = { title: "Advanced account settings | SitGuru", robots: { index: false, follow: false } };

export default function AdvancedAccountPage() {
  return <AccountSettingsWorkspace advanced />;
}
