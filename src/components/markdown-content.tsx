import * as React from "react";

/**
 * Safe lightweight Markdown renderer (no dangerouslySetInnerHTML).
 * Supports headings (##, ###), bullet lists (- / *), bold (**text**), and paragraphs.
 */
function renderInlineBold(text: string, keyPrefix: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={`${keyPrefix}-${idx}`} className="font-semibold text-foreground">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={`${keyPrefix}-${idx}`}>{part}</React.Fragment>;
  });
}

export function MarkdownContent({ content }: { content: string }) {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = (key: string) => {
    if (listItems.length > 0) {
      blocks.push(
        <ul key={key} className="my-4 space-y-2 pl-5 list-disc text-muted-foreground marker:text-primary">
          {listItems.map((item, i) => (
            <li key={`${key}-li-${i}`} className="leading-relaxed">
              {renderInlineBold(item, `${key}-li-${i}`)}
            </li>
          ))}
        </ul>
      );
      listItems = [];
    }
  };

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(`list-${index}`);
      return;
    }

    if (line.startsWith("### ")) {
      flushList(`list-${index}`);
      blocks.push(
        <h3
          key={`h3-${index}`}
          className="font-display mt-6 mb-2 text-lg font-semibold text-foreground tracking-tight"
        >
          {line.slice(4)}
        </h3>
      );
      return;
    }

    if (line.startsWith("## ")) {
      flushList(`list-${index}`);
      blocks.push(
        <h2
          key={`h2-${index}`}
          className="font-display mt-8 mb-3 text-xl font-bold text-foreground tracking-tight"
        >
          {line.slice(3)}
        </h2>
      );
      return;
    }

    if (line.startsWith("- ") || line.startsWith("* ")) {
      listItems.push(line.slice(2));
      return;
    }

    flushList(`list-${index}`);
    blocks.push(
      <p key={`p-${index}`} className="my-3 text-[15px] leading-7 text-muted-foreground">
        {renderInlineBold(line, `p-${index}`)}
      </p>
    );
  });

  flushList("list-end");

  return <div className="w-full min-w-0 space-y-1 break-words [overflow-wrap:anywhere] whitespace-normal">{blocks}</div>;
}
