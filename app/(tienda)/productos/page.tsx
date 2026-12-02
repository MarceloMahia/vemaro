import type { Metadata } from "next";
import { Suspense } from "react";
import { Catalogo, EsqueletoCatalogo } from "@/components/tienda/catalogo/Catalogo";
import { Migas } from "@/components/tienda/Migas";
import { leerParametros, type BusquedaUrl } from "@/lib/catalogo-params";

const DESCRIPCION =
  "Regalos, souvenirs y deco para el hogar hechos a mano: velas aromáticas de soja, piezas de yeso, kits de regalo y productos personalizados. Filtrá por aroma, color, tamaño y precio.";

export async function generateMetadata(props: PageProps<"/productos">): Promise<Metadata> {
  const { q } = await props.searchParams;
  const busqueda = typeof q === "string" ? q.trim().slice(0, 60) : "";
  return {
    title: busqueda ? `Resultados para «${busqueda}»` : "Tienda: regalos, souvenirs, deco y velas aromáticas",
    description: DESCRIPCION,
    // Filtros, orden y páginas apuntan a la tienda completa; los resultados de búsqueda no se indexan
    alternates: { canonical: "/productos" },
    ...(busqueda ? { robots: { index: false, follow: true } } : {}),
  };
}

export default function PaginaProductos(props: PageProps<"/productos">) {
  return (
    <div className="contenedor py-8 sm:py-12">
      <Migas items={[{ nombre: "Tienda", href: "/productos" }]} />
      <header className="mt-6 mb-10 max-w-2xl">
        <h1 className="titulo-display text-5xl sm:text-6xl">Tienda</h1>
        <p className="mt-3 text-tinta-suave">Regalos, souvenirs, deco para el hogar y velas aromáticas, hechos a mano.</p>
      </header>
      <Suspense fallback={<EsqueletoCatalogo />}>
        <Resultados searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

async function Resultados({ searchParams }: { searchParams: Promise<BusquedaUrl> }) {
  const p = leerParametros(await searchParams);
  return <Catalogo base="/productos" p={p} conCategorias />;
}
