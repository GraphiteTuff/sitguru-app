import SitGuruLoadingMark from "@/components/sitguru/SitGuruLoadingMark";

/**
 * Centered brand loading state shared by the Pet Parent and Guru portals.
 * Uses the same paw + rotating emerald ring as SitGuru's tap feedback.
 * Replaces itself automatically once the requested portal is ready.
 */
export default function SitGuruPortalLoading({
  portal = "SitGuru",
  message = "Getting your SitGuru space ready.",
}: {
  portal?: "Pet Parent" | "Guru" | "Manager" | "Intern" | "Admin" | "Ambassador" | "Affiliate" | "SitGuru";
  message?: string;
}) {
  const portalTitle = portal === "SitGuru" ? "Opening SitGuru" : `Opening your ${portal} portal`;
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={portalTitle}
      data-sitguru-portal-loading={portal.toLowerCase().replaceAll(" ", "-")}
      className="flex min-h-[70dvh] w-full items-center justify-center bg-gradient-to-b from-white via-[#f7fffb] to-emerald-50/70 px-4 py-12"
    >
      <div className="flex max-w-sm flex-col items-center gap-4 text-center">
        <SitGuruLoadingMark variant="portal" />
        <p className="text-lg font-black text-[#0D5C3A] sm:text-xl">
          {portalTitle}
        </p>
        <p className="text-sm font-semibold leading-6 text-slate-600">
          {message}
        </p>
      </div>
    </div>
  );
}
