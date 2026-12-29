import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminIdentity } from "@/lib/admin/access";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { resolveGuruDisplayName } from "@/lib/gurus/display-name";
import { getHomepageCarouselPhotoUrl, isHomepageCarouselGuruEligible, isHomepageGuruIncluded, type HomepageGuruProfile } from "@/lib/gurus/homepage-carousel";
import { canManageHomepageCarousel, type HomepageCarouselAdminRow } from "@/lib/gurus/homepage-carousel-admin";
import CarouselRoster from "./CarouselRoster";

export const dynamic = "force-dynamic";

export default async function HomepageCarouselAdminPage() {
  const identity = await getAdminIdentity();
  if (!canManageHomepageCarousel(identity)) redirect("/admin");

  const profiles: HomepageGuruProfile[] = [];
  const size = 200;
  let loadFailed = false;
  for (let offset = 0; ; offset += size) {
    const { data, error } = await supabaseAdmin.from("gurus")
      .select("*, homepage_guru_carousel_overrides(included)")
      .eq("is_active", true).eq("is_public", true)
      .order("created_at", { ascending: false }).order("id", { ascending: true })
      .range(offset, offset + size - 1);
    if (error) {
      loadFailed = true;
      break;
    }
    const rows = (data || []) as HomepageGuruProfile[];
    profiles.push(...rows);
    if (rows.length < size) break;
  }

  const rows: HomepageCarouselAdminRow[] = Array.from(new Map(profiles
    .filter(isHomepageCarouselGuruEligible)
    .map((guru) => [String(guru.id), {
      id: String(guru.id),
      name: resolveGuruDisplayName(guru, "Local Pet Guru"),
      location: [String(guru.service_city || guru.city || "").trim(), String(guru.service_state || guru.state || "").trim()].filter(Boolean).join(", ") || "Location not set",
      photo: getHomepageCarouselPhotoUrl(guru)!,
      included: isHomepageGuruIncluded(guru),
      joined: guru.created_at || null,
      href: "/guru/" + encodeURIComponent(String(guru.slug || guru.id)),
    }])).values());

  return (
    <main className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1450px] space-y-6">
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <Link href="/admin/gurus" className="text-sm font-bold text-emerald-800 hover:underline">← Guru Management</Link>
              <h1 className="mt-4 text-3xl font-black tracking-tight text-slate-950">Homepage Guru Carousel</h1>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">New active, public Gurus with profile photos join automatically. Remove or restore a profile here without changing its public listing, account, or bookings.</p>
            </div>
            <Link href="/" target="_blank" rel="noopener noreferrer" className="rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white hover:bg-emerald-800">View homepage ↗</Link>
          </div>
        </section>
        {loadFailed ? (
          <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm font-bold text-red-900">Carousel settings could not be loaded. No changes were made. Refresh and try again.</div>
        ) : <CarouselRoster initialRows={rows} />}
      </div>
    </main>
  );
}
