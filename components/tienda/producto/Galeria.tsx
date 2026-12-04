"use client";

import Image from "next/image";
import { useEffect, useRef, useState, ViewTransition } from "react";
import { Foto } from "@/components/ui/Foto";
import { Icono } from "@/components/ui/Icono";
import type { Imagen } from "@/lib/tipos";

/**
 * Galería de la ficha. En celulares es un carrusel que se desliza con el dedo (scroll-snap nativo, sin librerías)
 * con puntos; en escritorio, miniaturas al costado y lupa al pasar el mouse. La foto se puede ampliar (con
 * teclado y flechas) y cambia sola al elegir una variante con foto propia.
 */
export function Galeria({
  imagenes,
  nombre,
  indice,
  alCambiar,
  transicion,
}: {
  imagenes: Imagen[];
  nombre: string;
  indice: number;
  alCambiar: (i: number) => void;
  /** Nombre de transición compartido con la foto de la tarjeta (la foto «viaja» del catálogo a la ficha). */
  transicion?: string;
}) {
  const [ampliada, setAmpliada] = useState(false);
  const dialogo = useRef<HTMLDialogElement>(null);
  const pista = useRef<HTMLDivElement>(null);
  const espera = useRef<number | undefined>(undefined);
  const actual = imagenes[indice] ?? imagenes[0];
  const total = imagenes.length;

  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    if (ampliada && !d.open) d.showModal();
    if (!ampliada && d.open) d.close();
  }, [ampliada]);

  // Llevar el carrusel a la foto elegida (miniatura, punto, variante o flechas del visor)
  useEffect(() => {
    const el = pista.current;
    if (!el || !el.clientWidth) return;
    const destino = indice * el.clientWidth;
    if (Math.abs(el.scrollLeft - destino) > 2) el.scrollTo({ left: destino, behavior: "smooth" });
  }, [indice]);

  // Al terminar de deslizar con el dedo, avisar qué foto quedó (espera a que el desplazamiento termine)
  const alDesplazar = () => {
    window.clearTimeout(espera.current);
    espera.current = window.setTimeout(() => {
      const el = pista.current;
      if (!el || !el.clientWidth) return;
      const i = Math.round(el.scrollLeft / el.clientWidth);
      if (i !== indice && i >= 0 && i < total) alCambiar(i);
    }, 120);
  };

  const mover = (delta: number) => total > 1 && alCambiar((indice + delta + total) % total);

  // Lupa: el zoom sigue al puntero (solo con mouse; en pantallas táctiles no aplica)
  const seguirPuntero = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--x", `${((e.clientX - r.left) / r.width) * 100}%`);
    e.currentTarget.style.setProperty("--y", `${((e.clientY - r.top) / r.height) * 100}%`);
  };

  const carrusel = (
    <div
      ref={pista}
      onScroll={alDesplazar}
      tabIndex={total > 1 ? 0 : -1}
      role="region"
      aria-roledescription="carrusel"
      aria-label={`Fotos de ${nombre}`}
      className="absolute inset-0 flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {(total ? imagenes : [undefined]).map((img, i) => (
        <div
          key={(img?.url ?? "sin-foto") + i}
          className="lupa relative h-full w-full shrink-0 snap-center overflow-hidden"
          onPointerMove={seguirPuntero}
          aria-roledescription="foto"
          aria-label={total > 1 ? `${i + 1} de ${total}` : undefined}
        >
          <Foto src={img?.url} alt={img?.alt ?? nombre} sizes="(min-width: 1024px) 45vw, 100vw" prioridad={i === 0} />
        </div>
      ))}
    </div>
  );

  return (
    // En escritorio la foto principal nunca pasa el alto de la pantalla (en notebooks entraba cortada)
    <div className="flex flex-col gap-3 md:flex-row-reverse md:gap-4">
      <div className="flex-1">
        <div className="relative aspect-[4/5] overflow-hidden rounded-[var(--radius-pieza)] bg-superficie-2 lg:max-h-[calc(100svh-8rem)]">
          {transicion ? (
            <ViewTransition name={transicion}>
              <div className="absolute inset-0">{carrusel}</div>
            </ViewTransition>
          ) : (
            carrusel
          )}
          {actual && (
            <button
              type="button"
              onClick={() => setAmpliada(true)}
              className="absolute right-3 bottom-3 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-superficie/90 text-tinta shadow-suave backdrop-blur hover:bg-superficie"
              aria-label="Ampliar imagen"
            >
              <Icono nombre="ver" tamano={20} />
            </button>
          )}
        </div>
        {/* Puntos del carrusel (celular) */}
        {total > 1 && (
          <div className="mt-3 flex justify-center gap-1.5 md:hidden">
            {imagenes.map((img, i) => (
              <button
                key={img.url + i}
                type="button"
                onClick={() => alCambiar(i)}
                aria-label={`Ver foto ${i + 1} de ${total}`}
                aria-current={i === indice}
                className="flex h-6 items-center px-0.5"
              >
                <span className={`block h-1.5 rounded-full transition-all duration-300 ${i === indice ? "w-5 bg-salvia" : "w-1.5 bg-linea"}`} />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Miniaturas (escritorio) */}
      {total > 1 && (
        <ul className="desplazable hidden gap-2 md:flex md:w-20 md:flex-col" aria-label="Fotos del producto">
          {imagenes.map((img, i) => (
            <li key={img.url + i} className="shrink-0">
              <button
                type="button"
                onClick={() => alCambiar(i)}
                aria-label={`Ver foto ${i + 1}`}
                aria-current={i === indice}
                className={`relative block h-24 w-20 overflow-hidden rounded-lg border-2 bg-superficie-2 ${i === indice ? "border-tinta" : "border-transparent opacity-75 hover:opacity-100"}`}
              >
                <Foto src={img.url} alt="" sizes="80px" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <dialog
        ref={dialogo}
        onClose={() => setAmpliada(false)}
        onClick={(e) => e.target === dialogo.current && setAmpliada(false)}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") mover(1);
          if (e.key === "ArrowLeft") mover(-1);
        }}
        className="m-auto h-dvh max-h-none w-screen max-w-none bg-black/90 p-0 backdrop:bg-black/80"
        aria-label={`Foto ampliada de ${nombre}`}
      >
        {actual && (
          <div className="relative h-full w-full">
            <Image src={actual.url} alt={actual.alt ?? nombre} fill sizes="100vw" quality={85} className="object-contain p-4 sm:p-12" />
            <button type="button" onClick={() => setAmpliada(false)} className="absolute top-4 right-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25" aria-label="Cerrar">
              <Icono nombre="cerrar" />
            </button>
            {total > 1 && (
              <>
                <button type="button" onClick={() => mover(-1)} className="absolute top-1/2 left-4 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25" aria-label="Foto anterior">
                  <Icono nombre="izquierda" />
                </button>
                <button type="button" onClick={() => mover(1)} className="absolute top-1/2 right-4 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25" aria-label="Foto siguiente">
                  <Icono nombre="derecha" />
                </button>
              </>
            )}
          </div>
        )}
      </dialog>
    </div>
  );
}
