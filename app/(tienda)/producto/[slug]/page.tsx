import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { JsonLd } from "@/components/tienda/JsonLd";
import { Migas } from "@/components/tienda/Migas";
import { FichaProducto } from "@/components/tienda/producto/FichaProducto";
import { EncabezadoSeccion, GrillaProductos } from "@/components/tienda/Seccion";
import { TarjetaProducto } from "@/components/tienda/TarjetaProducto";
import { VistosRecientemente } from "@/components/tienda/VistosRecientemente";
import { Icono } from "@/components/ui/Icono";
import { Markdown } from "@/components/ui/Markdown";
import { urlAbsoluta } from "@/lib/entorno";
import { obtenerConfiguracion, obtenerProducto, productosParaSitemap } from "@/lib/repos/publico";
import { ldProducto, resumir } from "@/lib/seo";

export async function generateStaticParams() {
  const productos = await productosParaSitemap();
  return productos.length ? productos.slice(0, 200).map((p) => ({ slug: p.slug })) : [{ slug: "producto" }];
}

export async function generateMetadata(props: PageProps<"/producto/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const p = await obtenerProducto(slug);
  if (!p) return { title: "Producto no encontrado", robots: { index: false } };
  const descripcion = p.seo_descripcion ?? resumir(p.descripcion_corta ?? p.descripcion) ?? p.nombre;
  const imagenes = p.imagenes.slice(0, 4).map((i) => ({ url: urlAbsoluta(i.url), alt: i.alt, width: i.ancho ?? undefined, height: i.alto ?? undefined }));
  return {
    title: p.seo_titulo ?? p.nombre,
    description: descripcion,
    alternates: { canonical: `/producto/${p.slug}` },
    openGraph: { title: p.seo_titulo ?? p.nombre, description: descripcion, url: `/producto/${p.slug}`, images: imagenes },
    twitter: { card: "summary_large_image", title: p.nombre, description: descripcion, images: imagenes.map((i) => i.url) },
  };
}

export default function PaginaProducto(props: PageProps<"/producto/[slug]">) {
  return (
    <Suspense fallback={<EsqueletoFicha />}>
      <Producto params={props.params} />
    </Suspense>
  );
}

function EsqueletoFicha() {
  return (
    <div className="contenedor grid gap-8 py-6 sm:py-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16" aria-busy="true" aria-label="Cargando producto">
      <div className="esqueleto aspect-[4/5] !rounded-[var(--radius-pieza)]" />
      <div className="space-y-4 pt-2"><div className="esqueleto h-4 w-1/2" /><div className="esqueleto h-12 w-3/4" /><div className="esqueleto h-8 w-1/3" /><div className="esqueleto h-40" /></div>
    </div>
  );
}

async function Producto({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [p, config] = await Promise.all([obtenerProducto(slug), obtenerConfiguracion()]);
  if (!p) notFound();

  const migas = [
    { nombre: "Tienda", href: "/productos" },
    ...p.ruta_categorias.map((c) => ({ nombre: c.nombre, href: `/categoria/${c.slug}` })),
    { nombre: p.nombre, href: `/producto/${p.slug}` },
  ];

  return (
    <>
      <JsonLd datos={ldProducto(p, config)} />
      <div className="contenedor py-6 sm:py-10">
        <FichaProducto
          p={p}
          whatsapp={config.whatsapp}
          mostrarStock={config.mostrar_stock}
          urlProducto={urlAbsoluta(`/producto/${p.slug}`)}
          migas={<Migas items={migas} />}
        />

        <div className="mt-16 grid gap-12 border-t border-linea pt-12 lg:grid-cols-[1.4fr_1fr] lg:gap-16">
          <section aria-labelledby="titulo-descripcion">
            <h2 id="titulo-descripcion" className="titulo-display text-3xl">Descripción</h2>
            <div className="mt-4 max-w-prose">
              {p.descripcion ? <Markdown texto={p.descripcion} /> : <p className="text-tinta-suave">{p.descripcion_corta}</p>}
            </div>
          </section>

          <aside className="space-y-8">
            {p.atributos.length > 0 && (
              <section aria-labelledby="titulo-ficha">
                <h2 id="titulo-ficha" className="etiqueta mb-3">Ficha técnica</h2>
                <dl className="divide-y divide-linea rounded-2xl border border-linea bg-superficie">
                  {p.atributos.map((a) => (
                    <div key={a.slug} className="flex justify-between gap-4 px-4 py-3 text-sm">
                      <dt className="text-tinta-suave">{a.nombre}</dt>
                      <dd className="text-right">{a.valores.join(", ")}{a.unidad ? ` ${a.unidad}` : ""}</dd>
                    </div>
                  ))}
                  {p.modo_stock !== "inmediato" && p.dias_elaboracion ? (
                    <div className="flex justify-between gap-4 px-4 py-3 text-sm">
                      <dt className="text-tinta-suave">Elaboración</dt>
                      <dd>{p.dias_elaboracion} días</dd>
                    </div>
                  ) : null}
                </dl>
              </section>
            )}
            <section className="space-y-2 text-sm" aria-label="Información de compra">
              <Link href="/envios" className="flex items-center gap-3 rounded-xl px-1 py-2 hover:text-salvia">
                <Icono nombre="truck" tamano={20} className="text-tinta-suave" /> Envíos y retiros
              </Link>
              <Link href="/cambios-y-devoluciones" className="flex items-center gap-3 rounded-xl px-1 py-2 hover:text-salvia">
                <Icono nombre="actualizar" tamano={20} className="text-tinta-suave" /> Cambios y devoluciones
              </Link>
              <Link href="/preguntas-frecuentes" className="flex items-center gap-3 rounded-xl px-1 py-2 hover:text-salvia">
                <Icono nombre="pregunta" tamano={20} className="text-tinta-suave" /> Cuidados y preguntas frecuentes
              </Link>
            </section>
            {p.etiquetas.length > 0 && (
              <ul className="flex flex-wrap gap-2" aria-label="Etiquetas">
                {p.etiquetas.map((e) => (
                  <li key={e} className="rounded-full bg-superficie-2 px-3 py-1 text-xs text-tinta-suave">#{e}</li>
                ))}
              </ul>
            )}
          </aside>
        </div>

        {p.relacionados.length > 0 && (
          <section className="mt-20" aria-labelledby="titulo-relacionados">
            <EncabezadoSeccion id="titulo-relacionados" etiqueta="También te puede gustar" titulo="Productos relacionados" />
            <GrillaProductos>
              {p.relacionados.slice(0, 4).map((r) => <TarjetaProducto key={r.id} p={r} />)}
            </GrillaProductos>
          </section>
        )}

        <VistosRecientemente excluir={p.slug} />
      </div>
    </>
  );
}
