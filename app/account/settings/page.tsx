import AccountSettingsWorkspace from "@/components/account/AccountSettingsWorkspace";

export const dynamic = "force-dynamic";
export const metadata = { title: "Account settings | SitGuru", robots: { index: false, follow: false } };

export default function AccountSettingsPage() {
  return <AccountSettingsWorkspace />;
}
