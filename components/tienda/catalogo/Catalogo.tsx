import Link from "next/link";
import { Suspense } from "react";
import { GrillaProductos } from "@/components/tienda/Seccion";
import { TarjetaProducto } from "@/components/tienda/TarjetaProducto";
import { Icono } from "@/components/ui/Icono";
import { armarArbol, type NodoCategoria } from "@/lib/categorias";
import { NOMBRES_ORDEN, POR_PAGINA, urlCatalogo } from "@/lib/catalogo-params";
import { moneda, pluralizar } from "@/lib/formato";
import { buscarCatalogo, obtenerCategorias, obtenerFiltros, type ParametrosCatalogo } from "@/lib/repos/publico";
import { PanelFiltros } from "./PanelFiltros";
import { SelectorOrden } from "./SelectorOrden";

/** Listado con filtros, orden y paginación. Lo usan /productos y /categoria/[slug]. */
export async function Catalogo({ base, p, conCategorias }: { base: string; p: ParametrosCatalogo; conCategorias: boolean }) {
  const [resultado, filtros, categorias] = await Promise.all([
    buscarCatalogo(p),
    obtenerFiltros(p.categoria),
    conCategorias ? obtenerCategorias() : Promise.resolve([]),
  ]);
  const paginas = Math.max(1, Math.ceil(resultado.total / (p.por_pagina ?? POR_PAGINA)));
  const pagina = Math.min(p.pagina ?? 1, paginas);

  const listaCategorias: { slug: string; nombre: string; nivel: number; cantidad: number }[] = [];
  const aplanar = (nodos: NodoCategoria[], nivel: number) =>
    nodos.forEach((n) => {
      if (n.cantidad > 0) listaCategorias.push({ slug: n.slug, nombre: n.nombre, nivel, cantidad: n.cantidad });
      aplanar(n.hijas, nivel + 1);
    });
  if (conCategorias) aplanar(armarArbol(categorias), 0);

  const chips: { texto: string; href: string }[] = [];
  if (p.texto) chips.push({ texto: `“${p.texto}”`, href: urlCatalogo(base, p, { texto: undefined, pagina: 1 }) });
  if (conCategorias && p.categoria) {
    const c = categorias.find((x) => x.slug === p.categoria);
    if (c) chips.push({ texto: c.nombre, href: urlCatalogo(base, p, { categoria: undefined, pagina: 1 }) });
  }
  if (p.disponibilidad) chips.push({ texto: p.disponibilidad === "disponible" ? "Entrega inmediata" : "Por encargo", href: urlCatalogo(base, p, { disponibilidad: undefined, pagina: 1 }) });
  if (p.precio_min !== undefined) chips.push({ texto: `Desde ${moneda(p.precio_min)}`, href: urlCatalogo(base, p, { precio_min: undefined, pagina: 1 }) });
  if (p.precio_max !== undefined) chips.push({ texto: `Hasta ${moneda(p.precio_max)}`, href: urlCatalogo(base, p, { precio_max: undefined, pagina: 1 }) });
  if (p.solo_ofertas) chips.push({ texto: "En oferta", href: urlCatalogo(base, p, { solo_ofertas: undefined, pagina: 1 }) });
  if (p.personalizable) chips.push({ texto: "Personalizables", href: urlCatalogo(base, p, { personalizable: undefined, pagina: 1 }) });
  if (p.solo_novedades) chips.push({ texto: "Novedades", href: urlCatalogo(base, p, { solo_novedades: undefined, pagina: 1 }) });
  for (const [attr, vals] of Object.entries(p.atributos ?? {})) {
    const f = filtros.find((x) => x.slug === attr);
    for (const v of vals) {
      const nombre = f?.valores.find((x) => x.slug === v)?.valor ?? v;
      chips.push({ texto: nombre, href: urlCatalogo(base, p, { quitarAtributo: [attr, v], pagina: 1 }) });
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[15rem_1fr] lg:gap-12">
      <aside className="lg:sticky lg:top-28 lg:max-h-[calc(100dvh-8rem)] lg:self-start lg:overflow-y-auto lg:pr-2">
        <PanelFiltros base={base} p={p} filtros={filtros} rango={resultado.precio} categorias={conCategorias ? listaCategorias : undefined} />
      </aside>

      <div>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-linea pb-4">
          <p className="text-sm text-tinta-suave" aria-live="polite">
            {pluralizar(resultado.total, "producto")}
            {p.orden && p.orden !== "destacados" && <span className="hidden sm:inline"> · {NOMBRES_ORDEN[p.orden]}</span>}
          </p>
          <Suspense>
            <SelectorOrden actual={p.orden} />
          </Suspense>
        </div>

        {chips.length > 0 && (
          <ul className="mb-6 flex flex-wrap gap-2" aria-label="Filtros aplicados">
            {chips.map((c) => (
              <li key={c.href + c.texto}>
                <Link href={c.href} className="inline-flex items-center gap-1.5 rounded-full border border-linea bg-superficie px-3 py-1.5 text-sm hover:border-tinta/40" aria-label={`Quitar filtro ${c.texto}`}>
                  {c.texto} <Icono nombre="cerrar" tamano={14} />
                </Link>
              </li>
            ))}
            <li>
              <Link href={base} className="inline-flex items-center px-2 py-1.5 text-sm text-salvia underline-offset-4 hover:underline">Limpiar todo</Link>
            </li>
          </ul>
        )}

        {resultado.items.length === 0 ? (
          <div className="tarjeta flex flex-col items-center px-6 py-16 text-center">
            <Icono nombre="vela" tamano={40} trazo={1.2} className="text-tinta-suave" />
            <h2 className="mt-4 font-display text-3xl">No encontramos productos</h2>
            <p className="mt-2 max-w-md text-tinta-suave">Probá con menos filtros o con otras palabras. También podés escribirnos: muchas piezas las hacemos a pedido.</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link href="/productos" className="btn btn-primario">Ver todos los productos</Link>
              <Link href="/contacto" className="btn btn-secundario">Hacer una consulta</Link>
            </div>
          </div>
        ) : (
          <>
            {/* Título para lectores de pantalla: ordena los niveles (h1 de la página → h2 → h3 de cada producto) */}
            <h2 className="sr-only">Productos</h2>
            <GrillaProductos>
              {resultado.items.map((prod, i) => (
                <TarjetaProducto key={prod.id} p={prod} prioridad={i < 2} />
              ))}
            </GrillaProductos>
          </>
        )}

        {paginas > 1 && (
          <nav aria-label="Paginación" className="mt-14 flex items-center justify-center gap-1">
            {pagina > 1 ? (
              <Link href={urlCatalogo(base, p, { pagina: pagina - 1 })} className="btn btn-fantasma btn-icono" aria-label="Página anterior" rel="prev">
                <Icono nombre="izquierda" />
              </Link>
            ) : (
              <span className="btn btn-fantasma btn-icono opacity-30" aria-hidden="true"><Icono nombre="izquierda" /></span>
            )}
            {Array.from({ length: paginas }, (_, i) => i + 1)
              .filter((n) => n === 1 || n === paginas || Math.abs(n - pagina) <= 1)
              .map((n, i, arr) => (
                <span key={n} className="flex items-center">
                  {i > 0 && n - arr[i - 1] > 1 && <span className="px-1 text-tinta-suave">…</span>}
                  <Link
                    href={urlCatalogo(base, p, { pagina: n })}
                    aria-current={n === pagina ? "page" : undefined}
                    className={`flex h-10 min-w-10 items-center justify-center rounded-full px-3 text-sm ${n === pagina ? "bg-tinta text-fondo" : "hover:bg-tinta/5"}`}
                  >
                    {n}
                  </Link>
                </span>
              ))}
            {pagina < paginas ? (
              <Link href={urlCatalogo(base, p, { pagina: pagina + 1 })} className="btn btn-fantasma btn-icono" aria-label="Página siguiente" rel="next">
                <Icono nombre="derecha" />
              </Link>
            ) : (
              <span className="btn btn-fantasma btn-icono opacity-30" aria-hidden="true"><Icono nombre="derecha" /></span>
            )}
          </nav>
        )}
      </div>
    </div>
  );
}

export function EsqueletoCatalogo() {
  return (
    <div className="grid gap-8 lg:grid-cols-[15rem_1fr] lg:gap-12" aria-busy="true" aria-label="Cargando productos">
      <div className="hidden space-y-4 lg:block">
        {Array.from({ length: 5 }, (_, i) => <div key={i} className="esqueleto h-24" />)}
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i}>
            <div className="esqueleto aspect-[4/5] !rounded-[var(--radius-pieza)]" />
            <div className="esqueleto mt-3 h-4 w-1/3" />
            <div className="esqueleto mt-2 h-5 w-3/4" />
          </div>
        ))}
      </div>
    </div>
  );
}
