"use client";

import { useEffect, useRef, useState } from "react";
import { Icono } from "@/components/ui/Icono";
import type { TarjetaProducto as Tarjeta } from "@/lib/tipos";
import { Brillo } from "./Adornos";
import { TarjetaProducto } from "./TarjetaProducto";

/**
 * Fila deslizable de productos vistos recientemente (referencia: «Carousel Cards» de Kokonut UI en 21st.dev,
 * adaptada a la tienda: scroll-snap nativo, flechas y las mismas tarjetas del catálogo). Los datos y precios
 * llegan actualizados desde /api/vistos.
 */
export function FilaVistos({ slugs }: { slugs: string[] }) {
  const [tarjetas, setTarjetas] = useState<Tarjeta[] | null>(null);
  const fila = useRef<HTMLUListElement>(null);
  const clave = slugs.join(",");

  useEffect(() => {
    const control = new AbortController();
    fetch(`/api/vistos?slugs=${clave}`, { signal: control.signal })
      .then((r) => (r.ok ? r.json() : []))
      .then((t: Tarjeta[]) => setTarjetas(t))
      .catch(() => {});
    return () => control.abort();
  }, [clave]);

  if (!tarjetas?.length) return null;
  const mover = (sentido: 1 | -1) => fila.current?.scrollBy({ left: sentido * fila.current.clientWidth * 0.8, behavior: "smooth" });

  return (
    <section className="aparecer mt-20 sm:mt-28" aria-labelledby="titulo-vistos">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <p className="etiqueta mb-2 flex items-center gap-2"><Brillo className="h-3 w-3 text-arcilla" /> Seguí donde lo dejaste</p>
          <h2 id="titulo-vistos" className="titulo-display text-[2.1rem] sm:text-4xl">Vistos recientemente</h2>
        </div>
        {tarjetas.length > 2 && (
          <div className="hidden gap-2 sm:flex">
            <button type="button" onClick={() => mover(-1)} className="btn btn-secundario btn-icono" aria-label="Ver anteriores">
              <Icono nombre="izquierda" tamano={18} />
            </button>
            <button type="button" onClick={() => mover(1)} className="btn btn-secundario btn-icono" aria-label="Ver siguientes">
              <Icono nombre="derecha" tamano={18} />
            </button>
          </div>
        )}
      </div>
      {/* tabIndex: la fila se desplaza de costado y se puede recorrer con el teclado */}
      <ul
        ref={fila}
        tabIndex={0}
        aria-label="Productos vistos recientemente"
        className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:gap-6 sm:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {tarjetas.map((p) => (
          <li key={p.id} className="w-[46%] shrink-0 snap-start sm:w-[30%] lg:w-[calc(25%-1.125rem)]">
            {/* Sin nombre de transición: el mismo producto puede estar en otra sección de la página */}
            <TarjetaProducto p={p} transicion={false} />
          </li>
        ))}
      </ul>
    </section>
  );
}
