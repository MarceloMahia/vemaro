import Link from "next/link";

export default function NoEncontrado() {
  return (
    <main className="flex min-h-[70dvh] flex-col items-center justify-center px-6 py-20 text-center">
      <p className="etiqueta">Error 404</p>
      <h1 className="titulo-display mt-3 text-5xl sm:text-6xl">Esta página se apagó</h1>
      <p className="mt-4 max-w-md text-tinta-suave">No encontramos lo que buscabas. Puede que el producto ya no esté publicado o que el enlace haya cambiado.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/productos" className="btn btn-primario">Ver la tienda</Link>
        <Link href="/" className="btn btn-secundario">Ir al inicio</Link>
      </div>
    </main>
  );
}
