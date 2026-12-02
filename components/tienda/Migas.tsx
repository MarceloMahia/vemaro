import Link from "next/link";
import { ldMigas } from "@/lib/seo";
import { Icono } from "@/components/ui/Icono";
import { JsonLd } from "./JsonLd";

/** Migas de pan visibles + datos estructurados BreadcrumbList. */
export function Migas({ items }: { items: { nombre: string; href: string }[] }) {
  const todas = [{ nombre: "Inicio", href: "/" }, ...items];
  return (
    <>
      <nav aria-label="Ubicación" className="text-sm text-tinta-suave">
        <ol className="flex flex-wrap items-center gap-1">
          {todas.map((it, i) => (
            <li key={it.href} className="flex items-center gap-1">
              {i > 0 && <Icono nombre="derecha" tamano={14} className="opacity-50" />}
              {i === todas.length - 1 ? (
                <span aria-current="page" className="text-tinta">{it.nombre}</span>
              ) : (
                <Link href={it.href} className="hover:text-tinta">{it.nombre}</Link>
              )}
            </li>
          ))}
        </ol>
      </nav>
      <JsonLd datos={ldMigas(todas)} />
    </>
  );
}
