export const CHANNEL_CONNECTION_STYLES = {
  green: { card: "border-emerald-300 bg-emerald-50", interactive: "hover:border-emerald-500 hover:bg-emerald-100 focus-visible:ring-emerald-500/40", pill: "bg-emerald-100 text-emerald-900", dot: "bg-emerald-600" },
  red: { card: "border-red-300 bg-red-50", interactive: "hover:border-red-500 hover:bg-red-100 focus-visible:ring-red-500/40", pill: "bg-red-100 text-red-900", dot: "bg-red-600" },
  amber: { card: "border-amber-300 bg-amber-50", interactive: "hover:border-amber-500 hover:bg-amber-100 focus-visible:ring-amber-500/40", pill: "bg-amber-100 text-amber-950", dot: "bg-amber-600" },
} as const;

export default function ChannelStatusPill({ tone, label }: {
  tone: keyof typeof CHANNEL_CONNECTION_STYLES;
  label: string;
}) {
  const style = CHANNEL_CONNECTION_STYLES[tone];
  return (
    <span className={`inline-flex max-w-full items-center gap-1.5 rounded-full px-2 py-1 text-[11px] font-bold leading-tight ${style.pill}`}>
      <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${style.dot}`} />
      {label}
    </span>
  );
}
