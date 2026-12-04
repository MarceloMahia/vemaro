import { NextResponse, type NextRequest } from "next/server";
import { obtenerProducto } from "@/lib/repos/publico";
import type { TarjetaProducto } from "@/lib/tipos";

/**
 * Datos actualizados de los productos vistos recientemente (los slugs vienen del navegador). Usa la misma lectura
 * cacheada de la ficha; los que ya no están publicados se omiten. Se cachea unos minutos en la CDN.
 */
export async function GET(request: NextRequest) {
  const slugs = (request.nextUrl.searchParams.get("slugs") ?? "")
    .split(",")
    .filter((s) => /^[a-z0-9-]{1,160}$/.test(s))
    .slice(0, 12);
  const productos = await Promise.all(slugs.map((s) => obtenerProducto(s)));
  const tarjetas: TarjetaProducto[] = productos.flatMap((p) =>
    p
      ? [{
          id: p.id,
          nombre: p.nombre,
          slug: p.slug,
          descripcion_corta: p.descripcion_corta,
          precio_lista: p.precio_lista,
          precio_final: p.precio_final,
          disponibilidad: p.disponibilidad,
          stock: null,
          modo_stock: p.modo_stock,
          dias_elaboracion: p.dias_elaboracion,
          destacado: p.destacado,
          personalizable: p.personalizable,
          es_nuevo: p.es_nuevo,
          etiquetas: p.etiquetas,
          variantes: p.variantes.length,
          ventas: 0,
          imagenes: p.imagenes.slice(0, 2),
          categoria: p.ruta_categorias.at(-1) ? { nombre: p.ruta_categorias.at(-1)!.nombre, slug: p.ruta_categorias.at(-1)!.slug } : null,
        }]
      : [],
  );
  return NextResponse.json(tarjetas, { headers: { "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=600" } });
}
