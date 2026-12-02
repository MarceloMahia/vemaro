"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icono } from "@/components/ui/Icono";
import type { NodoCategoria } from "@/lib/categorias";
import { Brillo } from "./Adornos";
import { SelectorTema } from "./SelectorTema";

/** Menú lateral para celulares: un solo manejador, cierre con Escape, foco atrapado en el panel. */
export function MenuMovil({
  categorias,
  paginas,
}: {
  categorias: NodoCategoria[];
  paginas: { href: string; nombre: string }[];
}) {
  const [abierto, setAbierto] = useState(false);
  const panel = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = panel.current;
    if (!d) return;
    if (abierto && !d.open) d.showModal();
    if (!abierto && d.open) d.close();
  }, [abierto]);

  return (
    <>
      <button
        type="button"
        className="btn btn-fantasma btn-icono lg:hidden"
        aria-label="Abrir menú"
        aria-expanded={abierto}
        aria-controls="menu-movil"
        onClick={() => setAbierto(true)}
      >
        <Icono nombre="menu" />
      </button>
      <dialog
        id="menu-movil"
        ref={panel}
        onClose={() => setAbierto(false)}
        onClick={(e) => {
          // Fuera del panel o al elegir un enlace: se cierra
          if (e.target === panel.current || (e.target as HTMLElement).closest("a")) setAbierto(false);
        }}
        onSubmit={() => setAbierto(false)}
        className="m-0 h-dvh max-h-none w-[min(22rem,88vw)] max-w-none bg-fondo p-0 text-tinta backdrop:bg-black/40 open:animate-[aparecer_0.25s_ease]"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-linea px-5 py-4">
            <span className="etiqueta flex items-center gap-2"><Brillo className="h-3 w-3 text-arcilla" /> Menú</span>
            <button type="button" className="btn btn-fantasma btn-icono" aria-label="Cerrar menú" onClick={() => setAbierto(false)}>
              <Icono nombre="cerrar" />
            </button>
          </div>
          <form action="/productos" className="border-b border-linea px-5 py-4" role="search">
            <label htmlFor="buscar-movil" className="sr-only">Buscar productos</label>
            <div className="relative">
              <input id="buscar-movil" name="q" type="search" placeholder="Buscar velas, yeso, regalos…" className="campo pl-10" />
              <Icono nombre="buscar" tamano={18} className="absolute top-1/2 left-3.5 -translate-y-1/2 text-tinta-suave" />
            </div>
          </form>
          <nav className="flex-1 overflow-y-auto px-5 py-4" aria-label="Categorías">
            <Link href="/productos" className="block py-2.5 font-display text-2xl">Toda la tienda</Link>
            {categorias.map((c) => (
              <details key={c.id} className="group border-t border-linea/70">
                <summary className="flex cursor-pointer list-none items-center justify-between py-3 font-display text-2xl">
                  {c.nombre}
                  <Icono nombre="abajo" tamano={18} className="transition group-open:rotate-180" />
                </summary>
                <ul className="pb-3 pl-1">
                  <li>
                    <Link href={`/categoria/${c.slug}`} className="block py-1.5 text-tinta-suave">Ver todo</Link>
                  </li>
                  {c.hijas.map((h) => (
                    <li key={h.id}>
                      <Link href={`/categoria/${h.slug}`} className="block py-1.5">{h.nombre}</Link>
                    </li>
                  ))}
                </ul>
              </details>
            ))}
            <ul className="mt-4 border-t border-linea pt-4">
              {paginas.map((p) => (
                <li key={p.href}>
                  <Link href={p.href} className="block py-2 text-tinta-suave hover:text-tinta">{p.nombre}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="flex items-center justify-between border-t border-linea px-5 py-3">
            <span className="text-sm text-tinta-suave">Modo día / noche</span>
            <SelectorTema />
          </div>
        </div>
      </dialog>
    </>
  );
}
