"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { Foto } from "@/components/ui/Foto";
import { Icono } from "@/components/ui/Icono";
import type { DetalleCarrito } from "@/lib/carrito-lateral";
import { moneda } from "@/lib/formato";
import { EnvioGratis } from "./EnvioGratis";

/**
 * Panel del mini carrito (inspirado en los «drawer» de 21st.dev, hecho con <dialog> nativo y CSS, sin librerías).
 * Abajo en celulares, a la derecha en escritorio. Foco atrapado, cierre con Escape, tocando afuera o al elegir
 * un enlace. Se carga aparte (ver CarritoLateral): no pesa en la primera carga de ninguna página.
 */
export function PanelCarrito({ estado, umbral, alCerrar }: { estado: DetalleCarrito; umbral: number | null; alCerrar: () => void }) {
  const dialogo = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dialogo.current;
    if (d && !d.open) d.showModal();
  }, []);

  const cerrar = () => dialogo.current?.close();
  const { carrito, varianteId } = estado;
  const agregado = carrito.items.find((i) => i.variante_id === varianteId);
  // El recién agregado primero
  const items = [...carrito.items].sort((a, b) => Number(b.variante_id === varianteId) - Number(a.variante_id === varianteId));
  const conProblemas = carrito.items.some((i) => i.problema) || (carrito.pedido_minimo > 0 && carrito.subtotal < carrito.pedido_minimo);

  return (
    <dialog
      ref={dialogo}
      aria-labelledby="carrito-lateral-titulo"
      onClose={alCerrar}
      onClick={(e) => {
        if (e.target === dialogo.current || (e.target as HTMLElement).closest("a")) cerrar();
      }}
      className="hoja m-0 mt-auto max-h-[88dvh] w-full max-w-none overflow-hidden rounded-t-[1.75rem] bg-fondo p-0 text-tinta shadow-fuerte backdrop:bg-black/45 lg:mt-0 lg:ml-auto lg:h-dvh lg:max-h-none lg:w-[27rem] lg:rounded-none lg:rounded-l-[1.75rem]"
    >
      <div className="flex max-h-[88dvh] flex-col lg:h-dvh lg:max-h-none">
          <div className="mx-auto mt-2.5 h-1.5 w-12 rounded-full bg-linea lg:hidden" aria-hidden="true" />
          <header className="flex items-center justify-between border-b border-linea px-5 py-4">
            <h2 id="carrito-lateral-titulo" className="font-display text-2xl">
              Tu carrito <span className="font-sans text-base text-tinta-suave">({carrito.cantidad})</span>
            </h2>
            <button type="button" className="btn btn-fantasma btn-icono" aria-label="Cerrar carrito" onClick={cerrar}>
              <Icono nombre="cerrar" />
            </button>
          </header>

          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
            {agregado && (
              <p role="status" className="flex items-center gap-2 rounded-xl bg-exito-suave px-4 py-3 text-sm text-exito">
                <Icono nombre="check" tamano={18} className="shrink-0" />
                <span>
                  Agregaste <strong className="font-medium">{agregado.producto}</strong>
                  {agregado.variante ? ` (${agregado.variante})` : ""}
                </span>
              </p>
            )}
            {umbral !== null && <EnvioGratis umbral={umbral} base={carrito.subtotal - carrito.descuento} />}

            <ul className="divide-y divide-linea" aria-label="Productos en el carrito">
              {items.map((i) => (
                <li key={i.id} className="flex gap-3 py-3">
                  {/* La foto repite el enlace del nombre: fuera del orden de tabulación y oculta a lectores */}
                  <Link href={`/producto/${i.slug}`} tabIndex={-1} aria-hidden="true" className="relative h-20 w-16 shrink-0 overflow-hidden rounded-xl bg-superficie-2">
                    <Foto src={i.imagen} alt="" sizes="64px" />
                  </Link>
                  <div className="min-w-0 flex-1 text-sm">
                    <Link href={`/producto/${i.slug}`} className="line-clamp-2 font-medium hover:text-salvia">{i.producto}</Link>
                    {i.variante && <p className="text-tinta-suave">{i.variante}</p>}
                    <p className="mt-1 text-tinta-suave tabular-nums">
                      {i.cantidad} × {moneda(i.precio_unitario)}
                    </p>
                    {i.problema && <p className="mt-1 text-xs text-peligro">Revisalo en el carrito: {i.problema === "no_disponible" ? "ya no está disponible" : "no hay stock suficiente"}.</p>}
                  </div>
                  <p className="text-sm font-medium tabular-nums">{moneda(i.subtotal)}</p>
                </li>
              ))}
            </ul>
          </div>

          <footer className="space-y-3 border-t border-linea bg-superficie px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <div className="space-y-1 text-sm">
              <dl className="space-y-1">
                {carrito.descuento > 0 && (
                  <div className="flex justify-between text-exito"><dt>Descuento</dt><dd className="tabular-nums">−{moneda(carrito.descuento)}</dd></div>
                )}
                <div className="flex justify-between text-base font-medium"><dt>Subtotal</dt><dd className="tabular-nums">{moneda(carrito.total)}</dd></div>
              </dl>
              <p className="text-xs text-tinta-suave">El envío se calcula al finalizar.</p>
            </div>
            {conProblemas ? (
              <Link href="/carrito" className="btn btn-primario w-full">Revisar el carrito</Link>
            ) : (
              <Link href="/checkout" className="btn btn-primario w-full">Finalizar compra</Link>
            )}
            <div className="flex gap-2">
              <Link href="/carrito" className="btn btn-secundario flex-1">Ver carrito</Link>
              <button type="button" className="btn btn-fantasma flex-1" onClick={cerrar}>Seguir comprando</button>
            </div>
          </footer>
      </div>
    </dialog>
  );
}
