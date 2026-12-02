"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { Precio } from "@/components/tienda/Precio";
import { Foto } from "@/components/ui/Foto";
import { Icono } from "@/components/ui/Icono";
import type { ProductoPublico } from "@/lib/tipos";
import { CampoPersonalizacion, Disponibilidad, SelectorCantidad, SelectorOpciones, useCompra } from "./compra";

/**
 * Vista rápida desde el catálogo: elegir variante, cantidad y personalización sin entrar a la ficha.
 * Usa la misma lógica de compra que la ficha. Se carga recién cuando alguien la abre (no pesa en el catálogo).
 */
export function VistaRapida({ p, alCerrar }: { p: ProductoPublico; alCerrar: () => void }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const compra = useCompra(p, { alAgregar: () => dialogo.current?.close() });
  const { variante, disponible, pendiente, agregar, mensaje, indiceFoto } = compra;
  const imagen = p.imagenes[indiceFoto] ?? p.imagenes[0];

  useEffect(() => {
    dialogo.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialogo}
      aria-labelledby={`vr-${p.id}`}
      onClose={alCerrar}
      onClick={(e) => e.target === dialogo.current && dialogo.current.close()}
      className="hoja hoja-centrada m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-hidden rounded-t-[1.75rem] bg-fondo p-0 text-tinta shadow-fuerte backdrop:bg-black/45 lg:m-auto lg:max-h-[86dvh] lg:w-[min(58rem,92vw)] lg:rounded-[1.75rem]"
    >
      <div className="grid max-h-[92dvh] overflow-y-auto lg:max-h-[86dvh] lg:grid-cols-[1fr_1.1fr]">
        <div className="relative h-64 bg-superficie-2 sm:h-80 lg:h-auto lg:min-h-[34rem]">
          <Foto src={imagen?.url} alt={imagen?.alt ?? p.nombre} sizes="(min-width: 1024px) 28rem, 100vw" />
          <button
            type="button"
            onClick={() => dialogo.current?.close()}
            className="absolute top-3 right-3 flex h-10 w-10 items-center justify-center rounded-full bg-superficie/90 shadow-suave backdrop-blur lg:hidden"
            aria-label="Cerrar"
          >
            <Icono nombre="cerrar" tamano={20} />
          </button>
        </div>

        <div className="space-y-5 p-5 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <h2 id={`vr-${p.id}`} className="titulo-display text-3xl sm:text-4xl">{p.nombre}</h2>
            <button type="button" onClick={() => dialogo.current?.close()} className="btn btn-fantasma btn-icono hidden shrink-0 lg:inline-flex" aria-label="Cerrar">
              <Icono nombre="cerrar" />
            </button>
          </div>
          {variante ? <Precio lista={variante.precio_lista} final={variante.precio_final} grande /> : <Precio lista={p.precio_lista} final={p.precio_final} grande desde />}
          {p.descripcion_corta && <p className="text-tinta-suave">{p.descripcion_corta}</p>}

          <SelectorOpciones compra={compra} />
          <Disponibilidad compra={compra} mostrarStock={false} />
          <CampoPersonalizacion compra={compra} id={`vr-personalizacion-${p.id}`} />

          <div className="flex flex-col gap-3 sm:flex-row">
            <SelectorCantidad compra={compra} className="sm:w-36" />
            <button type="button" onClick={agregar} disabled={!disponible || pendiente} className="btn btn-primario h-12 flex-1 text-base">
              <Icono nombre="bolsa" tamano={20} />
              {!variante ? "Elegí una opción" : !disponible ? "Agotado" : pendiente ? "Agregando…" : "Agregar al carrito"}
            </button>
          </div>
          {mensaje?.tipo === "error" && (
            <p role="alert" className="rounded-xl bg-peligro-suave px-4 py-3 text-sm text-peligro">{mensaje.texto}</p>
          )}

          <Link href={`/producto/${p.slug}`} className="inline-flex items-center gap-1 text-sm font-medium text-salvia hover:underline">
            Ver la ficha completa <Icono nombre="flecha_der" tamano={16} />
          </Link>
        </div>
      </div>
    </dialog>
  );
}
