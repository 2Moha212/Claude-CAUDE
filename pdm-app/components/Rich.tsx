import { Fragment } from "react";

/** Mise en forme légère des réponses : listes à puces et **gras**. */
export default function Rich({ text }: { text: string }) {
  const bold = (line: string) =>
    line.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
      part.startsWith("**") && part.endsWith("**") ? <b key={i}>{part.slice(2, -2)}</b> : <Fragment key={i}>{part.replace(/^#+\s*/, "")}</Fragment>,
    );
  const lines = text.split("\n").filter((l, i, a) => l.trim() || (i > 0 && a[i - 1].trim()));
  return (
    <div className="space-y-1">
      {lines.map((l, i) => {
        const m = l.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)/);
        if (m)
          return (
            <p key={i} className="flex gap-1.5 pl-1">
              <span className="text-accent">•</span>
              <span>{bold(m[1])}</span>
            </p>
          );
        return l.trim() ? <p key={i}>{bold(l)}</p> : <div key={i} className="h-1" />;
      })}
    </div>
  );
}

