import { Fragment, ReactNode } from 'react';
import { CodeBlock, CodeLanguage } from './CodeBlock';

interface MarkdownPreviewerProps {
  text: string;
}

const VALID_LANGS = new Set<string>(['sql', 'python', 'yaml', 'json', 'scala', 'bash']);

function normalizeLanguage(raw: string): CodeLanguage {
  const low = raw.trim().toLowerCase();
  if (low === 'py' || low === 'pyspark') return 'python';
  if (low === 'yml') return 'yaml';
  if (low === 'sh' || low === 'shell' || low === 'zsh') return 'bash';
  if (low === 'sparksql' || low === 'postgres') return 'sql';
  return VALID_LANGS.has(low) ? (low as CodeLanguage) : 'sql';
}

function renderHeading(level: number, content: string, key: number): ReactNode {
  const base = 'font-display font-bold text-[#1F2421] leading-snug';
  switch (level) {
    case 1:
      return <h1 key={key} className={`${base} text-[19px] pt-2 pb-1`}>{renderInline(content)}</h1>;
    case 2:
      return <h2 key={key} className={`${base} text-[17px] pt-2 pb-0.5`}>{renderInline(content)}</h2>;
    case 3:
      return <h3 key={key} className={`${base} text-[15px] pt-1.5`}>{renderInline(content)}</h3>;
    case 4:
      return <h4 key={key} className={`${base} text-[13.5px] pt-1`}>{renderInline(content)}</h4>;
    default:
      return <h5 key={key} className={`${base} text-[12.5px] uppercase tracking-wider text-[#525954] pt-1`}>{renderInline(content)}</h5>;
  }
}

function parseTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

/**
 * Safely renders full markdown using pure React elements (zero raw HTML injection).
 * Supports headings, fenced code blocks with copy button, tables, blockquotes,
 * bullet & numbered lists, horizontal rules, inline code, bold, italic, and safe https links.
 */
