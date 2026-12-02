"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Icono } from "@/components/ui/Icono";
import type { GrupoMenu } from "@/lib/auth/permisos";

/** Barra lateral del panel: fija en escritorio, desplegable en celulares. */
export function MenuPanel({ grupos, nombreTienda, pendientes }: { grupos: GrupoMenu[]; nombreTienda: string; pendientes: Record<string, number> }) {
  const ruta = usePathname();
  const [abierto, setAbierto] = useState(false);

  const contenido = (
    <nav aria-label="Panel" className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-linea px-5">
        <Link href="/admin" className="flex items-center gap-2.5">
          <Image src="/marca/logo.png" alt="" width={32} height={32} sizes="32px" className="h-8 w-8 rounded-full ring-1 ring-linea" />
          <span className="font-display text-xl tracking-[0.2em] uppercase">{nombreTienda}</span>
        </Link>
        <button type="button" className="btn btn-fantasma btn-icono lg:hidden" onClick={() => setAbierto(false)} aria-label="Cerrar menú">
          <Icono nombre="cerrar" />
        </button>
      </div>
      <div className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        {grupos.map((g) => (
          <div key={g.nombre}>
            <p className="mb-1.5 px-3 text-[0.68rem] font-medium tracking-[0.18em] text-tinta-suave uppercase">{g.nombre}</p>
            <ul className="space-y-0.5">
              {g.items.map((i) => {
                const activo = i.exacto ? ruta === i.href : ruta === i.href || ruta.startsWith(`${i.href}/`);
                const n = pendientes[i.href] ?? 0;
                return (
                  <li key={i.href}>
                    <Link
                      href={i.href}
                      aria-current={activo ? "page" : undefined}
                      className={`flex items-center gap-3 rounded-lg px-3 py-2 text-[0.92rem] transition ${activo ? "bg-salvia text-sobre-salvia" : "text-tinta hover:bg-superficie-2"}`}
                    >
                      <Icono nombre={i.icono} tamano={18} />
                      <span className="flex-1">{i.nombre}</span>
                      {n > 0 && (
                        <span className={`rounded-full px-1.5 text-xs font-semibold ${activo ? "bg-white/20" : "bg-arcilla text-sobre-arcilla"}`}>{n}</span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-linea p-3">
        <Link href="/" target="_blank" className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-tinta-suave hover:bg-superficie-2">
          <Icono nombre="tienda" tamano={18} /> Ver la tienda <Icono nombre="externo" tamano={14} className="ml-auto" />
        </Link>
      </div>
    </nav>
  );

  return (
    <>
      <button type="button" className="btn btn-fantasma btn-icono lg:hidden" onClick={() => setAbierto(true)} aria-label="Abrir menú" aria-expanded={abierto}>
        <Icono nombre="menu" />
      </button>
      <div className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-linea bg-superficie lg:block">{contenido}</div>
      {abierto && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setAbierto(false)} aria-hidden="true" />
          <div className="absolute inset-y-0 left-0 w-72 bg-superficie shadow-fuerte" onClick={(e) => (e.target as HTMLElement).closest("a") && setAbierto(false)}>{contenido}</div>
        </div>
      )}
    </>
  );
}
