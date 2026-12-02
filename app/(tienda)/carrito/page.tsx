import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FormCupon } from "@/components/tienda/carrito/FormCupon";
import { LineasCarrito } from "@/components/tienda/carrito/LineasCarrito";
import { GrillaProductos } from "@/components/tienda/Seccion";
import { TarjetaProducto } from "@/components/tienda/TarjetaProducto";
import { Icono } from "@/components/ui/Icono";
import { moneda } from "@/lib/formato";
import { obtenerCarrito } from "@/lib/repos/carrito";
import { buscarCatalogo, obtenerMetodos } from "@/lib/repos/publico";

export const metadata: Metadata = { title: "Carrito", robots: { index: false } };

export default function PaginaCarrito() {
  return (
    <div className="contenedor py-10 sm:py-14">
      <h1 className="titulo-display text-5xl">Tu carrito</h1>
      <Suspense fallback={<div className="esqueleto mt-8 h-64" aria-label="Cargando carrito" />}>
        <ContenidoCarrito />
      </Suspense>
    </div>
  );
}

async function ContenidoCarrito() {
  const carrito = await obtenerCarrito();

  if (carrito.items.length === 0) {
    const sugeridos = await buscarCatalogo({ solo_destacados: true, por_pagina: 4 });
    return (
      <>
        <div className="mt-8 flex flex-col items-center rounded-[var(--radius-pieza)] border border-dashed border-linea px-6 py-16 text-center">
          <Icono nombre="bolsa" tamano={40} trazo={1.2} className="text-tinta-suave" />
          <p className="mt-4 font-display text-3xl">Tu carrito está vacío</p>
          <p className="mt-2 text-tinta-suave">Elegí tus velas y piezas favoritas: el carrito se guarda aunque cierres el navegador.</p>
          <Link href="/productos" className="btn btn-primario mt-6">Ir a la tienda</Link>
        </div>
        {sugeridos.items.length > 0 && (
          <section className="mt-16" aria-labelledby="titulo-sugeridos">
            <h2 id="titulo-sugeridos" className="titulo-display mb-8 text-3xl">Te pueden gustar</h2>
            <GrillaProductos>{sugeridos.items.map((p) => <TarjetaProducto key={p.id} p={p} />)}</GrillaProductos>
          </section>
        )}
      </>
    );
  }

  // Envío gratis: el umbral más bajo entre las formas de envío activas que lo ofrecen
  const { entrega } = await obtenerMetodos();
  const umbrales = entrega.filter((e) => e.tipo === "envio" && e.gratis_desde !== null).map((e) => Number(e.gratis_desde));
  const umbral = umbrales.length ? Math.min(...umbrales) : null;
  const base = carrito.subtotal - carrito.descuento;

  const conProblemas = carrito.items.some((i) => i.problema);
  const bajoMinimo = carrito.pedido_minimo > 0 && carrito.subtotal < carrito.pedido_minimo;

  return (
    <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_22rem] lg:gap-14">
      <section aria-label="Productos en el carrito">
        <LineasCarrito items={carrito.items} />
        <Link href="/productos" className="mt-6 inline-flex items-center gap-1 text-sm text-salvia hover:underline">
          <Icono nombre="flecha_izq" tamano={16} /> Seguir comprando
        </Link>
      </section>

      <aside className="lg:sticky lg:top-28 lg:self-start" aria-labelledby="titulo-resumen">
        <div className="tarjeta space-y-5 p-6">
          <h2 id="titulo-resumen" className="font-display text-2xl">Resumen</h2>
          {umbral !== null && <EnvioGratis falta={Math.max(0, umbral - base)} avance={Math.min(100, Math.round((base / umbral) * 100))} />}
          <FormCupon cupon={carrito.cupon} />
          <dl className="space-y-2 border-t border-linea pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-tinta-suave">Subtotal ({carrito.cantidad} {carrito.cantidad === 1 ? "producto" : "productos"})</dt><dd className="tabular-nums">{moneda(carrito.subtotal)}</dd></div>
            {carrito.descuento > 0 && (
              <div className="flex justify-between text-exito"><dt>Descuento</dt><dd className="tabular-nums">−{moneda(carrito.descuento)}</dd></div>
            )}
            <div className="flex justify-between text-tinta-suave"><dt>Envío</dt><dd>Se calcula al finalizar</dd></div>
            <div className="flex justify-between border-t border-linea pt-3 text-base font-medium"><dt>Total</dt><dd className="tabular-nums">{moneda(carrito.total)}</dd></div>
          </dl>
          {bajoMinimo && <p className="text-sm text-aviso">El pedido mínimo es de {moneda(carrito.pedido_minimo)}.</p>}
          {conProblemas || bajoMinimo ? (
            <span className="btn btn-primario w-full" aria-disabled="true">Finalizar compra</span>
          ) : (
            <Link href="/checkout" className="btn btn-primario w-full">Finalizar compra</Link>
          )}
          <p className="flex items-center justify-center gap-2 text-xs text-tinta-suave">
            <Icono nombre="lock" tamano={14} /> Tus datos viajan cifrados. El precio final lo confirma nuestra base.
          </p>
        </div>
      </aside>
    </div>
  );
}

/** Aviso de envío gratis con barra de avance (motiva a completar el pedido). */
function EnvioGratis({ falta, avance }: { falta: number; avance: number }) {
  return (
    <div className="rounded-xl bg-salvia-suave px-4 py-3 text-sm">
      <p className="flex items-center gap-2">
        <Icono nombre="truck" tamano={18} className="shrink-0 text-salvia" />
        {falta > 0 ? (
          <span>Te faltan <strong className="tabular-nums">{moneda(falta)}</strong> para el envío gratis.</span>
        ) : (
          <span className="font-medium">¡Tu pedido tiene envío gratis!</span>
        )}
      </p>
      <div
        className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-superficie"
        role="progressbar"
        aria-label="Avance hacia el envío gratis"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={avance}
      >
        <div className="h-full rounded-full bg-salvia transition-[width] duration-500" style={{ width: `${avance}%` }} />
      </div>
    </div>
  );
}
