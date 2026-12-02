"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { EVENTO_CARRITO, type DetalleCarrito } from "@/lib/carrito-lateral";
import { precargarCuandoEsteLibre } from "@/lib/precarga";

const cargarPanel = () => import("./PanelCarrito");
const PanelCarrito = dynamic(() => cargarPanel().then((m) => m.PanelCarrito), { ssr: false });

/**
 * Mini carrito lateral: escucha el aviso «se agregó algo» y abre el panel. El panel se descarga aparte, cuando
 * el navegador queda libre después de cargar la página, así no suma a la primera carga y abre al instante.
 */
export function CarritoLateral({ umbral }: { umbral: number | null }) {
  const [estado, setEstado] = useState<DetalleCarrito | null>(null);

  useEffect(() => {
    const abrir = (e: Event) => setEstado((e as CustomEvent<DetalleCarrito>).detail);
    window.addEventListener(EVENTO_CARRITO, abrir);
    const cancelar = precargarCuandoEsteLibre(cargarPanel);
    return () => {
      window.removeEventListener(EVENTO_CARRITO, abrir);
      cancelar();
    };
  }, []);

  if (!estado) return null;
  // La clave nueva por cada «agregar» reabre el panel aunque ya estuviera abierto
  return <PanelCarrito key={`${estado.varianteId}-${estado.carrito.cantidad}`} estado={estado} umbral={umbral} alCerrar={() => setEstado(null)} />;
}
