"use client";

import { useId, useState } from "react";
import { Icono } from "@/components/ui/Icono";
import { sinTildes } from "@/lib/texto";

/**
 * Buscador dentro de las preguntas frecuentes: filtra las que contienen lo escrito (sin importar tildes) y abre
 * las que coinciden. Trabaja sobre las preguntas ya renderizadas en el servidor (sin JavaScript se ven todas).
 */
export function FiltroPreguntas({ contenedor }: { contenedor: string }) {
  const id = useId();
  const [estado, setEstado] = useState<{ q: string; visibles: number } | null>(null);

  const filtrar = (valor: string) => {
    const raiz = document.getElementById(contenedor);
    if (!raiz) return;
    const q = sinTildes(valor.trim());
    let visibles = 0;
    raiz.querySelectorAll<HTMLDetailsElement>("[data-pregunta]").forEach((d) => {
      const coincide = !q || (d.dataset.buscar ?? "").includes(q);
      d.hidden = !coincide;
      if (coincide) visibles++;
      if (coincide && q.length >= 3) d.open = true;
    });
    raiz.querySelectorAll<HTMLElement>("[data-grupo]").forEach((g) => {
      g.hidden = !g.querySelector("[data-pregunta]:not([hidden])");
    });
    setEstado(q ? { q: valor.trim(), visibles } : null);
  };

  return (
    <div className="mt-8">
      <label htmlFor={id} className="sr-only">Buscar en las preguntas</label>
      <div className="relative">
        <Icono nombre="buscar" tamano={18} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-tinta-suave" />
        <input id={id} type="search" placeholder="Buscar: envíos, cuidados, personalizados…" onChange={(e) => filtrar(e.target.value)} className="campo h-12 rounded-full pl-11" autoComplete="off" />
      </div>
      <p className="mt-2 text-sm text-tinta-suave" aria-live="polite">
        {estado && (estado.visibles ? `${estado.visibles} ${estado.visibles === 1 ? "pregunta coincide" : "preguntas coinciden"}` : `No encontramos «${estado.q}». Escribinos y te respondemos.`)}
      </p>
    </div>
  );
}
