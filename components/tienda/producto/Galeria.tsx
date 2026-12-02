"use client";

import Image from "next/image";
import { useEffect, useRef, useState, ViewTransition } from "react";
import { Foto } from "@/components/ui/Foto";
import { Icono } from "@/components/ui/Icono";
import type { Imagen } from "@/lib/tipos";

/** Galería de la ficha: imagen principal ampliable (con teclado y gestos), miniaturas y foto de la variante elegida. */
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
  const toque = useRef<number | null>(null);
  const actual = imagenes[indice] ?? imagenes[0];
  const total = imagenes.length;

  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    if (ampliada && !d.open) d.showModal();
    if (!ampliada && d.open) d.close();
  }, [ampliada]);

  const mover = (delta: number) => total > 1 && alCambiar((indice + delta + total) % total);

  return (
    // En escritorio la foto principal nunca pasa el alto de la pantalla (en notebooks entraba cortada)
    <div className="flex flex-col gap-3 md:flex-row-reverse md:gap-4">
      <div
        className="relative aspect-[4/5] flex-1 overflow-hidden rounded-[var(--radius-pieza)] bg-superficie-2 lg:max-h-[calc(100svh-8rem)]"
        onTouchStart={(e) => (toque.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (toque.current === null) return;
          const dx = e.changedTouches[0].clientX - toque.current;
          if (Math.abs(dx) > 40) mover(dx < 0 ? 1 : -1);
          toque.current = null;
        }}
      >
        {transicion ? (
          <ViewTransition name={transicion}>
            <div className="absolute inset-0">
              <Foto src={actual?.url} alt={actual?.alt ?? nombre} sizes="(min-width: 1024px) 45vw, 100vw" prioridad />
            </div>
          </ViewTransition>
        ) : (
          <Foto src={actual?.url} alt={actual?.alt ?? nombre} sizes="(min-width: 1024px) 45vw, 100vw" prioridad />
        )}
        {actual && (
          <button
            type="button"
            onClick={() => setAmpliada(true)}
            className="absolute right-3 bottom-3 flex h-11 w-11 items-center justify-center rounded-full bg-superficie/90 text-tinta shadow-suave backdrop-blur hover:bg-superficie"
            aria-label="Ampliar imagen"
          >
            <Icono nombre="ver" tamano={20} />
          </button>
        )}
        {total > 1 && (
          <p className="absolute bottom-4 left-4 rounded-full bg-black/45 px-2.5 py-0.5 text-xs text-white md:hidden" aria-live="polite">
            {indice + 1} / {total}
          </p>
        )}
      </div>

      {total > 1 && (
        <ul className="desplazable flex gap-2 overflow-x-auto md:w-20 md:flex-col md:overflow-visible" aria-label="Fotos del producto">
          {imagenes.map((img, i) => (
            <li key={img.url + i} className="shrink-0">
              <button
                type="button"
                onClick={() => alCambiar(i)}
                aria-label={`Ver foto ${i + 1}`}
                aria-current={i === indice}
                className={`relative block h-20 w-16 overflow-hidden rounded-lg border-2 bg-superficie-2 md:h-24 md:w-20 ${i === indice ? "border-tinta" : "border-transparent opacity-75 hover:opacity-100"}`}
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
