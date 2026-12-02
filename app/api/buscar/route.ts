import { NextResponse, type NextRequest } from "next/server";
import { buscarCatalogo, obtenerCategorias } from "@/lib/repos/publico";
import { sinTildes } from "@/lib/texto";

export type SugerenciasBusqueda = {
  total: number;
  productos: { slug: string; nombre: string; precio_final: number; precio_lista: number; desde: boolean; imagen: string | null; categoria: string | null }[];
  categorias: { slug: string; nombre: string; cantidad: number }[];
};

const VACIO: SugerenciasBusqueda = { total: 0, productos: [], categorias: [] };

/**
 * Sugerencias del buscador mientras se escribe: hasta 6 productos publicados y las categorías que coinciden.
 * Usa la misma búsqueda del catálogo (cacheada e invalidada desde el panel) y se cachea unos minutos en la CDN.
 */
export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 60);
  if (q.length < 2) return NextResponse.json(VACIO);
  const [resultado, categorias] = await Promise.all([buscarCatalogo({ texto: q, por_pagina: 6 }), obtenerCategorias()]);
  const buscado = sinTildes(q);
  const cuerpo: SugerenciasBusqueda = {
    total: resultado.total,
    productos: resultado.items.map((p) => ({
      slug: p.slug,
      nombre: p.nombre,
      precio_final: p.precio_final,
      precio_lista: p.precio_lista,
      desde: p.variantes > 1,
      imagen: p.imagenes[0]?.url ?? null,
      categoria: p.categoria?.nombre ?? null,
    })),
    categorias: categorias
      .filter((c) => c.cantidad > 0 && sinTildes(c.nombre).includes(buscado))
      .slice(0, 3)
      .map((c) => ({ slug: c.slug, nombre: c.nombre, cantidad: c.cantidad })),
  };
  return NextResponse.json(cuerpo, { headers: { "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=600" } });
}
