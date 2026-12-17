import React from 'react';

function renderInline(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={`b_${match.index}`} className="font-semibold text-white">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={`c_${match.index}`}
          className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[0.85em] text-emerald-300"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (match[2] && match[3]) {
      nodes.push(
        <a
          key={`a_${match.index}`}
          href={match[3]}
          target="_blank"
          rel="noopener noreferrer"
          className="text-emerald-400 underline decoration-emerald-500/40 underline-offset-2 hover:text-emerald-300"
        >
          {match[2]}
        </a>
      );
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

export function MarkdownRenderer({ content }: { content: string }) {
  const lines = content.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trimEnd();

    if (!line.trim()) {
      i += 1;
      continue;
    }

    if (line.startsWith('### ')) {
      blocks.push(
        <h4
          key={`h3_${i}`}
          className="mt-3 mb-1.5 text-sm font-semibold tracking-tight text-emerald-300"
        >
          {renderInline(line.slice(4))}
        </h4>
      );
      i += 1;
      continue;
    }

    if (line.startsWith('## ')) {
      blocks.push(
        <h3
          key={`h2_${i}`}
          className="mt-3.5 mb-1.5 text-base font-semibold tracking-tight text-white"
        >
          {renderInline(line.slice(3))}
        </h3>
      );
      i += 1;
      continue;
    }

    if (line.startsWith('# ')) {
      blocks.push(
        <h2
          key={`h1_${i}`}
          className="mt-4 mb-2 text-base font-bold tracking-tight text-white"
        >
          {renderInline(line.slice(2))}
        </h2>
      );
      i += 1;
      continue;
    }

    if (/^[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
        i += 1;
      }
      blocks.push(
        <ul key={`ul_${i}`} className="my-2 space-y-1.5 pl-4 text-[#D9E0DC]">
          {items.map((item, idx) => (
            <li key={idx} className="list-disc marker:text-emerald-400">
              {renderInline(item)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      blocks.push(
        <ol key={`ol_${i}`} className="my-2 space-y-1.5 pl-5 text-[#D9E0DC]">
          {items.map((item, idx) => (
            <li key={idx} className="list-decimal marker:font-mono marker:text-emerald-400">
              {renderInline(item)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    const paragraphLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^#{1,3}\s+/.test(lines[i]) &&
      !/^[-*]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim())
    ) {
      paragraphLines.push(lines[i].trim());
      i += 1;
    }

    blocks.push(
      <p key={`p_${i}`} className="my-1.5 leading-relaxed text-[#E3E8E5]">
        {renderInline(paragraphLines.join(' '))}
      </p>
    );
  }

  return <div className="space-y-1 text-[14px] leading-relaxed">{blocks}</div>;
}
