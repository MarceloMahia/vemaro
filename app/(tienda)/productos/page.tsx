import type { Metadata } from "next";
import { Suspense } from "react";
import { Catalogo, EsqueletoCatalogo } from "@/components/tienda/catalogo/Catalogo";
import { Migas } from "@/components/tienda/Migas";
import { leerParametros, type BusquedaUrl } from "@/lib/catalogo-params";

export const metadata: Metadata = {
  title: "Tienda: velas artesanales y artesanías de yeso",
  description:
    "Comprá velas artesanales de soja, velas aromáticas y decorativas, artesanías de yeso, kits de regalo y souvenirs hechos a mano. Filtrá por aroma, color, tamaño y precio.",
  alternates: { canonical: "/productos" },
};

export default function PaginaProductos(props: PageProps<"/productos">) {
  return (
    <div className="contenedor py-8 sm:py-12">
      <Migas items={[{ nombre: "Tienda", href: "/productos" }]} />
      <header className="mt-6 mb-10 max-w-2xl">
        <h1 className="titulo-display text-5xl sm:text-6xl">Tienda</h1>
        <p className="mt-3 text-tinta-suave">Velas de soja, piezas de yeso y regalos hechos a mano, en tandas pequeñas.</p>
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
