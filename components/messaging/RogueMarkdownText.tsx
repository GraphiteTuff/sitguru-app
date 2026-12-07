/**
 * Lightweight, safe Markdown for Rogue chat bubbles.
 * Supports **bold** and short line breaks — no HTML injection.
 * Strips any leftover [[guru_card:...]] tokens as a safety net.
 */

import type { ReactNode } from "react";
import { extractGuruCardsFromText } from "@/lib/gurus/guru-chat-snapshot";
import { splitCompactEventLinks } from "@/lib/chat/compact-event-links";

function renderText(text: string, keyPrefix: string, compactEventLinks: boolean): ReactNode {
  if (!compactEventLinks) return text;
  return splitCompactEventLinks(text).map((part, index) =>
    part.href ? (
      <a
        key={`${keyPrefix}-link-${index}`}
        href={part.href}
        target={part.href.startsWith("/") ? undefined : "_blank"}
        rel={part.href.startsWith("/") ? undefined : "noopener noreferrer"}
        className="inline font-semibold text-emerald-800 underline decoration-emerald-400 underline-offset-2 [overflow-wrap:anywhere]"
      >
        {part.text}
      </a>
    ) : (
      <span key={`${keyPrefix}-text-${index}`}>{part.text}</span>
    ),
  );
}

function renderInlineMarkdown(text: string, keyPrefix: string, compactEventLinks = false): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /\*\*(.+?)\*\*/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let part = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(
        <span key={`${keyPrefix}-t-${part++}`}>
          {renderText(text.slice(lastIndex, match.index), `${keyPrefix}-t-${part}`, compactEventLinks)}
        </span>,
      );
    }
    nodes.push(
      <strong key={`${keyPrefix}-b-${part++}`} className="font-semibold">
        {renderText(match[1], `${keyPrefix}-b-${part}`, compactEventLinks)}
      </strong>,
    );
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    nodes.push(
      <span key={`${keyPrefix}-t-${part++}`}>{renderText(text.slice(lastIndex), `${keyPrefix}-tail`, compactEventLinks)}</span>,
    );
  }

  return nodes.length > 0 ? nodes : [renderText(text, keyPrefix, compactEventLinks)];
}

function isBulletLine(line: string) {
  return /^\s*[*•-]\s+/.test(line);
}

function stripBulletPrefix(line: string) {
  return line.replace(/^\s*[*•-]\s+/, "");
}

/**
 * Render Rogue / Scout / Taco copy with bold + bullet breaks for chat bubbles.
 */
export function RogueMarkdownText({
  text,
  className = "",
  compactEventLinks = false,
}: {
  text: string;
  className?: string;
  compactEventLinks?: boolean;
}) {
  // Safety net: never paint raw guru_card tokens even if upstream missed them.
  const normalized = extractGuruCardsFromText(text)
    .text.replace(/\r\n/g, "\n")
    .trim();

  if (!normalized) return null;

  // Split on blank lines into short thought blocks; keep single \n as soft breaks.
  const blocks = normalized.split(/\n{2,}/);

  return (
    <div className={`rogue-md space-y-2 ${compactEventLinks ? "min-w-0 max-w-full text-[14px] [overflow-wrap:anywhere]" : ""} ${className}`.trim()}>
      {blocks.map((block, blockIdx) => {
        const lines = block.split("\n");
        const allBullets =
          lines.length > 0 && lines.every((line) => isBulletLine(line));

        if (allBullets) {
          return (
            <ul
              key={`block-${blockIdx}`}
              className="m-0 list-disc space-y-1.5 pl-4 leading-snug"
            >
              {lines.map((line, lineIdx) => (
                <li key={`li-${blockIdx}-${lineIdx}`} className="pl-0.5">
                  {renderInlineMarkdown(
                    stripBulletPrefix(line),
                    `${blockIdx}-${lineIdx}`,
                    compactEventLinks,
                  )}
                </li>
              ))}
            </ul>
          );
        }

        return (
          <p key={`block-${blockIdx}`} className="m-0 leading-snug">
            {lines.map((line, lineIdx) => (
              <span key={`line-${blockIdx}-${lineIdx}`}>
                {lineIdx > 0 ? <br /> : null}
                {isBulletLine(line) ? (
                  <>
                    <span aria-hidden="true">• </span>
                    {renderInlineMarkdown(
                      stripBulletPrefix(line),
                      `${blockIdx}-${lineIdx}`,
                    compactEventLinks,
                    )}
                  </>
                ) : (
                  renderInlineMarkdown(line, `${blockIdx}-${lineIdx}`, compactEventLinks)
                )}
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}