export function MarkdownPreviewer({ text }: MarkdownPreviewerProps) {
  if (!text) return null;

  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (trimmed === '') {
      i++;
      continue;
    }

    // Fenced code block (```lang)
    if (trimmed.startsWith('```')) {
      const langRaw = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++; // skip closing fence
      const rawSnippet = codeLines.join('\n');
      if (langRaw && !VALID_LANGS.has(langRaw.toLowerCase()) && normalizeLanguage(langRaw) === 'sql' && langRaw.toLowerCase() !== 'sql') {
        blocks.push(
          <div key={blocks.length} className="my-2 rounded-lg border-[1.5px] border-[#1F2421] bg-[#FFFFFF] overflow-hidden">
            <div className="px-3 py-1.5 bg-[#F3EFE6] border-b border-[#E2DBD0] font-mono text-[10px] font-semibold uppercase tracking-wider text-[#525954]">
              {langRaw}
            </div>
            <pre className="p-3 overflow-x-auto text-[11.5px] leading-[1.55] font-mono text-[#1F2421] bg-[#FFFEFB]">
              <code>{rawSnippet}</code>
            </pre>
          </div>
        );
      } else {
        blocks.push(
          <div key={blocks.length} className="my-2">
            <CodeBlock language={normalizeLanguage(langRaw)} snippet={rawSnippet} />
          </div>
        );
      }
      continue;
    }

    // Heading
    const headingMatch = trimmed.match(/^(#{1,6})\s+(.*)$/);
    if (headingMatch) {
      blocks.push(renderHeading(headingMatch[1].length, headingMatch[2], blocks.length));
      i++;
      continue;
    }

    // Horizontal rule
    if (/^(?:---|\*\*\*|___)$/.test(trimmed)) {
      blocks.push(<hr key={blocks.length} className="my-3 border-[#E2DBD0]" />);
      i++;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      blocks.push(
        <blockquote
          key={blocks.length}
          className="my-2 pl-3.5 pr-3 py-2 border-l-[3px] border-[#5B3A9B] bg-[#E9E1F8]/35 rounded-r-md text-[12.5px] leading-relaxed text-[#2F3531]"
        >
          {renderInline(quoteLines.join(' '))}
        </blockquote>
      );
      continue;
    }

    // Markdown table
    if (
      line.includes('|') &&
      i + 1 < lines.length &&
      /^\s*\|?[\s:-]+\|[\s|:-]+\|?\s*$/.test(lines[i + 1])
    ) {
      const headers = parseTableRow(line);
      i += 2; // skip header + separator
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim() !== '' && lines[i].includes('|')) {
        rows.push(parseTableRow(lines[i]));
        i++;
      }
      blocks.push(
        <div key={blocks.length} className="my-2 overflow-x-auto rounded-lg border-[1.5px] border-[#1F2421] bg-[#FFFFFF]">
          <table className="w-full text-left border-collapse text-[12px]">
            <thead>
              <tr className="bg-[#F3EFE6] border-b border-[#E2DBD0]">
                {headers.map((h, hIdx) => (
                  <th key={hIdx} className="px-3 py-2 font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#525954]">
                    {renderInline(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAE4D8]">
              {rows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-[#FAF8F3]">
                  {headers.map((_, cIdx) => (
                    <td key={cIdx} className="px-3 py-2 text-[#2F3531] align-top">
                      {renderInline(row[cIdx] ?? '')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Unordered list
    if (/^[-*+]\s+/.test(trimmed)) {
      const items: ReactNode[] = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        const itemText = lines[i].replace(/^\s*[-*+]\s+/, '').trim();
        items.push(
          <li key={items.length} className="flex items-start gap-2 text-[13px] text-[#2F3531] leading-relaxed">
            <span className="text-[#1E6B43] font-bold mt-0.5 shrink-0">•</span>
            <span className="min-w-0">{renderInline(itemText)}</span>
          </li>
        );
        i++;
      }
      blocks.push(<ul key={blocks.length} className="my-1.5 space-y-1 pl-1">{items}</ul>);
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: { num: string; text: string }[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        const match = lines[i].match(/^\s*(\d+)\.\s+(.*)$/);
        if (match) items.push({ num: match[1], text: match[2].trim() });
        i++;
      }
      blocks.push(
        <ol key={blocks.length} className="my-1.5 space-y-1.5 pl-1">
          {items.map((it, idx) => (
            <li key={idx} className="flex items-start gap-2 text-[13px] text-[#2F3531] leading-relaxed">
              <span className="font-mono text-[11px] font-semibold text-[#5B3A9B] bg-[#E9E1F8]/70 rounded px-1.5 py-0.5 shrink-0 mt-0.5">
                {it.num}
              </span>
              <span className="min-w-0">{renderInline(it.text)}</span>
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph
    const paraLines: string[] = [];
    while (i < lines.length) {
      const cur = lines[i];
      const ct = cur.trim();
      if (
        ct === '' ||
        ct.startsWith('```') ||
        /^(#{1,6})\s+/.test(ct) ||
        /^[-*+]\s+/.test(ct) ||
        /^\d+\.\s+/.test(ct) ||
        ct.startsWith('>') ||
        /^(?:---|\*\*\*|___)$/.test(ct) ||
        (cur.includes('|') && i + 1 < lines.length && /^\s*\|?[\s:-]+\|[\s|:-]+\|?\s*$/.test(lines[i + 1]))
      ) {
        break;
      }
      paraLines.push(ct);
      i++;
    }
    if (paraLines.length > 0) {
      blocks.push(
        <p key={blocks.length} className="text-[13px] leading-[1.65] text-[#2F3531] break-words">
          {renderInline(paraLines.join(' '))}
        </p>
      );
    }
  }

  return <div className="space-y-2">{blocks}</div>;
}

function renderInline(text: string): ReactNode {
  const parts = text.split(
    /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/g
  );

  return parts.map((part, idx) => {
    if (!part) return null;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[#1F2421]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1 py-0.5 rounded bg-[#F3EFE6] border border-[#E2DBD0] font-mono text-[0.86em] text-[#1F2421]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    const linkMatch = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
    if (linkMatch) {
      return (
        <a
          key={idx}
          href={linkMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#2B5B84] underline decoration-[#2B5B84]/50 hover:text-[#1E6B43]"
        >
          {linkMatch[1]}
        </a>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}
