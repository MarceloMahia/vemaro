import Link from "next/link";
import { Fragment, type ReactNode } from "react";

/**
 * Markdown mínimo y seguro para los textos que se editan en el panel:
 * títulos (##, ###), párrafos, listas (- y 1.), **negrita**, *cursiva* y [enlaces](url).
 * Arma elementos de React (nunca HTML crudo): un texto con <script> se muestra como texto.
 */
export function Markdown({ texto, className = "prosa" }: { texto: string | null | undefined; className?: string }) {
  if (!texto) return null;
  const bloques = texto.replace(/\r\n/g, "\n").split(/\n{2,}/);
  return (
    <div className={className}>
      {bloques.map((bloque, i) => {
        const b = bloque.trim();
        if (!b) return null;
        if (b.startsWith("### ")) return <h3 key={i}>{enLinea(b.slice(4))}</h3>;
        if (b.startsWith("## ")) return <h2 key={i}>{enLinea(b.slice(3))}</h2>;
        if (b.startsWith("# ")) return <h2 key={i}>{enLinea(b.slice(2))}</h2>;
        const lineas = b.split("\n");
        if (lineas.every((l) => /^\s*[-*•]\s+/.test(l))) {
          return (
            <ul key={i}>
              {lineas.map((l, j) => (
                <li key={j}>{enLinea(l.replace(/^\s*[-*•]\s+/, ""))}</li>
              ))}
            </ul>
          );
        }
        if (lineas.every((l) => /^\s*\d+[.)]\s+/.test(l))) {
          return (
            <ol key={i}>
              {lineas.map((l, j) => (
                <li key={j}>{enLinea(l.replace(/^\s*\d+[.)]\s+/, ""))}</li>
              ))}
            </ol>
          );
        }
        return (
          <p key={i}>
            {lineas.map((l, j) => (
              <Fragment key={j}>
                {j > 0 && <br />}
                {enLinea(l)}
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}

function urlSegura(url: string): string | null {
  const u = url.trim();
  if (u.startsWith("/") && !u.startsWith("//")) return u;
  if (/^https:\/\//i.test(u) || /^mailto:/i.test(u)) return u;
  return null;
}

function enLinea(texto: string): ReactNode[] {
  const salida: ReactNode[] = [];
  const patron = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*/g;
  let ultimo = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = patron.exec(texto))) {
    if (m.index > ultimo) salida.push(texto.slice(ultimo, m.index));
    if (m[1] !== undefined) {
      const url = urlSegura(m[2]);
      if (!url) salida.push(m[1]);
      else if (url.startsWith("/")) salida.push(<Link key={k++} href={url}>{m[1]}</Link>);
      else salida.push(<a key={k++} href={url} target="_blank" rel="noopener noreferrer">{m[1]}</a>);
    } else if (m[3] !== undefined) {
      salida.push(<strong key={k++}>{m[3]}</strong>);
    } else if (m[4] !== undefined) {
      salida.push(<em key={k++}>{m[4]}</em>);
    }
    ultimo = patron.lastIndex;
  }
  if (ultimo < texto.length) salida.push(texto.slice(ultimo));
  return salida;
}
