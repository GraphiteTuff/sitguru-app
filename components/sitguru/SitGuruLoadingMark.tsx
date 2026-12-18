import { PawPrint } from "lucide-react";

type LoadingMarkVariant = "portal" | "overlay" | "inline";

const sizes = {
  portal: {
    shell: "h-28 w-28 rounded-full border border-emerald-100 bg-white text-[#0D5C3A] shadow-[0_16px_50px_rgba(13,92,58,0.14)] sm:h-36 sm:w-36 lg:h-44 lg:w-44",
    ring: "inset-2 border-[7px] sm:inset-3 sm:border-[8px] lg:inset-4 lg:border-[9px]",
    paw: "h-12 w-12 sm:h-16 sm:w-16 lg:h-20 lg:w-20",
  },
  overlay: {
    shell: "h-24 w-24 rounded-full border border-emerald-100 bg-white/95 text-[#0D5C3A] shadow-[0_18px_50px_rgba(15,39,68,0.25)] sm:h-28 sm:w-28 lg:h-36 lg:w-36",
    ring: "inset-2 border-[7px] sm:inset-2.5 sm:border-[8px] lg:inset-3 lg:border-[9px]",
    paw: "h-11 w-11 sm:h-12 sm:w-12 lg:h-16 lg:w-16",
  },
  inline: {
    shell: "h-9 w-9 text-[#0D5C3A]",
    ring: "inset-0 border-2",
    paw: "h-4 w-4",
  },
} as const;

/** The sideways outline paw is the sole SitGuru loading mark. Only the ring spins. */
export default function SitGuruLoadingMark({ variant = "inline" }: { variant?: LoadingMarkVariant }) {
  const size = sizes[variant];
  return (
    <span
      aria-hidden="true"
      data-sitguru-loading-mark={variant}
      className={`relative grid shrink-0 place-items-center ${size.shell}`}
    >
      <span
        aria-hidden="true"
        data-sitguru-loading-ring=""
        className={`absolute animate-spin rounded-full border-emerald-100 border-t-emerald-600 motion-reduce:animate-none ${size.ring}`}
      />
      <PawPrint className={`relative ${size.paw}`} strokeWidth={2.3} />
    </span>
  );
}
