"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import MobilePopupDismiss from "@/components/portal/MobilePopupDismiss";
import { useVisualViewportBounds } from "@/hooks/useVisualViewportBounds";
import { ChevronDown, ChevronUp, LogOut, Megaphone, Settings, UserRound, X } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { clearCompanionSessionOnLogout } from "@/lib/chat/clear-companion-session";
import { AccountRoleSwitcher } from "@/components/sitguru/AccountRoleSwitcher";
import {
  getAuthorizedDashboardTargets,
  mergeApprovedAdminSwitchRole,
  resolveAuthorizedRolesFromProfile,
  resolveDashboardRoleFromPath,
  switchPortalRoles,
  type DashboardSwitchRole,
} from "@/lib/dashboard/role-switch";
import { fetchInternPortalIdentity } from "@/lib/internship/portal-access";
import {
  normalizePetParentAvatarUrl,
  resolvePetParentAvatarUrl,
} from "@/lib/pet-parent-avatar";
import { internAccountDisplayName } from "@/lib/internship/portal";
import { deskRoleLines } from "@/lib/portal/desk-ui";

type LoadedAccount = {
  name: string;
  email: string;
  avatarUrl: string | null;
  authorizedRoles: DashboardSwitchRole[];
};

function getInitials(name: string, email: string) {
  const value = (name || email || "SG").replace(/@.*/, "");
  const parts = value.split(/[\s._-]+/).filter(Boolean);
  return `${parts[0]?.charAt(0) || "S"}${parts[1]?.charAt(0) || ""}`.toUpperCase();
}

