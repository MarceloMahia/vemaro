import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Migas } from "@/components/tienda/Migas";
import { Markdown } from "@/components/ui/Markdown";
import { fecha } from "@/lib/formato";
import { obtenerPagina, obtenerPaginas } from "@/lib/repos/publico";

// Páginas institucionales y políticas editables desde el panel: /nosotros, /envios, /cambios-y-devoluciones…
export async function generateStaticParams() {
  const paginas = await obtenerPaginas();
  return paginas.length ? paginas.map((p) => ({ pagina: p.slug })) : [{ pagina: "nosotros" }];
}

export async function generateMetadata(props: PageProps<"/[pagina]">): Promise<Metadata> {
  const { pagina } = await props.params;
  const p = await obtenerPagina(pagina);
  if (!p) return { title: "Página no encontrada" };
  return {
    title: p.seo_titulo ?? p.titulo,
    description: p.seo_descripcion ?? p.resumen ?? undefined,
    alternates: { canonical: `/${p.slug}` },
  };
}

export default async function PaginaInstitucional(props: PageProps<"/[pagina]">) {
  const { pagina } = await props.params;
  const p = await obtenerPagina(pagina);
  if (!p) notFound();
  return (
    <article className="contenedor max-w-3xl py-10 sm:py-14">
      <Migas items={[{ nombre: p.titulo, href: `/${p.slug}` }]} />
      <header className="mt-6 mb-10">
        <h1 className="titulo-display text-5xl sm:text-6xl">{p.titulo}</h1>
        {p.resumen && <p className="mt-4 text-lg text-tinta-suave">{p.resumen}</p>}
      </header>
      <Markdown texto={p.cuerpo} />
      <p className="mt-12 text-xs text-tinta-suave">Última actualización: {fecha(p.actualizado)}</p>
    </article>
  );
}
