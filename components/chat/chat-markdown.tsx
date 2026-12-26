import { Fragment, type ReactNode } from "react";
import Link from "next/link";

// Tiny, safe renderer: paragraphs, lists, **bold** and links to job pages.
// It builds React elements only (no HTML string), so nothing from the model can inject markup.
function renderInline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|\/jobs\/[a-z0-9]+(?:-[a-z0-9]+)*)/g).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <strong key={index} className="font-semibold">{renderInline(part.slice(2, -2))}</strong>;
    }
    if (part.startsWith("/jobs/")) {
      return <Link key={index} href={part} className="font-medium text-primary underline underline-offset-2">View job</Link>;
    }
    return <Fragment key={index}>{part}</Fragment>;
  });
}

type Block = { type: "p"; text: string } | { type: "ul" | "ol"; items: string[] };

function toBlocks(content: string): Block[] {
  const blocks: Block[] = [];
  for (const raw of content.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const bullet = line.match(/^[-*•]\s+(.*)$/);
    const numbered = line.match(/^\d+[.)]\s+(.*)$/);
    const kind = bullet ? "ul" : numbered ? "ol" : null;
    const last = blocks[blocks.length - 1];
    if (!kind) blocks.push({ type: "p", text: line });
    else {
      const text = (bullet ?? numbered)?.[1] ?? "";
      if (last && last.type === kind) last.items.push(text);
      else blocks.push({ type: kind, items: [text] });
    }
  }
  return blocks;
}

export function ChatMarkdown({ content }: { content: string }) {
  return (
    <div className="space-y-2 break-words">
      {toBlocks(content).map((block, index) => {
        if (block.type === "p") return <p key={index}>{renderInline(block.text)}</p>;
        const List = block.type;
        return (
          <List key={index} className={`space-y-1 pl-5 ${block.type === "ul" ? "list-disc" : "list-decimal"}`}>
            {block.items.map((item, itemIndex) => <li key={itemIndex}>{renderInline(item)}</li>)}
          </List>
        );
      })}
    </div>
  );
}
