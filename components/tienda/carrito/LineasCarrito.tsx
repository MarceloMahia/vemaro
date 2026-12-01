"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { cambiarCantidad } from "@/app/(tienda)/acciones";
import { Foto } from "@/components/ui/Foto";
import { Icono } from "@/components/ui/Icono";
import { moneda } from "@/lib/formato";
import type { ItemCarrito } from "@/lib/tipos";

export function LineasCarrito({ items }: { items: ItemCarrito[] }) {
  const [pendiente, iniciar] = useTransition();
  const [enCurso, setEnCurso] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const cambiar = (id: string, cantidad: number) => {
    setEnCurso(id);
    setError(null);
    iniciar(async () => {
      const r = await cambiarCantidad(id, cantidad);
      if (!r.ok) setError(r.error ?? "No pudimos actualizar el carrito.");
      setEnCurso(null);
    });
  };

  return (
    <div>
      {error && <p role="alert" className="mb-4 rounded-xl bg-peligro-suave px-4 py-3 text-sm text-peligro">{error}</p>}
      <ul className="divide-y divide-linea border-y border-linea">
        {items.map((it) => {
          const ocupado = pendiente && enCurso === it.id;
          return (
            <li key={it.id} className={`flex gap-4 py-5 transition ${ocupado ? "opacity-60" : ""}`} aria-busy={ocupado}>
              <Link href={`/producto/${it.slug}`} className="relative h-28 w-24 shrink-0 overflow-hidden rounded-xl bg-superficie-2 sm:h-32 sm:w-28">
                <Foto src={it.imagen} alt={it.producto} sizes="112px" />
              </Link>
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link href={`/producto/${it.slug}`} className="font-display text-xl leading-tight hover:text-salvia">{it.producto}</Link>
                    {it.variante && <p className="text-sm text-tinta-suave">{it.variante}</p>}
                    {it.personalizacion && <p className="mt-1 text-sm"><span className="text-tinta-suave">Personalización:</span> {it.personalizacion}</p>}
                  </div>
                  <p className="shrink-0 text-right font-medium tabular-nums">{moneda(it.subtotal)}</p>
                </div>
                <p className="mt-1 text-sm text-tinta-suave tabular-nums">
                  {moneda(it.precio_unitario)} c/u
                  {it.precio_unitario < it.precio_lista && <s className="ml-2">{moneda(it.precio_lista)}</s>}
                  {it.promocion && <span className="ml-2 text-arcilla-texto">{it.promocion}</span>}
                </p>
                {it.a_fabricar > 0 && (
                  <p className="mt-1 text-xs text-info">
                    {it.a_fabricar === it.cantidad ? "Se hace por encargo" : `${it.a_fabricar} se hacen por encargo`}
                    {it.dias_elaboracion ? ` (${it.dias_elaboracion} días)` : ""}
                  </p>
                )}
                {it.problema && (
                  <p className="mt-1 text-sm text-peligro" role="alert">
                    {it.problema === "no_disponible" ? "Ya no está disponible: quitalo para continuar." : `Solo quedan ${it.maximo}: ajustá la cantidad.`}
                  </p>
                )}
                <div className="mt-auto flex items-center justify-between pt-3">
                  <div className="flex h-10 items-center rounded-full border border-linea bg-superficie" role="group" aria-label={`Cantidad de ${it.producto}`}>
                    <button type="button" className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-tinta/5 disabled:opacity-30" disabled={pendiente || it.cantidad <= 1} onClick={() => cambiar(it.id, it.cantidad - 1)} aria-label="Restar uno">
                      <Icono nombre="menos" tamano={16} />
                    </button>
                    <span className="w-8 text-center text-sm tabular-nums">{it.cantidad}</span>
                    <button type="button" className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-tinta/5 disabled:opacity-30" disabled={pendiente || it.cantidad >= it.maximo} onClick={() => cambiar(it.id, it.cantidad + 1)} aria-label="Sumar uno">
                      <Icono nombre="mas" tamano={16} />
                    </button>
                  </div>
                  <button type="button" className="inline-flex items-center gap-1 text-sm text-tinta-suave hover:text-peligro" disabled={pendiente} onClick={() => cambiar(it.id, 0)}>
                    <Icono nombre="borrar" tamano={16} /> Quitar
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
