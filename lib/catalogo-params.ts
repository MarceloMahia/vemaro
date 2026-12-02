import type { ParametrosCatalogo } from "@/lib/repos/publico";

// Parámetros reservados de la URL del catálogo; el resto se interpreta como filtro de atributo (?aroma=lavanda,coco).
const RESERVADOS = new Set(["q", "categoria", "orden", "precio_min", "precio_max", "disponibilidad", "personalizable", "solo_ofertas", "pagina", "novedades"]);
const ORDENES = ["destacados", "recientes", "precio_asc", "precio_desc", "mas_vendidos"] as const;
export const POR_PAGINA = 12;

export type BusquedaUrl = Record<string, string | string[] | undefined>;

function primero(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

function numeroValido(v: string | undefined): number | undefined {
  if (!v) return undefined;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 && n < 1e9 ? Math.floor(n) : undefined;
}

/** Traduce la URL a parámetros de catalogo_buscar(), descartando lo inválido. */
export function leerParametros(sp: BusquedaUrl, categoriaFija?: string): ParametrosCatalogo {
  const atributos: Record<string, string[]> = {};
  for (const [clave, valor] of Object.entries(sp)) {
    if (RESERVADOS.has(clave) || !/^[a-z0-9-]{1,40}$/.test(clave)) continue;
    const valores = (Array.isArray(valor) ? valor : String(valor ?? "").split(","))
      .flatMap((v) => v.split(","))
      .map((v) => v.trim())
      .filter((v) => /^[a-z0-9-]{1,60}$/.test(v));
    if (valores.length) atributos[clave] = [...new Set(valores)].slice(0, 20);
  }
  const orden = primero(sp.orden);
  const disponibilidad = primero(sp.disponibilidad);
  const categoria = categoriaFija ?? primero(sp.categoria);
  const pagina = numeroValido(primero(sp.pagina));
  return {
    texto: primero(sp.q)?.slice(0, 100) || undefined,
    categoria: categoria && /^[a-z0-9-]{1,80}$/.test(categoria) ? categoria : undefined,
    orden: ORDENES.includes(orden as (typeof ORDENES)[number]) ? (orden as ParametrosCatalogo["orden"]) : undefined,
    precio_min: numeroValido(primero(sp.precio_min)),
    precio_max: numeroValido(primero(sp.precio_max)),
    disponibilidad: disponibilidad === "disponible" || disponibilidad === "a_pedido" ? disponibilidad : undefined,
    personalizable: primero(sp.personalizable) === "1" || undefined,
    solo_ofertas: primero(sp.solo_ofertas) === "1" || undefined,
    solo_novedades: primero(sp.novedades) === "1" || undefined,
    atributos: Object.keys(atributos).length ? atributos : undefined,
    pagina: pagina && pagina > 0 ? Math.min(pagina, 500) : 1,
    por_pagina: POR_PAGINA,
  };
}

/** Arma la URL del catálogo con los parámetros dados (para paginación y quitar filtros). */
export function urlCatalogo(base: string, p: ParametrosCatalogo, cambios: Partial<ParametrosCatalogo> & { quitarAtributo?: [string, string] } = {}): string {
  const final = { ...p, ...cambios };
  const sp = new URLSearchParams();
  if (final.texto) sp.set("q", final.texto);
  if (final.categoria && !base.startsWith("/categoria/")) sp.set("categoria", final.categoria);
  if (final.orden) sp.set("orden", final.orden);
  if (final.precio_min !== undefined) sp.set("precio_min", String(final.precio_min));
  if (final.precio_max !== undefined) sp.set("precio_max", String(final.precio_max));
  if (final.disponibilidad) sp.set("disponibilidad", final.disponibilidad);
  if (final.personalizable) sp.set("personalizable", "1");
  if (final.solo_ofertas) sp.set("solo_ofertas", "1");
  if (final.solo_novedades) sp.set("novedades", "1");
  for (const [k, vals] of Object.entries(final.atributos ?? {})) {
    const restantes = cambios.quitarAtributo?.[0] === k ? vals.filter((v) => v !== cambios.quitarAtributo?.[1]) : vals;
    if (restantes.length) sp.set(k, restantes.join(","));
  }
  if (final.pagina && final.pagina > 1) sp.set("pagina", String(final.pagina));
  const q = sp.toString();
  return q ? `${base}?${q}` : base;
}

export const NOMBRES_ORDEN: Record<string, string> = {
  destacados: "Destacados",
  recientes: "Más recientes",
  precio_asc: "Menor precio",
  precio_desc: "Mayor precio",
  mas_vendidos: "Más vendidos",
};
