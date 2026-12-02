"use client";

import dynamic from "next/dynamic";
import { useState, useTransition } from "react";
import { agregarRapido } from "@/app/(tienda)/acciones";
import { Icono } from "@/components/ui/Icono";
import { abrirCarritoLateral } from "@/lib/carrito-lateral";
import type { ProductoPublico } from "@/lib/tipos";

// La vista rápida se descarga recién la primera vez que hace falta
const VistaRapida = dynamic(() => import("./producto/VistaRapida").then((m) => m.VistaRapida), { ssr: false });

/**
 * «Agregar» desde la tarjeta: con una sola opción agrega directo y abre el mini carrito; con variantes o
 * personalización obligatoria abre la vista rápida. Va encima de la foto (fuera del enlace de la tarjeta).
 */
export function BotonAgregarRapido({ slug, nombre, conOpciones }: { slug: string; nombre: string; conOpciones: boolean }) {
  const [pendiente, iniciar] = useTransition();
  const [producto, setProducto] = useState<ProductoPublico | null>(null);
  const [error, setError] = useState<string | null>(null);

  const elegir = () =>
    iniciar(async () => {
      setError(null);
      const r = await agregarRapido(slug);
      if (r.tipo === "agregado") abrirCarritoLateral(r.carrito, r.varianteId);
      else if (r.tipo === "opciones") setProducto(r.producto);
      else setError(r.error);
    });

  const texto = conOpciones ? "Elegir" : "Agregar";
  return (
    <>
      <button
        type="button"
        onClick={elegir}
        disabled={pendiente}
        aria-label={conOpciones ? `Elegir opciones de ${nombre}` : `Agregar ${nombre} al carrito`}
        className="absolute right-3 bottom-3 z-10 flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-full bg-superficie/95 px-2.5 text-sm font-medium text-tinta shadow-suave backdrop-blur transition hover:bg-salvia hover:text-sobre-salvia focus-visible:bg-salvia focus-visible:text-sobre-salvia disabled:opacity-70"
      >
        {pendiente ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden="true" /> : <Icono nombre="bolsa" tamano={18} />}
        <span aria-hidden="true" className="max-w-0 overflow-hidden whitespace-nowrap transition-[max-width] duration-300 group-hover:max-w-20 group-focus-within:max-w-20">
          {texto}
        </span>
      </button>
      {error && (
        <p role="status" className="absolute inset-x-3 bottom-16 z-10 rounded-xl bg-superficie px-3 py-2 text-center text-xs text-peligro shadow-suave">
          {error}
        </p>
      )}
      {producto && <VistaRapida p={producto} alCerrar={() => setProducto(null)} />}
    </>
  );
}
