"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Ramita, VelaIlustrada } from "@/components/tienda/Adornos";

/**
 * Pantalla de error con la marca (tienda, panel y error general). Ofrece reintentar sin recargar,
 * volver al inicio y muestra el código del error para buscarlo en los registros del servidor.
 */
export function PantallaError({
  error,
  retry,
  inicio = "/",
  textoInicio = "Ir al inicio",
}: {
  error: unknown;
  retry: () => void;
  inicio?: string;
  textoInicio?: string;
}) {
  const codigo = error instanceof Error && "digest" in error ? String((error as Error & { digest?: string }).digest ?? "") : "";

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div role="alert" className="relative flex min-h-[60dvh] flex-col items-center justify-center overflow-hidden px-6 py-20 text-center">
      <Ramita className="pointer-events-none absolute -top-2 -right-10 w-64 -rotate-[8deg] text-salvia opacity-20" />
      <VelaIlustrada className="h-24 w-[4.5rem] text-salvia" />
      <h1 className="titulo-display mt-6 text-4xl sm:text-5xl">Algo se apagó por un momento</h1>
      <p className="mt-4 max-w-md text-tinta-suave">
        No pudimos mostrar esta página. Probá de nuevo en unos segundos; si sigue pasando, avisanos y lo resolvemos.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={() => retry()} className="btn btn-primario">Reintentar</button>
        <Link href={inicio} className="btn btn-secundario">{textoInicio}</Link>
      </div>
      {codigo && <p className="mt-6 text-xs text-tinta-suave">Código del error: <code>{codigo}</code></p>}
    </div>
  );
}
