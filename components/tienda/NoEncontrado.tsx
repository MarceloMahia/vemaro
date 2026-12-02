import Link from "next/link";
import { Ramita, VelaIlustrada } from "./Adornos";

/** Contenido de la página 404. Dentro de la tienda va en un div (el layout ya tiene <main>). */
export function NoEncontrado({ comoMain = false }: { comoMain?: boolean }) {
  const Contenedor = comoMain ? "main" : "div";
  return (
    <Contenedor className="relative flex min-h-[70dvh] flex-col items-center justify-center overflow-hidden px-6 py-20 text-center">
      <Ramita className="pointer-events-none absolute top-10 -left-10 w-64 rotate-[12deg] text-salvia opacity-25" />
      <VelaIlustrada className="h-24 w-[4.5rem] text-salvia" />
      <p className="etiqueta mt-6">Error 404</p>
      <h1 className="titulo-display mt-3 text-5xl sm:text-6xl">Esta página se apagó</h1>
      <p className="mt-4 max-w-md text-tinta-suave">No encontramos lo que buscabas. Puede que el producto ya no esté publicado o que el enlace haya cambiado.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/productos" className="btn btn-primario">Ver la tienda</Link>
        <Link href="/" className="btn btn-secundario">Ir al inicio</Link>
      </div>
    </Contenedor>
  );
}
