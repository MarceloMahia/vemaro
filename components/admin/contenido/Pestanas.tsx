"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const PESTANAS = [
  { href: "/admin/contenido", nombre: "Portada y textos" },
  { href: "/admin/contenido/banners", nombre: "Banners" },
  { href: "/admin/contenido/galeria", nombre: "Galería" },
  { href: "/admin/contenido/testimonios", nombre: "Testimonios" },
  { href: "/admin/contenido/preguntas", nombre: "Preguntas frecuentes" },
  { href: "/admin/contenido/paginas", nombre: "Páginas y políticas" },
];

export function PestanasContenido() {
  const ruta = usePathname();
  return (
    <nav aria-label="Secciones de contenido" className="mb-6 overflow-x-auto border-b border-linea">
      <ul className="flex gap-1">
        {PESTANAS.map((p) => {
          const activa = p.href === "/admin/contenido" ? ruta === p.href : ruta.startsWith(p.href);
          return (
            <li key={p.href}>
              <Link href={p.href} aria-current={activa ? "page" : undefined} className={`block border-b-2 px-3 py-2.5 text-sm whitespace-nowrap ${activa ? "border-salvia font-medium text-tinta" : "border-transparent text-tinta-suave hover:text-tinta"}`}>{p.nombre}</Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
