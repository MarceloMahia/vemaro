"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icono } from "@/components/ui/Icono";

/**
 * Buscador del encabezado: se despliega, envía a /productos?q= y se cierra con Escape.
 * En celulares ocupa todo el ancho del encabezado (antes solo estaba dentro del menú).
 */
export function Buscador() {
  const [abierto, setAbierto] = useState(false);
  const entrada = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (abierto) entrada.current?.focus();
  }, [abierto]);

  return (
    <div className="lg:relative">
      {abierto ? (
        <form
          role="search"
          className="fixed inset-x-0 top-0 z-50 flex h-16 items-center gap-2 border-b border-linea bg-fondo px-4 shadow-suave lg:static lg:h-auto lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none"
          onSubmit={(e) => {
            e.preventDefault();
            const q = entrada.current?.value.trim() ?? "";
            setAbierto(false);
            router.push(q ? `/productos?q=${encodeURIComponent(q)}` : "/productos");
          }}
        >
          <label htmlFor="buscar-encabezado" className="sr-only">Buscar productos</label>
          <div className="relative flex-1 lg:flex-none">
            <Icono nombre="buscar" tamano={18} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-tinta-suave" />
            <input
              id="buscar-encabezado"
              ref={entrada}
              type="search"
              name="q"
              placeholder="Buscar velas, regalos, deco…"
              enterKeyHint="search"
              className="campo h-11 min-h-0 w-full rounded-full py-1.5 pl-10 lg:h-10 lg:w-64"
              onKeyDown={(e) => e.key === "Escape" && setAbierto(false)}
              onBlur={(e) => {
                // En escritorio se cierra al salir si quedó vacío; en el celular, con el botón Cerrar
                if (!e.currentTarget.value && window.matchMedia("(min-width: 1024px)").matches) setAbierto(false);
              }}
            />
          </div>
          <button type="button" className="btn btn-fantasma btn-icono lg:hidden" aria-label="Cerrar búsqueda" onClick={() => setAbierto(false)}>
            <Icono nombre="cerrar" />
          </button>
        </form>
      ) : (
        <button type="button" className="btn btn-fantasma btn-icono" aria-label="Buscar productos" onClick={() => setAbierto(true)}>
          <Icono nombre="buscar" />
        </button>
      )}
    </div>
  );
}
