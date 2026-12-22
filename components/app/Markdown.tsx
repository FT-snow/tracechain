import { Fragment, type ReactNode } from "react";

/** Renders the subset of markdown the report writer uses. Text only: no raw HTML, links or images. */
export default function Markdown({ text }: { text: string }) {
  const lines = text.replace(/\r/g, "").split("\n");
  const out: ReactNode[] = [];
  let i = 0;
  const take = (test: (l: string) => boolean) => {
    const got: string[] = [];
    while (i < lines.length && test(lines[i])) got.push(lines[i++]);
    return got;
  };
  while (i < lines.length) {
    const line = lines[i];
    const key = i;
    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (!line.trim()) {
      i++;
    } else if (heading) {
      const Tag = heading[1].length === 1 ? "h3" : "h4";
      out.push(<Tag key={key}>{inline(heading[2])}</Tag>);
      i++;
    } else if (/^\s*([-*_])\1{2,}\s*$/.test(line)) {
      out.push(<hr key={key} />);
      i++;
    } else if (/^\s*\|/.test(line)) {
      const rows = take((l) => /^\s*\|/.test(l))
        .filter((l) => !/^\s*\|[\s:|-]+\|?\s*$/.test(l))
        .map((l) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim()));
      const [head, ...body] = rows;
      if (!head) continue;
      out.push(
        <div key={key} className="report-table" tabIndex={0} role="region" aria-label="Report table">
          <table>
            <thead>
              <tr>{head.map((c, n) => <th key={n} scope="col">{inline(c)}</th>)}</tr>
            </thead>
            <tbody>
              {body.map((r, n) => (
                <tr key={n}>{r.map((c, m) => <td key={m}>{inline(c)}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    } else if (/^\s*([-*•]|\d+[.)])\s+/.test(line)) {
      const ordered = /^\s*\d/.test(line);
      const kind = ordered ? /^\s*\d+[.)]\s+/ : /^\s*[-*•]\s+/;
      const start = ordered ? parseInt(line.trim(), 10) : undefined;
      const items = take((l) => kind.test(l)).map((l, n) => <li key={n}>{inline(l.replace(kind, ""))}</li>);
      out.push(ordered ? <ol key={key} start={start}>{items}</ol> : <ul key={key}>{items}</ul>);
    } else {
      const para = take((l) => !!l.trim() && !/^(#{1,6}\s|\s*\||\s*([-*•]|\d+[.)])\s|\s*([-*_])\3{2,}\s*$)/.test(l));
      out.push(
        <p key={key}>
          {para.map((l, n) => (
            <Fragment key={n}>
              {n > 0 && <br />}
              {inline(l.trim())}
            </Fragment>
          ))}
        </p>
      );
    }
  }
  return <div className="report">{out}</div>;
}

function inline(text: string): ReactNode[] {
  return text
    .split(/(\*\*[^*]+\*\*|`[^`]+`|<br\s*\/?>)/g)
    .filter(Boolean)
    .map((part, i) => {
      if (part.startsWith("**") && part.length > 4) return <strong key={i}>{part.slice(2, -2)}</strong>;
      if (part.startsWith("`") && part.length > 2) return <code key={i}>{part.slice(1, -1)}</code>;
      if (/^<br/.test(part)) return <br key={i} />;
      return part;
    });
}
