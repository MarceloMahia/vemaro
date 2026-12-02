import { Foto } from "@/components/ui/Foto";

/** Marco de las pantallas de acceso: formulario a la izquierda, foto de producto a la derecha. */
export function MarcoAcceso({ titulo, bajada, children, pie }: { titulo: string; bajada?: string; children: React.ReactNode; pie?: React.ReactNode }) {
  return (
    <div className="contenedor grid min-h-[70dvh] items-center gap-10 py-10 sm:py-16 lg:grid-cols-2 lg:gap-20">
      <div className="mx-auto w-full max-w-md">
        <h1 className="titulo-display text-5xl">{titulo}</h1>
        {bajada && <p className="mt-3 text-tinta-suave">{bajada}</p>}
        <div className="mt-8">{children}</div>
        {pie && <div className="mt-8 border-t border-linea pt-6 text-sm text-tinta-suave">{pie}</div>}
      </div>
      <div className="arco relative hidden aspect-[4/5] max-h-[38rem] w-full max-w-md justify-self-center bg-superficie-2 lg:block">
        <Foto src="/img/productos/flores-blancas.webp" alt="" sizes="40vw" />
      </div>
    </div>
  );
}
