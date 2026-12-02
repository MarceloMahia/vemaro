import Link from "next/link";
import { cacheLife } from "next/cache";
import { Icono } from "@/components/ui/Icono";
import { armarArbol, conProductos } from "@/lib/categorias";
import { obtenerBloques, obtenerCategorias, obtenerConfiguracion, obtenerMetodos, obtenerPaginas } from "@/lib/repos/publico";
import { enlaceWhatsapp } from "@/lib/whatsapp";
import { Brillo, Ramita } from "./Adornos";
import { FormNewsletter } from "./FormNewsletter";
import { Logo } from "./Logo";

export async function Pie() {
  const [config, categorias, paginas, bloques, metodos] = await Promise.all([
    obtenerConfiguracion(),
    obtenerCategorias(),
    obtenerPaginas(),
    obtenerBloques(),
    obtenerMetodos(),
  ]);
  const arbol = conProductos(armarArbol(categorias));
  const wa = enlaceWhatsapp(config.whatsapp, config.whatsapp_mensaje ?? "¡Hola! Quería hacer una consulta.");
  const news = bloques.newsletter;
  const ubicacion = [config.direccion, config.ciudad, config.provincia].filter(Boolean).join(", ");

  return (
    <footer className="encastre relative mt-24 overflow-hidden border-t border-linea bg-superficie-2/60">
      <Ramita className="pointer-events-none absolute -top-2 -right-6 w-56 rotate-[8deg] text-salvia opacity-25 sm:w-72" />
      {news && (
        <section className="border-b border-linea" aria-labelledby="titulo-newsletter">
          <div className="contenedor grid gap-6 py-12 md:grid-cols-[1.2fr_1fr] md:items-center">
            <div>
              <p className="etiqueta mb-2 flex items-center gap-2"><Brillo className="h-3 w-3 text-arcilla" /> Newsletter</p>
              <h2 id="titulo-newsletter" className="titulo-display text-3xl sm:text-4xl">{news.titulo}</h2>
              {news.subtitulo && <p className="mt-2 max-w-prose text-tinta-suave">{news.subtitulo}</p>}
            </div>
            <FormNewsletter id="pie-newsletter" />
          </div>
        </section>
      )}

      <div className="contenedor grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div>
          <Logo nombre={config.nombre_comercial} logoUrl={config.logo_url} tamano="grande" />
          {config.eslogan && <p className="mt-5 font-display text-2xl leading-snug italic">{config.eslogan}</p>}
          {config.descripcion && <p className="mt-2 max-w-xs text-sm text-tinta-suave">{config.descripcion}</p>}
          <div className="mt-5 flex gap-1">
            {config.instagram && (
              <a href={`https://www.instagram.com/${config.instagram}/`} target="_blank" rel="noopener noreferrer" className="btn btn-fantasma btn-icono" aria-label={`Instagram @${config.instagram}`}>
                <Icono nombre="instagram" />
              </a>
            )}
            {config.facebook && (
              <a href={config.facebook.startsWith("http") ? config.facebook : `https://facebook.com/${config.facebook}`} target="_blank" rel="noopener noreferrer" className="btn btn-fantasma btn-icono" aria-label="Facebook">
                <Icono nombre="facebook" />
              </a>
            )}
            {config.tiktok && (
              <a href={`https://www.tiktok.com/@${config.tiktok}`} target="_blank" rel="noopener noreferrer" className="btn btn-fantasma btn-icono" aria-label={`TikTok @${config.tiktok}`}>
                <Icono nombre="tiktok" />
              </a>
            )}
            {wa && (
              <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-fantasma btn-icono" aria-label="WhatsApp">
                <Icono nombre="whatsapp" />
              </a>
            )}
          </div>
        </div>

        <nav aria-label="Tienda">
          <h2 className="etiqueta mb-4">Tienda</h2>
          <ul className="space-y-2 text-sm">
            <li><Link href="/productos" className="hover:text-salvia">Todos los productos</Link></li>
            {arbol.map((c) => (
              <li key={c.id}><Link href={`/categoria/${c.slug}`} className="hover:text-salvia">{c.nombre}</Link></li>
            ))}
            <li><Link href="/productos?solo_ofertas=1" className="hover:text-salvia">Ofertas</Link></li>
          </ul>
        </nav>

        <nav aria-label="Ayuda">
          <h2 className="etiqueta mb-4">Ayuda</h2>
          <ul className="space-y-2 text-sm">
            {paginas.filter((p) => p.en_pie).map((p) => (
              <li key={p.slug}><Link href={`/${p.slug}`} className="hover:text-salvia">{p.titulo}</Link></li>
            ))}
            <li><Link href="/preguntas-frecuentes" className="hover:text-salvia">Preguntas frecuentes</Link></li>
            <li><Link href="/contacto" className="hover:text-salvia">Contacto</Link></li>
            <li><Link href="/cuenta/pedidos" className="hover:text-salvia">Mis pedidos</Link></li>
          </ul>
        </nav>

        <div>
          <h2 className="etiqueta mb-4">Contacto</h2>
          <ul className="space-y-2.5 text-sm">
            {wa && (
              <li className="flex gap-2"><Icono nombre="whatsapp" tamano={18} className="mt-0.5 shrink-0 text-tinta-suave" />
                <a href={wa} target="_blank" rel="noopener noreferrer" className="hover:text-salvia">Escribinos por WhatsApp</a></li>
            )}
            {config.email && (
              <li className="flex gap-2"><Icono nombre="email" tamano={18} className="mt-0.5 shrink-0 text-tinta-suave" />
                <a href={`mailto:${config.email}`} className="break-all hover:text-salvia">{config.email}</a></li>
            )}
            {config.telefono && (
              <li className="flex gap-2"><Icono nombre="telefono" tamano={18} className="mt-0.5 shrink-0 text-tinta-suave" />
                <a href={`tel:${config.telefono.replace(/[^\d+]/g, "")}`} className="hover:text-salvia">{config.telefono}</a></li>
            )}
            {ubicacion && (
              <li className="flex gap-2"><Icono nombre="ubicacion" tamano={18} className="mt-0.5 shrink-0 text-tinta-suave" /><span>{ubicacion}</span></li>
            )}
            {config.horarios && (
              <li className="flex gap-2"><Icono nombre="reloj" tamano={18} className="mt-0.5 shrink-0 text-tinta-suave" /><span>{config.horarios}</span></li>
            )}
          </ul>
          {metodos.pago.length > 0 && (
            <>
              <h2 className="etiqueta mt-6 mb-2">Medios de pago</h2>
              <p className="text-sm text-tinta-suave">{metodos.pago.map((m) => m.nombre).join(" · ")}</p>
            </>
          )}
        </div>
      </div>

      <div className="border-t border-linea">
        <div className="contenedor flex flex-col gap-2 py-5 text-xs text-tinta-suave sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-1.5">
            © <Anio /> {config.nombre_comercial}. Hecho a mano con <Icono nombre="corazon" tamano={14} className="text-arcilla" titulo="amor" />
          </p>
          <p className="flex gap-4">
            <Link href="/cambios-y-devoluciones" className="hover:text-tinta">Botón de arrepentimiento</Link>
            <Link href="/terminos" className="hover:text-tinta">Términos</Link>
            <Link href="/privacidad" className="hover:text-tinta">Privacidad</Link>
          </p>
        </div>
      </div>
    </footer>
  );
}

async function Anio() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}
