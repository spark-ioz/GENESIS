import type { ReactNode } from 'react';

// A small, safe markdown renderer for the assistant's answers: it builds React elements (never raw HTML).
// Supports headings, bold/italic, inline code, code blocks, lists, quotes, simple tables, rules and http(s) links.

function inline(s: string, key: string): ReactNode[] {
  const out: ReactNode[] = []; let i = 0, n = 0;
  const re = /(`[^`\n]+`)|(\*\*[^*\n]+\*\*)|(__[^_\n]+__)|(\[[^\]\n]+\]\((https?:\/\/[^)\s]+)\))|(\*[^*\n]+\*)|(\b_[^_\n]+_\b)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    if (m.index > i) out.push(s.slice(i, m.index));
    const t = m[0]; const k = `${key}-${n++}`;
    if (m[1]) out.push(<code key={k}>{t.slice(1, -1)}</code>);
    else if (m[2] || m[3]) out.push(<strong key={k}>{inline(t.slice(2, -2), k)}</strong>);
    else if (m[4]) { const mm = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(t)!; out.push(<a key={k} href={mm[2]} target="_blank" rel="noreferrer noopener">{mm[1]}</a>); }
    else out.push(<em key={k}>{inline(t.slice(1, -1), k)}</em>);
    i = m.index + t.length;
  }
  if (i < s.length) out.push(s.slice(i));
  return out;
}

const cells = (l: string) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());

export function Markdown({ text }: { text: string }) {
  const lines = text.replace(/\r/g, '').split('\n'); const out: ReactNode[] = []; let i = 0, k = 0;
  const key = () => `b${k++}`;
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    if (/^```/.test(l)) { const code: string[] = []; i++; while (i < lines.length && !/^```/.test(lines[i])) code.push(lines[i++]); i++; out.push(<pre key={key()}><code>{code.join('\n')}</code></pre>); continue; }
    const h = /^(#{1,4})\s+(.*)$/.exec(l);
    if (h) { const lv = Math.min(4, h[1].length) + 1; const Tag = (`h${lv}`) as 'h2'; out.push(<Tag key={key()}>{inline(h[2], `h${k}`)}</Tag>); i++; continue; }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(l)) { out.push(<hr key={key()} />); i++; continue; }
    if (/^>\s?/.test(l)) { const q: string[] = []; while (i < lines.length && /^>\s?/.test(lines[i])) q.push(lines[i++].replace(/^>\s?/, '')); out.push(<blockquote key={key()}>{inline(q.join(' '), `q${k}`)}</blockquote>); continue; }
    if (l.includes('|') && i + 1 < lines.length && /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(lines[i + 1])) {
      const head = cells(l); i += 2; const rows: string[][] = [];
      while (i < lines.length && lines[i].includes('|') && lines[i].trim()) rows.push(cells(lines[i++]));
      out.push(<div className="cxtbl" key={key()}><table><thead><tr>{head.map((c, j) => <th key={j}>{inline(c, `th${k}${j}`)}</th>)}</tr></thead><tbody>{rows.map((r, a) => <tr key={a}>{r.map((c, j) => <td key={j}>{inline(c, `td${k}${a}${j}`)}</td>)}</tr>)}</tbody></table></div>); continue;
    }
    const ul = /^(\s*)([-*•])\s+/.exec(l), ol = /^(\s*)\d+[.)]\s+/.exec(l);
    if (ul || ol) {
      const items: string[] = []; const re = ul ? /^\s*[-*•]\s+/ : /^\s*\d+[.)]\s+/;
      while (i < lines.length) {
        if (re.test(lines[i])) items.push(lines[i++].replace(re, ''));
        else if (/^\s{2,}\S/.test(lines[i]) && items.length) items[items.length - 1] += ' ' + lines[i++].trim();   // wrapped item or nested text
        else break;
      }
      const li = items.map((t, j) => <li key={j}>{inline(t, `li${k}${j}`)}</li>);
      out.push(ul ? <ul key={key()}>{li}</ul> : <ol key={key()}>{li}</ol>); continue;
    }
    const p: string[] = [l]; i++;
    while (i < lines.length && lines[i].trim() && !/^(```|#{1,4}\s|>\s?|\s*[-*•]\s+|\s*\d+[.)]\s+)/.test(lines[i]) && !(lines[i].includes('|') && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1] ?? ''))) p.push(lines[i++]);
    out.push(<p key={key()}>{p.map((t, j) => <span key={j}>{j > 0 && <br />}{inline(t, `p${k}${j}`)}</span>)}</p>);
  }
  return <div className="cxmd">{out}</div>;
}
