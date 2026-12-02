"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { Icono } from "@/components/ui/Icono";
import { precargarCuandoEsteLibre } from "@/lib/precarga";

const cargarPanel = () => import("./BuscadorPanel");
const BuscadorPanel = dynamic(() => cargarPanel().then((m) => m.BuscadorPanel), { ssr: false });

/**
 * Botón del buscador del encabezado. El panel con sugerencias se descarga aparte (cuando el navegador queda
 * libre, o al pasar el mouse o enfocar el botón), así no suma a la primera carga de ninguna página.
 */
export function Buscador() {
  const [abierto, setAbierto] = useState(false);
  useEffect(() => precargarCuandoEsteLibre(cargarPanel), []);
  return (
    <div className="lg:relative">
      {/* El botón queda siempre: al abrir, el buscador se superpone (en escritorio, encima del menú, sin empujarlo) */}
      <button
        type="button"
        className="btn btn-fantasma btn-icono"
        aria-label="Buscar productos"
        aria-expanded={abierto}
        onPointerEnter={() => void cargarPanel()}
        onFocus={() => void cargarPanel()}
        onClick={() => setAbierto(true)}
      >
        <Icono nombre="buscar" />
      </button>
      {abierto && <BuscadorPanel alCerrar={() => setAbierto(false)} />}
    </div>
  );
}
