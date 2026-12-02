"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icono } from "@/components/ui/Icono";

/** Buscador del encabezado: se despliega, envía a /productos?q= y se cierra con Escape. */
export function Buscador() {
  const [abierto, setAbierto] = useState(false);
  const entrada = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (abierto) entrada.current?.focus();
  }, [abierto]);

  return (
    <div className="relative hidden lg:block">
      {abierto ? (
        <form
          role="search"
          className="flex items-center"
          onSubmit={(e) => {
            e.preventDefault();
            const q = entrada.current?.value.trim() ?? "";
            setAbierto(false);
            router.push(q ? `/productos?q=${encodeURIComponent(q)}` : "/productos");
          }}
        >
          <label htmlFor="buscar-escritorio" className="sr-only">Buscar productos</label>
          <input
            id="buscar-escritorio"
            ref={entrada}
            type="search"
            name="q"
            placeholder="Buscar…"
            className="campo h-10 min-h-0 w-56 rounded-full py-1.5"
            onKeyDown={(e) => e.key === "Escape" && setAbierto(false)}
            onBlur={(e) => !e.currentTarget.value && setAbierto(false)}
          />
        </form>
      ) : (
        <button type="button" className="btn btn-fantasma btn-icono" aria-label="Buscar productos" onClick={() => setAbierto(true)}>
          <Icono nombre="buscar" />
        </button>
      )}
    </div>
  );
}