export function SiteAccountMenu({
  compact = false,
  variant = "default",
  deskTitle,
  inlineSwitcher = false,
}: {
  compact?: boolean;
  /** Desk portals: circular avatar + name + job title under it. */
  variant?: "default" | "desk";
  deskTitle?: string;
  /** Show Pet Parent, Ambassador, and Manager Portal beside the account button. */
  inlineSwitcher?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const menuRef = useRef<HTMLDivElement | null>(null);
  const mobileMenuRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const [failedAvatar, setFailedAvatar] = useState("");
  const menuViewport = useVisualViewportBounds(open);
  const [account, setAccount] = useState<LoadedAccount | null>(null);

  useEffect(() => {
    let mounted = true;

    async function loadAccount() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!mounted || !user) {
        setAccount(null);
        return;
      }

      const email = user.email || "";
      const [{ data: profile }, { data: roleRows }, { data: hqAccess }, { data: guru }, { data: ambassador }, internIdentity] =
        await Promise.all([
          supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
          supabase.from("user_roles").select("role").eq("user_id", user.id),
          supabase
            .from("admin_user_access")
            .select("role_key, is_active, portal_areas")
            .eq("user_id", user.id)
            .eq("is_active", true)
            .maybeSingle(),
          email
            ? supabase
                .from("gurus")
                .select("id")
                .or(`user_id.eq.${user.id},email.eq.${email}`)
                .maybeSingle()
            : supabase
                .from("gurus")
                .select("id")
                .eq("user_id", user.id)
                .maybeSingle(),
          supabase
            .from("ambassadors")
            .select("id")
            .eq("user_id", user.id)
            .maybeSingle(),
          fetchInternPortalIdentity(),
        ]);

      const authorizedRoles = mergeApprovedAdminSwitchRole(
        resolveAuthorizedRolesFromProfile({
        profile: (profile as Record<string, unknown> | null) || null,
        roleRows: ((roleRows || []) as Array<{ role?: string | null }>).map(
          (row) => row.role,
        ),
        metadata: {
          ...(user.app_metadata || {}),
          ...(user.user_metadata || {}),
        },
        email,
        hasGuruRecord: Boolean(guru?.id),
        hasAmbassadorRecord: Boolean(ambassador?.id),
        hasInternRecord: internIdentity.intern,
      }),
        {
          email,
          roleKey: hqAccess?.role_key,
          isActive: Boolean(hqAccess?.is_active),
          portalAreas: hqAccess?.portal_areas,
        },
      );

      const firstLast = `${profile?.first_name || ""} ${profile?.last_name || ""}`.trim();
      const rawName = firstLast || profile?.full_name || profile?.display_name || profile?.name || email || "My Account";
      const name = String(rawName).includes("@") ? String(rawName) : String(rawName).replace(/(^|[\s-])\p{L}/gu, (part) => part.toUpperCase());
      setAccount({
        name,
        email,
        avatarUrl: normalizePetParentAvatarUrl(
          internIdentity.avatarUrl || resolvePetParentAvatarUrl(profile, { ...(user.user_metadata || {}), ...(user.app_metadata || {}) }),
        ),
        authorizedRoles,
      });
    }

    loadAccount();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      window.setTimeout(() => loadAccount(), 0);
    });
    function refreshPhoto() {
      window.setTimeout(() => loadAccount(), 0);
    }
    window.addEventListener("sitguru-profile-updated", refreshPhoto);

    return () => {
      mounted = false;
      subscription.unsubscribe();
      window.removeEventListener("sitguru-profile-updated", refreshPhoto);
    };
  }, [pathname]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (!menuRef.current?.contains(target) && !mobileMenuRef.current?.contains(target)) {
        setOpen(false);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const [previousPathname, setPreviousPathname] = useState(pathname);
  if (previousPathname !== pathname) {
    setPreviousPathname(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, [open]);

  if (!account) return null;

  const loadedAccount = account;
  const currentRole = resolveDashboardRoleFromPath(pathname);
  // Only the student portal personalizes name display; other workspaces keep their existing labels.
  const displayName = currentRole === "intern"
    ? internAccountDisplayName(loadedAccount.name)
    : loadedAccount.name;
  const initials = getInitials(displayName, loadedAccount.email);
  const isPartnerWorkspace = pathname.startsWith("/partners/dashboard");
  const roleLabel = isPartnerWorkspace ? "SitGuru Partner" :
    currentRole === "guru"
      ? "SitGuru Guru"
      : currentRole === "ambassador"
        ? "SitGuru Ambassador"
        : currentRole === "intern"
          ? "SitGuru Intern"
          : currentRole === "manager"
            ? "Intern Team Desk"
          : currentRole === "growth"
            ? "My Manager Portal"
          : currentRole === "parent"
            ? "SitGuru Pet Parent"
            : currentRole === "admin"
              ? "SitGuru Admin"
              : "SitGuru";
  const dashboardHref =
    isPartnerWorkspace ? "/partners/dashboard" :
    currentRole === "guru"
      ? "/guru/dashboard"
      : currentRole === "ambassador"
        ? "/ambassador/dashboard"
        : currentRole === "intern"
          ? "/intern"
          : currentRole === "manager"
            ? "/intern/manage"
          : currentRole === "growth"
            ? "/manager"
          : currentRole === "admin"
            ? "/admin"
            : "/customer/dashboard";
  const settingsHref = pathname.startsWith("/intern")
    ? "/intern/settings"
    : pathname.startsWith("/manager") || currentRole === "growth" || currentRole === "manager"
      ? "/manager/settings"
      : currentRole === "admin"
        ? "/admin/settings"
        : currentRole === "guru"
          ? "/guru/dashboard/settings"
          : currentRole === "parent"
            ? "/customer/dashboard/profile"
            : "/account/settings";

  async function handleLogout() {
    setOpen(false);
    clearCompanionSessionOnLogout();
    try {
      await supabase.auth.signOut();
    } catch {
      // Keep the local redirect even if sign-out is already clean.
    }
    router.replace("/");
    router.refresh();
  }

  function renderAvatar(sizeClass: string) {
    const desk = variant === "desk";
    return (
      <span
        className={
          desk
            ? `relative flex ${sizeClass} shrink-0 items-center justify-center overflow-hidden rounded-full bg-white text-sm font-semibold text-[#0F2744] shadow-sm ring-1 ring-slate-200`
            : `flex ${sizeClass} shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-white text-sm font-semibold text-emerald-700 shadow-sm ring-1 ring-emerald-100`
        }
      >
        {desk ? <span className="absolute inset-0 bg-white" /> : null}
        {loadedAccount.avatarUrl && failedAvatar !== loadedAccount.avatarUrl ? (
          <Image
            src={loadedAccount.avatarUrl}
            onError={() => setFailedAvatar(loadedAccount.avatarUrl || "")}
            alt={`${displayName} profile photo`}
            width={64}
            height={64}
            className={
              desk
                ? "relative z-[1] h-full w-full object-cover object-center"
                : "sg-face-photo h-full w-full"
            }
            unoptimized
          />
        ) : (
          <span className={desk ? "relative z-[1]" : ""}>
            {initials || <UserRound className="h-5 w-5" />}
          </span>
        )}
      </span>
    );
  }

  const deskRoleTitle =
    deskTitle ||
    (currentRole === "growth"
      ? "Social Media & Community Growth Manager"
      : currentRole === "intern"
        ? "SitGuru Intern"
        : roleLabel);

  const portalTargets = inlineSwitcher
    ? getAuthorizedDashboardTargets({
        authorizedRoles: switchPortalRoles(loadedAccount.authorizedRoles),
        includeAdmin: switchPortalRoles(loadedAccount.authorizedRoles).includes("admin"),
      }).filter((target) => target.id !== "intern" && target.id !== "guru")
    : [];

  function renderMenuContent(includeLogout = true) {
    return (
      <>
          <div className="bg-[linear-gradient(135deg,#ecfdf5_0%,#eff6ff_100%)] p-5">
            <div className="flex items-center gap-4">
              {renderAvatar("h-16 w-16")}
              <div className="min-w-0">
                <p className="truncate text-xl font-semibold leading-tight text-slate-950">
                  {displayName}
                </p>
                {loadedAccount.email ? (
                  <p className="mt-1 truncate text-sm font-medium text-slate-500">
                    {loadedAccount.email}
                  </p>
                ) : null}
                <p className="mt-1 text-base font-semibold tracking-[-0.01em] text-emerald-700">
                  {roleLabel}
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-1 p-3">
            <AccountRoleSwitcher
              currentRole={currentRole}
              authorizedRoles={loadedAccount.authorizedRoles}
              onNavigate={() => setOpen(false)}
              className="mb-1 rounded-2xl border border-emerald-100 bg-emerald-50 p-2"
            />
            <Link
              href={dashboardHref}
              role="menuitem"
              onClick={() => setOpen(false)}
              className="rounded-2xl px-4 py-3 text-[15px] font-semibold text-slate-800 transition hover:bg-emerald-50 hover:text-emerald-700"
            >
              Dashboard
            </Link>
            {settingsHref ? (
              <Link
                href={settingsHref}
                role="menuitem"
                onClick={() => setOpen(false)}
                className="mt-1 flex items-center gap-3 rounded-2xl px-4 py-3 text-[15px] font-semibold text-slate-800 transition hover:bg-emerald-50 hover:text-emerald-700"
              >
                <Settings className="h-5 w-5" />
                {settingsHref === "/account/settings" ? "Account settings" : "Workspace settings"}
              </Link>
            ) : null}
            {settingsHref !== "/account/settings" && <Link href="/account/settings" role="menuitem" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-2xl px-4 py-3 text-[15px] font-semibold text-slate-800 hover:bg-emerald-50 hover:text-emerald-700"><Settings className="h-5 w-5" /> Account settings</Link>}
            <Link href={currentRole === "intern" ? "/intern/announcements" : "/announcements"} role="menuitem" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-2xl px-4 py-3 text-[15px] font-semibold text-slate-800 hover:bg-emerald-50"><Megaphone className="h-5 w-5" /> Announcements</Link>
            <Link href="/social-studio" role="menuitem" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-2xl px-4 py-3 text-[15px] font-semibold text-indigo-800 hover:bg-indigo-50">Social Studio</Link>
            <Link href="/account/settings#messenger-sounds" role="menuitem" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-2xl px-4 py-3 text-[15px] font-semibold text-slate-800 hover:bg-emerald-50 hover:text-emerald-700"><Settings className="h-5 w-5" /> Messenger Sounds</Link>
            {includeLogout ? <button
              type="button"
              role="menuitem"
              onClick={handleLogout}
              className="mt-2 flex items-center gap-3 rounded-2xl bg-emerald-600 px-4 py-4 text-left text-[15px] font-semibold text-white transition hover:bg-emerald-700"
            >
              <LogOut className="h-5 w-5" />
              Log Out
            </button> : null}
          </div>
      </>
    );
  }

  return (
    <div ref={menuRef} className="relative flex shrink-0 items-center gap-2">
      {portalTargets.length > 1 ? (
        <nav aria-label="Switch portal" className="hidden items-center gap-1 md:flex">
          {portalTargets.map((target) => {
            const active = target.id === currentRole;
            return (
              <Link
                key={target.id}
                href={target.path}
                aria-current={active ? "page" : undefined}
                className={
                  active
                    ? "whitespace-nowrap rounded-full bg-[#0D5C3A] px-3 py-2 text-xs font-black !text-white"
                    : "whitespace-nowrap rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-black text-slate-700"
                }
              >
                {target.shortLabel}
              </Link>
            );
          })}
        </nav>
      ) : null}
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className={
          variant === "desk"
            ? "flex shrink-0 items-center gap-2.5 rounded-2xl px-1 py-1 transition hover:bg-[#EEF2F6] focus:outline-none focus:ring-2 focus:ring-[#0D5C3A]/20"
            : "flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-2 py-1.5 shadow-sm transition hover:border-emerald-200 hover:bg-emerald-100 focus:outline-none focus:ring-4 focus:ring-emerald-100"
        }
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Open account menu"
      >
        {renderAvatar(compact ? (variant === "desk" ? "h-9 w-9 md:h-12 md:w-12" : "h-9 w-9") : variant === "desk" ? "h-12 w-12" : "h-11 w-11")}
        {variant === "desk" ? (
          <>
            <span className="hidden max-w-[9.5rem] shrink text-left sm:block">
              <span className="block truncate text-sm font-bold leading-tight text-[#0F2744]">
                {displayName}
              </span>
              <span className="mt-0.5 block text-[11px] font-medium leading-[1.15] text-slate-500">
                {deskRoleLines(deskRoleTitle).map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </span>
            </span>
            {open ? (
              <ChevronUp className="hidden h-4 w-4 text-[#0F2744] sm:block" />
            ) : (
              <ChevronDown className="hidden h-4 w-4 text-[#0F2744] sm:block" />
            )}
          </>
        ) : (
          <>
            {compact ? null : (
              <span className="hidden max-w-[100px] truncate text-sm font-semibold text-slate-950 xl:block">
                {displayName}
              </span>
            )}
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-white shadow-sm">
              {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </span>
          </>
        )}
      </button>


      {open ? (
        <>
          <div
            role="menu"
            aria-label="SitGuru account and role switcher"
            className="absolute right-0 top-[calc(100%+0.75rem)] z-[999] hidden max-h-[calc(100dvh-7rem)] w-[min(25rem,calc(100vw-1.5rem))] overflow-y-auto overscroll-contain rounded-[1.6rem] border border-slate-200 bg-white text-left shadow-[0_22px_55px_rgba(15,23,42,0.18)] xl:block"
          >
            {renderMenuContent()}
          </div>
          {typeof document !== "undefined" ? createPortal(
            <div
              className="fixed inset-x-0 top-0 z-[10050] flex min-h-0 items-center justify-center overflow-hidden bg-slate-950/40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] pt-[max(0.75rem,env(safe-area-inset-top,0px))] backdrop-blur-[2px] xl:hidden"
              style={{ height: menuViewport ? `${menuViewport.height}px` : "100dvh", top: menuViewport?.top ?? 0 }}
              onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}
            >
              <div
                ref={mobileMenuRef}
                role="dialog"
                aria-modal="true"
                aria-label="SitGuru profile and role switcher"
                className="flex min-h-0 max-h-full w-full max-w-[26rem] flex-col overflow-hidden rounded-[1.6rem] border border-slate-200 bg-white shadow-[0_22px_55px_rgba(15,23,42,0.25)]"
              >
                <MobilePopupDismiss onClose={() => setOpen(false)} showClose={false} label="Close account menu" />
                <div className="flex shrink-0 items-center justify-between border-b border-emerald-100 bg-white px-4 py-3">
                  <p className="text-sm font-bold text-emerald-900">My SitGuru Account</p>
                  <button
                    type="button"
                    aria-label="Close account menu"
                    onClick={() => setOpen(false)}
                    className="grid h-11 w-11 place-items-center rounded-full bg-emerald-50 text-emerald-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-700"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
                  {renderMenuContent(false)}
                </div>
                <div className="shrink-0 border-t border-slate-100 bg-white px-3 py-3">
                  <button type="button" onClick={handleLogout} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800">
                    <LogOut className="h-5 w-5" /> Log Out
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          ) : null}
        </>
      ) : null}
    </div>
  );
}
