import Link from "next/link";
import { Icono } from "@/components/ui/Icono";
import { Brillo } from "./Adornos";

export function EncabezadoSeccion({
  etiqueta,
  titulo,
  bajada,
  enlace,
  id,
}: {
  etiqueta?: string;
  titulo: string;
  bajada?: string | null;
  enlace?: { href: string; texto: string };
  id?: string;
}) {
  return (
    <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl">
        {etiqueta && (
          <p className="etiqueta mb-2 flex items-center gap-2">
            <Brillo className="h-3 w-3 text-arcilla" />
            {etiqueta}
          </p>
        )}
        <h2 id={id} className="titulo-display text-[2.1rem] sm:text-5xl">{titulo}</h2>
        {bajada && <p className="mt-3 text-tinta-suave">{bajada}</p>}
      </div>
      {enlace && (
        <Link href={enlace.href} className="group inline-flex shrink-0 items-center gap-1 text-sm font-medium text-salvia">
          {enlace.texto}
          <Icono nombre="flecha_der" tamano={16} className="transition group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}

export function GrillaProductos({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 xl:grid-cols-4">{children}</div>;
}
