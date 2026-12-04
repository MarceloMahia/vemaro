"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Precio } from "@/components/tienda/Precio";
import { Icono } from "@/components/ui/Icono";
import { moneda } from "@/lib/formato";
import type { ProductoPublico } from "@/lib/tipos";
import { registrarVisto } from "@/lib/vistos";
import { enlaceWhatsapp } from "@/lib/whatsapp";
import { CampoPersonalizacion, Disponibilidad, SelectorCantidad, SelectorOpciones, useCompra } from "./compra";
import { Galeria } from "./Galeria";

type Props = {
  p: ProductoPublico;
  whatsapp: string | null;
  mostrarStock: boolean;
  urlProducto: string;
  migas: React.ReactNode;
};

/** Parte interactiva de la ficha: galería + selección de variante + cantidad + personalización + compra. */
export function FichaProducto({ p, whatsapp, mostrarStock, urlProducto, migas }: Props) {
  const compra = useCompra(p);
  const { variante, disponible, faltaPersonalizacion, nombreVariante, mensaje, pendiente, agregar, indiceFoto, setIndiceFoto } = compra;
  const wa = enlaceWhatsapp(whatsapp, `¡Hola! Quería consultar por «${p.nombre}${nombreVariante}». ${urlProducto}`);

  // Queda en «vistos recientemente» de este navegador
  useEffect(() => registrarVisto(p.slug), [p.slug]);

  // Barra de compra fija en celulares: aparece cuando el botón principal quedó arriba, fuera de la pantalla
  const zonaCompra = useRef<HTMLDivElement>(null);
  const [barraVisible, setBarraVisible] = useState(false);
  useEffect(() => {
    const el = zonaCompra.current;
    if (!el) return;
    // El área observada se extiende hacia abajo sin límite: el botón "deja de verse" solo cuando quedó por
    // arriba de la pantalla. Así también funciona con un desplazamiento rápido que lo saltea de un tirón.
    const obs = new IntersectionObserver(([e]) => setBarraVisible(!e.isIntersecting), { rootMargin: "0px 0px 100000px 0px" });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
      <Galeria imagenes={p.imagenes} nombre={p.nombre} indice={indiceFoto} alCambiar={setIndiceFoto} transicion={`foto-${p.slug}`} />

      <div className="lg:pt-2">
        {migas}
        <h1 className="titulo-display mt-4 text-4xl sm:text-5xl">{p.nombre}</h1>
        {p.descripcion_corta && <p className="mt-3 text-lg text-tinta-suave">{p.descripcion_corta}</p>}

        <div className="mt-6">
          {variante ? (
            <Precio lista={variante.precio_lista} final={variante.precio_final} grande />
          ) : (
            <Precio lista={p.precio_lista} final={p.precio_final} grande desde />
          )}
          {variante?.promocion && variante.precio_final < variante.precio_lista && (
            <p className="mt-1 text-sm text-arcilla-texto">Promoción: {variante.promocion}</p>
          )}
        </div>

        <div className="mt-8 space-y-6">
          <SelectorOpciones compra={compra} />
          <Disponibilidad compra={compra} mostrarStock={mostrarStock} />
          <CampoPersonalizacion compra={compra} />

          <div ref={zonaCompra} className="flex flex-col gap-3 sm:flex-row">
            <SelectorCantidad compra={compra} className="sm:w-36" />
            <button type="button" onClick={agregar} disabled={!disponible || pendiente} className="btn btn-primario h-12 flex-1 text-base">
              <Icono nombre="bolsa" tamano={20} />
              {!variante ? "Elegí una opción" : !disponible ? "Agotado" : pendiente ? "Agregando…" : "Agregar al carrito"}
            </button>
          </div>

          {mensaje && (
            <div role={mensaje.tipo === "error" ? "alert" : "status"} className={`flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-3 text-sm ${mensaje.tipo === "ok" ? "bg-exito-suave text-exito" : "bg-peligro-suave text-peligro"}`}>
              <span>{mensaje.texto}</span>
              {mensaje.tipo === "ok" && <Link href="/carrito" className="font-medium underline underline-offset-4">Ver carrito</Link>}
            </div>
          )}

          {wa && (
            <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-secundario h-12 w-full" data-con-whatsapp>
              <Icono nombre="whatsapp" tamano={20} /> Consultar por WhatsApp
            </a>
          )}
        </div>
      </div>

      {barraVisible && (
        <div
          role="region"
          aria-label="Compra rápida"
          data-barra-compra
          className="aparecer fixed inset-x-0 bottom-0 z-30 border-t border-linea bg-fondo/95 px-4 py-3 shadow-fuerte backdrop-blur-md lg:hidden"
        >
          <div className="mx-auto flex max-w-xl items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm text-tinta-suave">{p.nombre}{nombreVariante}</p>
              <p className="font-medium tabular-nums">{moneda(variante?.precio_final ?? p.precio_final)}</p>
            </div>
            {mensaje?.tipo === "ok" ? (
              <Link href="/carrito" className="btn btn-primario">
                <Icono nombre="check" tamano={18} /> Ver carrito
              </Link>
            ) : !variante || faltaPersonalizacion ? (
              <button type="button" className="btn btn-primario" onClick={() => zonaCompra.current?.scrollIntoView({ behavior: "smooth", block: "center" })}>
                {!variante ? "Elegí una opción" : "Personalizar"}
              </button>
            ) : (
              <button type="button" onClick={agregar} disabled={!disponible || pendiente} className="btn btn-primario">
                <Icono nombre="bolsa" tamano={18} />
                {!disponible ? "Agotado" : pendiente ? "Agregando…" : "Agregar"}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
