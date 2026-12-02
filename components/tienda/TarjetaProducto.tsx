import Link from "next/link";
import { Foto } from "@/components/ui/Foto";
import { Icono } from "@/components/ui/Icono";
import { porcentajeDescuento } from "@/lib/formato";
import type { TarjetaProducto as Tarjeta } from "@/lib/tipos";
import { Precio } from "./Precio";

export function TarjetaProducto({ p, prioridad = false }: { p: Tarjeta; prioridad?: boolean }) {
  const [principal, secundaria] = p.imagenes;
  const descuento = porcentajeDescuento(p.precio_lista, p.precio_final);
  const agotado = p.disponibilidad === "agotado";

  return (
    <article className="group relative flex flex-col">
      <Link href={`/producto/${p.slug}`} className="elevar relative block aspect-[4/5] overflow-hidden rounded-[var(--radius-pieza)] bg-superficie-2">
        <Foto
          src={principal?.url}
          alt={principal?.alt ?? p.nombre}
          sizes="(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 48vw"
          prioridad={prioridad}
          className={`transition duration-700 ease-out group-hover:scale-[1.03] ${agotado ? "opacity-70 grayscale-[30%]" : ""}`}
        />
        {secundaria && (
          <span className="absolute inset-0 opacity-0 transition duration-500 group-hover:opacity-100">
            <Foto src={secundaria.url} alt="" sizes="(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 48vw" />
          </span>
        )}
        <span className="absolute top-3 left-3 flex flex-col items-start gap-1.5">
          {descuento > 0 && <Distintivo className="bg-arcilla text-sobre-arcilla">−{descuento}%</Distintivo>}
          {p.es_nuevo && !descuento && <Distintivo className="bg-superficie text-tinta">Nuevo</Distintivo>}
          {agotado && <Distintivo className="bg-tinta text-fondo">Agotado</Distintivo>}
          {p.disponibilidad === "a_pedido" && <Distintivo className="bg-superficie text-tinta">Por encargo</Distintivo>}
        </span>
      </Link>
      <div className="mt-3 flex flex-1 flex-col gap-1 px-0.5">
        {p.categoria && <p className="etiqueta text-[0.65rem]">{p.categoria.nombre}</p>}
        <h3 className="font-display text-xl leading-tight font-medium">
          <Link href={`/producto/${p.slug}`} className="after:absolute after:inset-0 after:content-['']">
            {p.nombre}
          </Link>
        </h3>
        <div className="mt-auto pt-1">
          <Precio lista={p.precio_lista} final={p.precio_final} desde={p.variantes > 1} />
        </div>
        {p.personalizable && (
          <p className="flex items-center gap-1 text-xs text-salvia">
            <Icono nombre="pincel" tamano={13} /> Personalizable
          </p>
        )}
      </div>
    </article>
  );
}

function Distintivo({ children, className }: { children: React.ReactNode; className: string }) {
  return <span className={`rounded-full px-2.5 py-1 text-[0.7rem] font-medium tracking-wide shadow-sm ${className}`}>{children}</span>;
}
