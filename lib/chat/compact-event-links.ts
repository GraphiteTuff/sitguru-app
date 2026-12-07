/** Compact, safe link labels for Delilah's web chat, including old replies. */
export type CompactEventLinkPart = { text: string; href?: string };

export function splitCompactEventLinks(text: string): CompactEventLinkPart[] {
  const parts: CompactEventLinkPart[] = [];
  const pattern = /https?:\/\/[^\s<>"']+|\/events(?:\/[a-z0-9_-]+)?/gi;
  let lastIndex = 0;
  for (const match of text.matchAll(pattern)) {
    const index = match.index ?? 0;
    if (index > lastIndex) parts.push({ text: text.slice(lastIndex, index) });
    const raw = match[0];
    const href = raw.replace(/[)\].,!?;:]+$/, "");
    const suffix = raw.slice(href.length);
    if (/^\/events(?:\/[a-z0-9_-]+)?$/i.test(href)) {
      const label = href === "/events" ? "Browse all events" :
        href === "/events/host" ? "Host an event" : "View event";
      parts.push({ text: label, href });
    } else {
      try {
        const url = new URL(href);
        if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) {
          throw new Error("Invalid event link");
        }
        const isSearch = /^(?:www\.)?google\.com$/i.test(url.hostname) && url.pathname === "/search";
        parts.push({ text: isSearch ? "Find event listing" : "Open event link", href });
      } catch {
        parts.push({ text: href });
      }
    }
    if (suffix) parts.push({ text: suffix });
    lastIndex = index + raw.length;
  }
  if (lastIndex < text.length) parts.push({ text: text.slice(lastIndex) });
  return parts;
}
