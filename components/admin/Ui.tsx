import Link from "next/link";
import { Icono } from "@/components/ui/Icono";

// Piezas de presentación del panel (servidor): encabezado, tarjetas, tablas, paginación, vacíos.

export function EncabezadoPagina({ titulo, bajada, acciones, volver }: { titulo: string; bajada?: React.ReactNode; acciones?: React.ReactNode; volver?: { href: string; texto: string } }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {volver && (
          <Link href={volver.href} className="mb-2 inline-flex items-center gap-1 text-sm text-tinta-suave hover:text-tinta">
            <Icono nombre="flecha_izq" tamano={15} /> {volver.texto}
          </Link>
        )}
        <h1 className="text-2xl font-medium tracking-tight sm:text-3xl">{titulo}</h1>
        {bajada && <p className="mt-1 text-sm text-tinta-suave">{bajada}</p>}
      </div>
      {acciones && <div className="flex flex-wrap gap-2">{acciones}</div>}
    </div>
  );
}

export function Tarjeta({ titulo, children, acciones, className = "" }: { titulo?: string; children: React.ReactNode; acciones?: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-linea bg-superficie shadow-suave ${className}`}>
      {(titulo || acciones) && (
        <div className="flex items-center justify-between gap-3 border-b border-linea px-5 py-3.5">
          {titulo && <h2 className="font-medium">{titulo}</h2>}
          {acciones}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function Tabla({ children, vacia, mensajeVacia = "No hay resultados." }: { children: React.ReactNode; vacia?: boolean; mensajeVacia?: React.ReactNode }) {
  if (vacia) {
    return (
      <div className="rounded-xl border border-dashed border-linea bg-superficie px-6 py-14 text-center text-sm text-tinta-suave">{mensajeVacia}</div>
    );
  }
  return (
    <div className="overflow-x-auto rounded-xl border border-linea bg-superficie shadow-suave">
      <table className="w-full min-w-[40rem] text-left text-sm [&_td]:px-4 [&_td]:py-3 [&_th]:px-4 [&_th]:py-2.5 [&_th]:text-xs [&_th]:font-medium [&_th]:tracking-wide [&_th]:text-tinta-suave [&_th]:uppercase [&_thead]:border-b [&_thead]:border-linea [&_thead]:bg-superficie-2/60 [&_tbody_tr]:border-b [&_tbody_tr]:border-linea/70 [&_tbody_tr:last-child]:border-0 [&_tbody_tr:hover]:bg-superficie-2/40">
        {children}
      </table>
    </div>
  );
}

export function Paginacion({ pagina, total, porPagina, href }: { pagina: number; total: number; porPagina: number; href: (p: number) => string }) {
  const paginas = Math.max(1, Math.ceil(total / porPagina));
  if (paginas <= 1) return <p className="mt-3 text-xs text-tinta-suave">{total} {total === 1 ? "resultado" : "resultados"}</p>;
  return (
    <nav className="mt-4 flex items-center justify-between gap-3 text-sm" aria-label="Paginación">
      <p className="text-tinta-suave">
        {(pagina - 1) * porPagina + 1}–{Math.min(pagina * porPagina, total)} de {total}
      </p>
      <div className="flex gap-1">
        {pagina > 1 ? <Link className="btn btn-secundario btn-chico" href={href(pagina - 1)}>Anterior</Link> : <span className="btn btn-secundario btn-chico opacity-40">Anterior</span>}
        {pagina < paginas ? <Link className="btn btn-secundario btn-chico" href={href(pagina + 1)}>Siguiente</Link> : <span className="btn btn-secundario btn-chico opacity-40">Siguiente</span>}
      </div>
    </nav>
  );
}

export function Kpi({ etiqueta, valor, detalle, icono, tono = "salvia", href }: { etiqueta: string; valor: React.ReactNode; detalle?: React.ReactNode; icono: string; tono?: "salvia" | "arcilla" | "aviso" | "peligro" | "info"; href?: string }) {
  const tonos = { salvia: "bg-salvia-suave text-salvia-fuerte", arcilla: "bg-arcilla-suave text-arcilla-texto", aviso: "bg-aviso-suave text-aviso", peligro: "bg-peligro-suave text-peligro", info: "bg-info-suave text-info" };
  const cuerpo = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm text-tinta-suave">{etiqueta}</p>
        <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${tonos[tono]}`}><Icono nombre={icono} tamano={18} /></span>
      </div>
      <p className="mt-2 text-2xl font-medium tabular-nums">{valor}</p>
      {detalle && <p className="mt-1 text-xs text-tinta-suave">{detalle}</p>}
    </>
  );
  const clase = "block rounded-xl border border-linea bg-superficie p-5 shadow-suave";
  return href ? <Link href={href} className={`${clase} transition hover:border-tinta/30`}>{cuerpo}</Link> : <div className={clase}>{cuerpo}</div>;
}

/** Barra de búsqueda y filtros como formulario GET (la URL se puede compartir y el botón atrás funciona). */
export function BarraFiltros({ accion, children }: { accion: string; children: React.ReactNode }) {
  return (
    <form action={accion} className="mb-4 flex flex-wrap items-end gap-2 rounded-xl border border-linea bg-superficie p-3 shadow-suave">
      {children}
      <button type="submit" className="btn btn-secundario btn-chico">
        <Icono nombre="filtro" tamano={16} /> Filtrar
      </button>
      <Link href={accion} className="btn btn-fantasma btn-chico">Limpiar</Link>
    </form>
  );
}

export function CampoBusqueda({ valor, placeholder = "Buscar…" }: { valor?: string; placeholder?: string }) {
  return (
    <label className="relative min-w-48 flex-1">
      <span className="sr-only">Buscar</span>
      <Icono nombre="buscar" tamano={16} className="absolute top-1/2 left-3 -translate-y-1/2 text-tinta-suave" />
      <input type="search" name="q" defaultValue={valor} placeholder={placeholder} className="campo min-h-9 py-1.5 pl-9 text-sm" />
    </label>
  );
}

export function SelectFiltro({ nombre, valor, opciones, etiqueta }: { nombre: string; valor?: string; opciones: [string, string][]; etiqueta: string }) {
  return (
    <label className="text-sm">
      <span className="sr-only">{etiqueta}</span>
      <select name={nombre} defaultValue={valor ?? ""} className="campo min-h-9 w-auto py-1.5 text-sm" aria-label={etiqueta}>
        {opciones.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
      </select>
    </label>
  );
}

export function SinPermiso() {
  return (
    <div className="rounded-xl border border-dashed border-linea bg-superficie px-6 py-14 text-center">
      <Icono nombre="lock" tamano={32} className="mx-auto text-tinta-suave" />
      <p className="mt-3 font-medium">No tenés permiso para ver esta sección</p>
      <p className="mt-1 text-sm text-tinta-suave">Pedile a un administrador que te lo habilite en Usuarios y permisos.</p>
    </div>
  );
}

export function primerValor(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

export function paginaDesde(v: string | string[] | undefined): number {
  const n = Number(primerValor(v));
  return Number.isInteger(n) && n > 0 ? Math.min(n, 10000) : 1;
}
