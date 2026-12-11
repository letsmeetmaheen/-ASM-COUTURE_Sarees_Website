/** Tiny, safe Markdown-lite renderer: paragraphs, ## / ### headings, - lists, **bold**. No raw HTML. */
function inline(s: string) {
  return s.split(/(\*\*[^*]+\*\*)/g).map((p, i) => (p.startsWith("**") ? <strong key={i}>{p.slice(2, -2)}</strong> : p));
}
export function Markdown({ text }: { text: string }) {
  return (
    <div className="prose-asme">
      {text.split(/\n{2,}/).map((b, i) => {
        if (b.startsWith("### ")) return <h3 key={i} className="mb-3 mt-8 font-serif text-2xl text-burgundy">{b.slice(4)}</h3>;
        if (b.startsWith("## ")) return <h2 key={i}>{b.slice(3)}</h2>;
        if (b.split("\n").every((l) => l.startsWith("- "))) return <ul key={i} className="mb-5 list-disc space-y-1 pl-6 text-espresso-soft">{b.split("\n").map((l, j) => <li key={j}>{inline(l.slice(2))}</li>)}</ul>;
        return <p key={i}>{inline(b)}</p>;
      })}
    </div>
  );
}
