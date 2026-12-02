import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Catalogo, EsqueletoCatalogo } from "@/components/tienda/catalogo/Catalogo";
import { Migas } from "@/components/tienda/Migas";
import { rutaCategoria } from "@/lib/categorias";
import { leerParametros, type BusquedaUrl } from "@/lib/catalogo-params";
import { obtenerCategorias } from "@/lib/repos/publico";
import { resumir } from "@/lib/seo";

export async function generateStaticParams() {
  const categorias = await obtenerCategorias();
  return categorias.length ? categorias.map((c) => ({ slug: c.slug })) : [{ slug: "velas" }];
}

export async function generateMetadata(props: PageProps<"/categoria/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const c = (await obtenerCategorias()).find((x) => x.slug === slug);
  if (!c) return { title: "Categoría no encontrada" };
  const descripcion = c.seo_descripcion ?? resumir(c.descripcion) ?? `${c.nombre} hechos a mano.`;
  return {
    title: c.seo_titulo ?? c.nombre,
    description: descripcion,
    alternates: { canonical: `/categoria/${c.slug}` },
    // Una categoría todavía sin productos no se indexa (contenido vacío); vuelve a indexarse sola al cargar productos
    ...(c.cantidad > 0 ? {} : { robots: { index: false, follow: true } }),
    // Imagen para compartir: la de la categoría o, si no tiene, la de la marca (antes quedaba sin imagen)
    openGraph: { title: c.seo_titulo ?? c.nombre, description: descripcion, url: `/categoria/${c.slug}`, images: [c.imagen_url ?? "/opengraph-image"] },
    twitter: { card: "summary_large_image", title: c.seo_titulo ?? c.nombre, description: descripcion, images: [c.imagen_url ?? "/opengraph-image"] },
  };
}

export default function PaginaCategoria(props: PageProps<"/categoria/[slug]">) {
  // params se lee dentro del límite de carga (Partial Prefetching): la estructura de la página no queda atada a una categoría
  return (
    <Suspense fallback={<div className="contenedor py-8 sm:py-12"><div className="esqueleto mb-10 h-28 max-w-xl" /><EsqueletoCatalogo /></div>}>
      <Categoria params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Categoria({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<BusquedaUrl> }) {
  const { slug } = await params;
  const categorias = await obtenerCategorias();
  const ruta = rutaCategoria(categorias, slug);
  const actual = ruta.at(-1);
  if (!actual) notFound();
  const hijas = categorias.filter((c) => c.padre_id === actual.id && c.cantidad > 0);
  const hermanas = actual.padre_id ? categorias.filter((c) => c.padre_id === actual.padre_id && c.cantidad > 0) : [];

  return (
    <div className="contenedor py-8 sm:py-12">
      <Migas items={[{ nombre: "Tienda", href: "/productos" }, ...ruta.map((c) => ({ nombre: c.nombre, href: `/categoria/${c.slug}` }))]} />
      <header className="mt-6 mb-10">
        <h1 className="titulo-display text-5xl sm:text-6xl">{actual.nombre}</h1>
        {actual.descripcion && <p className="mt-3 max-w-2xl text-tinta-suave">{actual.descripcion}</p>}
        {(hijas.length > 0 || hermanas.length > 1) && (
          <ul className="mt-6 flex flex-wrap gap-2" aria-label="Subcategorías">
            {(hijas.length ? hijas : hermanas).map((c) => (
              <li key={c.id}>
                <Link
                  href={`/categoria/${c.slug}`}
                  aria-current={c.slug === slug ? "page" : undefined}
                  className={`inline-flex rounded-full border px-4 py-2 text-sm transition ${c.slug === slug ? "border-tinta bg-tinta text-fondo" : "border-linea bg-superficie hover:border-tinta/40"}`}
                >
                  {c.nombre} <span className={`ml-1.5 ${c.slug === slug ? "opacity-80" : "text-tinta-suave"}`}>{c.cantidad}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </header>
      <Suspense fallback={<EsqueletoCatalogo />}>
        <Resultados slug={slug} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Resultados({ slug, searchParams }: { slug: string; searchParams: Promise<BusquedaUrl> }) {
  const p = leerParametros(await searchParams, slug);
  return <Catalogo base={`/categoria/${slug}`} p={p} conCategorias={false} />;
}
