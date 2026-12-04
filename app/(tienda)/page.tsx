import Link from "next/link";
import { Brillo, Cinta, Ramita, SelloMarca } from "@/components/tienda/Adornos";
import { EncabezadoSeccion, GrillaProductos } from "@/components/tienda/Seccion";
import { JsonLd } from "@/components/tienda/JsonLd";
import { TarjetaProducto } from "@/components/tienda/TarjetaProducto";
import { VistosRecientemente } from "@/components/tienda/VistosRecientemente";
import { Foto } from "@/components/ui/Foto";
import { Icono } from "@/components/ui/Icono";
import { armarArbol } from "@/lib/categorias";
import {
  buscarCatalogo,
  obtenerBanners,
  obtenerBloques,
  obtenerCategorias,
  obtenerConfiguracion,
  obtenerGaleria,
  obtenerTestimonios,
  type Banner,
} from "@/lib/repos/publico";
import { ldNegocio, ldSitio } from "@/lib/seo";
import type { Bloque, TarjetaProducto as Tarjeta } from "@/lib/tipos";
import { enlaceWhatsapp } from "@/lib/whatsapp";

export default async function Inicio() {
  const [config, bloques, banners, categorias, destacados, ofertas, novedades, masVendidos, galeria, testimonios] =
    await Promise.all([
      obtenerConfiguracion(),
      obtenerBloques(),
      obtenerBanners(),
      obtenerCategorias(),
      buscarCatalogo({ solo_destacados: true, por_pagina: 8 }),
      buscarCatalogo({ solo_ofertas: true, por_pagina: 4, orden: "destacados" }),
      buscarCatalogo({ orden: "recientes", por_pagina: 8 }),
      buscarCatalogo({ orden: "mas_vendidos", por_pagina: 4 }),
      obtenerGaleria(),
      obtenerTestimonios(),
    ]);

  const raices = armarArbol(categorias).filter((c) => c.cantidad > 0);
  const portadasCategorias = await Promise.all(
    raices.slice(0, 4).map(async (c) => {
      if (c.imagen_url) return c.imagen_url;
      const r = await buscarCatalogo({ categoria: c.slug, por_pagina: 4, orden: "destacados" });
      return r.items.find((i) => i.imagenes[0])?.imagenes[0].url ?? null;
    }),
  );
  const wa = enlaceWhatsapp(config.whatsapp, "¡Hola! Quiero hacer un pedido personalizado.");
  // La foto «viaja» de la tarjeta a la ficha con un nombre de transición; si el mismo producto aparece en
  // varias secciones, solo la primera tarjeta lo lleva (un nombre repetido anula la animación).
  const conNombre = new Set<string>();
  const marcar = (items: Tarjeta[]) =>
    items.map((p) => {
      const transicion = !conNombre.has(p.slug);
      conNombre.add(p.slug);
      return { p, transicion };
    });
  const listaDestacados = marcar(destacados.items);
  const listaOfertas = marcar(ofertas.items);
  const listaNovedades = marcar(novedades.items.slice(0, 4));
  const listaMasVendidos = marcar(masVendidos.items.filter((p) => p.ventas > 0));
  const fotosPortada = destacados.items.flatMap((p) => p.imagenes.slice(0, 1)).slice(0, 3);

  return (
    <>
      <JsonLd datos={[ldNegocio(config), ldSitio(config)]} />
      {/* Activa el encastre suave al desplazarse (solo en la portada; ver .encastre en globals.css) */}
      <span data-encastre hidden />

      {banners.length > 0 ? (
        <Banners banners={banners} />
      ) : (
        <Portada bloque={bloques.portada} fotos={fotosPortada.map((f) => f.url)} nombre={config.nombre_comercial} />
      )}

      <Cinta frases={(bloques.cinta?.cuerpo ?? "").split("\n").map((f) => f.trim()).filter(Boolean)} />

      {bloques.beneficios && <Beneficios bloque={bloques.beneficios} />}

      {raices.length > 0 && (
        <section className="revelar encastre contenedor mt-20 sm:mt-28" aria-labelledby="titulo-categorias">
          <EncabezadoSeccion id="titulo-categorias" etiqueta="Explorá" titulo="Categorías" enlace={{ href: "/productos", texto: "Ver toda la tienda" }} />
          <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {raices.slice(0, 4).map((c, i) => (
              <Link key={c.id} href={`/categoria/${c.slug}`} className="group block">
                <div className="arco relative aspect-[3/4] bg-superficie-2">
                  <Foto src={portadasCategorias[i]} alt={c.nombre} sizes="(min-width: 1024px) 24vw, 48vw" className="transition duration-700 group-hover:scale-[1.04]" />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/0 to-black/0" />
                  <span className="absolute inset-x-0 bottom-0 p-4 text-white sm:p-5">
                    <Brillo className="mb-2 h-4 w-4 -translate-y-1 text-white opacity-0 transition duration-500 group-hover:translate-y-0 group-hover:opacity-90" />
                    <span className="block font-display text-2xl leading-tight sm:text-3xl">{c.nombre}</span>
                    <span className="text-xs tracking-[0.18em] uppercase opacity-85">{c.cantidad} {c.cantidad === 1 ? "pieza" : "piezas"}</span>
                  </span>
                </div>
                {c.hijas.length > 0 && (
                  <p className="mt-3 line-clamp-2 text-sm text-tinta-suave">{c.hijas.map((h) => h.nombre).join(" · ")}</p>
                )}
              </Link>
            ))}
          </div>
        </section>
      )}

      {destacados.items.length > 0 && (
        <SeccionProductos id="destacados" etiqueta="Selección del taller" titulo="Destacados" productos={listaDestacados} enlace={{ href: "/productos?orden=destacados", texto: "Ver todos" }} />
      )}

      {ofertas.items.length > 0 && (
        <section className="revelar encastre mt-20 sm:mt-28" aria-labelledby="titulo-ofertas">
          <div className="bg-arcilla-suave/70 py-14 sm:py-20">
            <div className="contenedor">
              <EncabezadoSeccion id="titulo-ofertas" etiqueta="Por tiempo limitado" titulo="Ofertas y promociones" enlace={{ href: "/productos?solo_ofertas=1", texto: "Ver todas las ofertas" }} />
              <GrillaProductos>
                {listaOfertas.map(({ p, transicion }) => <TarjetaProducto key={p.id} p={p} transicion={transicion} />)}
              </GrillaProductos>
            </div>
          </div>
        </section>
      )}

      {bloques.personalizados && <Personalizados bloque={bloques.personalizados} whatsapp={wa} />}

      {novedades.items.length > 0 && (
        <SeccionProductos id="novedades" etiqueta="Recién salidas del taller" titulo="Novedades" productos={listaNovedades} enlace={{ href: "/productos?orden=recientes", texto: "Ver novedades" }} />
      )}

      {masVendidos.items.some((p) => p.ventas > 0) && (
        <SeccionProductos id="mas-vendidos" etiqueta="Los que más se llevan" titulo="Más vendidos" productos={listaMasVendidos} enlace={{ href: "/productos?orden=mas_vendidos", texto: "Ver ranking" }} />
      )}

      {/* Solo para quien ya miró productos en este navegador (no carga nada si no hay) */}
      <div className="contenedor">
        <VistosRecientemente />
      </div>

      {bloques.nosotros_resumen && <Nosotros bloque={bloques.nosotros_resumen} />}

      {galeria.length > 0 && (
        <section className="revelar encastre contenedor mt-20 sm:mt-28" aria-labelledby="titulo-galeria">
          <EncabezadoSeccion id="titulo-galeria" etiqueta="Galería" titulo={bloques.galeria?.titulo ?? "Trabajos realizados"} bajada={bloques.galeria?.subtitulo} />
          <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
            {galeria.slice(0, 6).map((g, i) => (
              <li key={g.id} className={`relative overflow-hidden rounded-[var(--radius-pieza)] bg-superficie-2 ${i === 0 ? "row-span-2 aspect-[3/4] md:aspect-auto" : "aspect-square"}`}>
                <figure className="h-full">
                  <Foto src={g.imagen_url} alt={g.titulo ?? "Trabajo realizado"} sizes="(min-width: 768px) 32vw, 48vw" />
                  {(g.titulo || g.descripcion) && (
                    <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/55 to-transparent p-3 text-sm text-white">
                      {g.titulo && <span className="block font-medium">{g.titulo}</span>}
                      {g.descripcion && <span className="block text-xs opacity-85">{g.descripcion}</span>}
                    </figcaption>
                  )}
                </figure>
              </li>
            ))}
          </ul>
        </section>
      )}

      {testimonios.length > 0 && (
        <section className="revelar encastre mt-20 sm:mt-28" aria-labelledby="titulo-testimonios">
          <div className="contenedor">
            <EncabezadoSeccion id="titulo-testimonios" etiqueta="Testimonios" titulo={bloques.testimonios?.titulo ?? "Lo que dicen de nosotros"} />
            {/* En celulares se desplaza de costado: tabIndex permite hacerlo con el teclado */}
            <ul tabIndex={0} aria-label="Testimonios de clientes" className="desplazable -mx-4 flex gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-3">
              {testimonios.map((t) => (
                <li key={t.id} className="tarjeta elevar relative flex w-[82%] shrink-0 flex-col overflow-hidden p-6 sm:w-auto">
                  <Icono nombre="cita" tamano={56} trazo={1} className="absolute -top-1 right-3 text-salvia opacity-15" />
                  <p className="flex gap-0.5 text-arcilla" role="img" aria-label={`${t.calificacion} de 5 estrellas`}>
                    {Array.from({ length: 5 }, (_, i) => (
                      <Icono key={i} nombre={i < t.calificacion ? "estrella" : "estrella_vacia"} tamano={16} />
                    ))}
                  </p>
                  <blockquote className="mt-4 flex-1 font-display text-xl leading-snug">“{t.texto}”</blockquote>
                  <p className="mt-4 text-sm text-tinta-suave">
                    <span className="font-medium text-tinta">{t.nombre}</span>
                    {t.ubicacion && ` · ${t.ubicacion}`}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <Contacto
        whatsapp={enlaceWhatsapp(config.whatsapp, config.whatsapp_mensaje ?? "¡Hola! Quería hacer una consulta.")}
        email={config.email}
        horarios={config.horarios}
        instagram={config.instagram}
        tiktok={config.tiktok}
      />
    </>
  );
}

function Portada({ bloque, fotos, nombre }: { bloque?: Bloque; fotos: string[]; nombre: string }) {
  const datos = (bloque?.datos ?? {}) as { etiqueta?: string; enlace_secundario_texto?: string; enlace_secundario_url?: string };
  const principal = bloque?.imagen_url ?? fotos[0] ?? null;
  const secundarias = fotos.filter((f) => f !== principal).slice(0, 2);
  return (
    <section className="grano relative overflow-hidden" aria-labelledby="titulo-portada">
      {/* Manchas de color suaves detrás de la portada */}
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
        <div className="absolute -top-40 -left-32 h-[30rem] w-[30rem] rounded-full bg-salvia-suave opacity-80 blur-3xl" />
        <div className="absolute -right-24 -bottom-40 h-[26rem] w-[26rem] rounded-full bg-arcilla-suave opacity-70 blur-3xl" />
      </div>
      {/* En escritorio ocupa exactamente la primera pantalla (debajo del aviso y el encabezado) */}
      <div className="contenedor grid items-center gap-10 py-10 sm:py-16 lg:min-h-[calc(100svh-7.25rem)] lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:py-10">
        <div className="aparecer order-2 lg:order-1">
          <p className="etiqueta mb-5 flex items-center gap-3">
            <Ramita className="h-5 w-14 text-salvia" />
            {datos.etiqueta ?? "Hecho a mano"}
          </p>
          <h1 id="titulo-portada" className="titulo-display text-[2.75rem] sm:text-6xl lg:text-7xl">
            {bloque?.titulo ?? nombre}
          </h1>
          {bloque?.subtitulo && <p className="mt-6 max-w-xl text-lg text-tinta-suave">{bloque.subtitulo}</p>}
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href={bloque?.enlace_url ?? "/productos"} className="btn btn-primario group px-7">
              {bloque?.enlace_texto ?? "Ver la tienda"}
              <Icono nombre="flecha_der" tamano={18} className="transition group-hover:translate-x-0.5" />
            </Link>
            {datos.enlace_secundario_url && (
              <Link href={datos.enlace_secundario_url} className="btn btn-secundario px-7">
                {datos.enlace_secundario_texto ?? "Saber más"}
              </Link>
            )}
          </div>
        </div>
        <div className="relative order-1 mx-auto w-full max-w-md lg:order-2 lg:mr-0 lg:ml-auto lg:max-w-[calc((100svh-12.5rem)*1.02)]">
          <div className="arco relative ml-auto aspect-[4/5] w-[78%] bg-gradient-to-b from-salvia-suave to-superficie-2 shadow-fuerte">
            {principal ? (
              <Foto src={principal} alt={bloque?.titulo ?? nombre} sizes="(min-width: 1024px) 38vw, 70vw" prioridad />
            ) : (
              <ComposicionMarca />
            )}
          </div>
          {secundarias[0] && (
            <div className="absolute bottom-[8%] left-0 aspect-square w-[38%] overflow-hidden rounded-[var(--radius-pieza)] border-4 border-fondo bg-superficie-2 shadow-suave">
              <Foto src={secundarias[0]} alt="" sizes="20vw" />
            </div>
          )}
          {principal && <SelloMarca className="absolute top-[3%] left-[2%] w-[30%] drop-shadow-sm" id="portada" />}
          <Brillo className="flotar absolute top-[14%] right-[3%] h-6 w-6 text-arcilla" />
          <Brillo className="flotar-lento absolute right-[30%] bottom-[2%] h-4 w-4 text-salvia" />
          <Ramita className="absolute -right-3 -bottom-4 w-[42%] rotate-[-8deg] text-salvia opacity-70" />
        </div>
      </div>
    </section>
  );
}

/** Lo que se ve cuando todavía no hay foto: el sello de la marca rodeado de ramitas, en lugar de un hueco. */
function ComposicionMarca({ id = "composicion" }: { id?: string }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <Ramita className="absolute top-[12%] -left-[6%] w-[60%] rotate-[18deg] text-salvia opacity-40" />
      <Ramita className="absolute -right-[8%] bottom-[14%] w-[62%] rotate-[196deg] text-salvia opacity-40" />
      <SelloMarca className="w-[64%]" tamanoLogo={160} id={id} />
      <Brillo className="flotar absolute top-[22%] right-[18%] h-5 w-5 text-arcilla" />
      <Brillo className="flotar-lento absolute bottom-[24%] left-[16%] h-4 w-4 text-arcilla" />
    </div>
  );
}

function Banners({ banners }: { banners: Banner[] }) {
  return (
    <section aria-label="Novedades destacadas" className="contenedor pt-4 sm:pt-6">
      <ul className="desplazable flex gap-4 overflow-x-auto rounded-[var(--radius-pieza)]">
        {banners.map((b, i) => (
          <li key={b.id} className="relative aspect-[4/5] w-full shrink-0 overflow-hidden rounded-[var(--radius-pieza)] bg-superficie-2 sm:aspect-[21/9]">
            <Foto src={b.imagen_url} alt={b.titulo} sizes="100vw" prioridad={i === 0} />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent sm:bg-gradient-to-r" />
            <div className="absolute inset-x-0 bottom-0 max-w-xl p-6 text-white sm:inset-y-0 sm:flex sm:flex-col sm:justify-center sm:p-12">
              {i === 0 ? (
                <h1 className="titulo-display text-4xl sm:text-6xl">{b.titulo}</h1>
              ) : (
                <h2 className="titulo-display text-4xl sm:text-6xl">{b.titulo}</h2>
              )}
              {b.subtitulo && <p className="mt-3 text-white/90 sm:text-lg">{b.subtitulo}</p>}
              {b.enlace_url && (
                <Link href={b.enlace_url} className="btn mt-6 self-start bg-white text-tinta hover:bg-white/90">
                  {b.enlace_texto ?? "Ver más"}
                </Link>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Beneficios({ bloque }: { bloque: Bloque }) {
  const items = ((bloque.datos as { items?: { icono: string; titulo: string; texto: string }[] }).items ?? []).slice(0, 4);
  if (!items.length) return null;
  return (
    <section aria-label={bloque.titulo ?? "Beneficios"} className="border-y border-linea bg-superficie/60">
      <ul className="contenedor grid gap-x-6 gap-y-5 py-8 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((b) => (
          <li key={b.titulo} className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-salvia-suave text-salvia-fuerte">
              <Icono nombre={b.icono} tamano={20} />
            </span>
            <div>
              <p className="font-medium">{b.titulo}</p>
              <p className="text-sm text-tinta-suave">{b.texto}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function SeccionProductos({
  id,
  etiqueta,
  titulo,
  productos,
  enlace,
}: {
  id: string;
  etiqueta: string;
  titulo: string;
  productos: { p: Tarjeta; transicion: boolean }[];
  enlace: { href: string; texto: string };
}) {
  return (
    <section className="revelar encastre contenedor mt-20 sm:mt-28" aria-labelledby={`titulo-${id}`}>
      <EncabezadoSeccion id={`titulo-${id}`} etiqueta={etiqueta} titulo={titulo} enlace={enlace} />
      <GrillaProductos>
        {productos.map(({ p, transicion }) => <TarjetaProducto key={p.id} p={p} transicion={transicion} />)}
      </GrillaProductos>
    </section>
  );
}

function Personalizados({ bloque, whatsapp }: { bloque: Bloque; whatsapp: string | null }) {
  const pasos = ((bloque.datos as { pasos?: string[] }).pasos ?? []).slice(0, 4);
  return (
    <section id="personalizados" className="revelar encastre contenedor mt-20 scroll-mt-28 sm:mt-28" aria-labelledby="titulo-personalizados">
      <div className="relative grid overflow-hidden rounded-[2rem] bg-banda text-sobre-banda lg:grid-cols-2">
        <Ramita className="pointer-events-none absolute -top-3 -right-10 w-64 rotate-[10deg] opacity-20" />
        <div className="relative min-h-72 bg-salvia-suave lg:min-h-full">
          <Foto src={bloque.imagen_url} alt={bloque.titulo ?? "Productos personalizados"} sizes="(min-width: 1024px) 45vw, 100vw" className="opacity-90" />
        </div>
        <div className="p-8 sm:p-12 lg:p-16">
          <p className="etiqueta mb-3 flex items-center gap-2 !text-sobre-banda/90"><Brillo className="h-3 w-3" /> Personalizados</p>
          <h2 id="titulo-personalizados" className="titulo-display text-4xl sm:text-5xl">{bloque.titulo}</h2>
          {bloque.subtitulo && <p className="mt-4 text-lg opacity-90">{bloque.subtitulo}</p>}
          {bloque.cuerpo && <p className="mt-4 opacity-85">{bloque.cuerpo}</p>}
          {pasos.length > 0 && (
            <ol className="mt-8 space-y-4">
              {pasos.map((p, i) => (
                <li key={p} className="flex items-start gap-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-current/40 font-display text-lg">{i + 1}</span>
                  <span className="pt-1">{p}</span>
                </li>
              ))}
            </ol>
          )}
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href={bloque.enlace_url ?? "/productos?personalizable=1"} className="btn bg-sobre-banda text-banda hover:bg-sobre-banda/90">
              {bloque.enlace_texto ?? "Ver personalizables"}
            </Link>
            {whatsapp && (
              <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="btn border-current/40 text-sobre-banda hover:bg-white/10">
                <Icono nombre="whatsapp" tamano={18} /> Contanos tu idea
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function Nosotros({ bloque }: { bloque: Bloque }) {
  return (
    <section className="revelar encastre contenedor mt-20 grid items-center gap-10 sm:mt-28 md:grid-cols-2 lg:gap-20" aria-labelledby="titulo-nosotros">
      <div className="relative mx-auto w-full max-w-sm">
        <div className="arco relative aspect-[4/5] bg-gradient-to-b from-salvia-suave to-superficie-2 shadow-suave">
          {bloque.imagen_url ? (
            <Foto src={bloque.imagen_url} alt={bloque.titulo ?? "Nuestro taller"} sizes="(min-width: 768px) 40vw, 90vw" />
          ) : (
            <ComposicionMarca id="nosotros" />
          )}
        </div>
        <Ramita className="absolute -bottom-5 -left-8 w-[55%] rotate-[-14deg] text-salvia opacity-75" />
      </div>
      <div>
        <p className="etiqueta mb-3 flex items-center gap-2"><Brillo className="h-3 w-3 text-arcilla" /> Nuestro taller</p>
        <h2 id="titulo-nosotros" className="titulo-display text-4xl sm:text-5xl">{bloque.titulo}</h2>
        {bloque.cuerpo && <p className="mt-5 text-lg text-tinta-suave">{bloque.cuerpo}</p>}
        {bloque.enlace_url && (
          <Link href={bloque.enlace_url} className="btn btn-secundario mt-8">{bloque.enlace_texto ?? "Conocé más"}</Link>
        )}
      </div>
    </section>
  );
}

function Contacto({
  whatsapp,
  email,
  horarios,
  instagram,
  tiktok,
}: {
  whatsapp: string | null;
  email: string | null;
  horarios: string | null;
  instagram: string | null;
  tiktok: string | null;
}) {
  if (!whatsapp && !email && !instagram && !tiktok) return null;
  return (
    <section className="revelar encastre contenedor mt-20 sm:mt-28" aria-labelledby="titulo-contacto">
      <div className="tarjeta relative grid gap-8 overflow-hidden p-8 sm:p-12 md:grid-cols-[1.3fr_1fr] md:items-center">
        <Ramita className="pointer-events-none absolute -bottom-3 -left-6 w-48 rotate-[-6deg] text-salvia opacity-20" />
        <div className="relative">
          <p className="etiqueta mb-3 flex items-center gap-2"><Brillo className="h-3 w-3 text-arcilla" /> Contacto</p>
          <h2 id="titulo-contacto" className="titulo-display text-4xl">¿Tenés una consulta o una idea?</h2>
          <p className="mt-3 text-tinta-suave">
            Te ayudamos a elegir aromas, armar un regalo o presupuestar souvenirs.
            {horarios && <> Atendemos {horarios.charAt(0).toLowerCase() + horarios.slice(1)}.</>}
          </p>
        </div>
        <div className="relative flex flex-col gap-3">
          {whatsapp && (
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp">
              <Icono nombre="whatsapp" tamano={20} /> Escribinos por WhatsApp
            </a>
          )}
          <Link href="/contacto" className="btn btn-secundario">
            <Icono nombre="email" tamano={18} /> {email ? "Enviar un mensaje" : "Formulario de contacto"}
          </Link>
          {(instagram || tiktok) && (
            <div className="flex flex-wrap gap-2">
              {instagram && (
                <a href={`https://www.instagram.com/${instagram}/`} target="_blank" rel="noopener noreferrer" className="btn btn-fantasma flex-1">
                  <Icono nombre="instagram" tamano={18} /> Instagram
                </a>
              )}
              {tiktok && (
                <a href={`https://www.tiktok.com/@${tiktok}`} target="_blank" rel="noopener noreferrer" className="btn btn-fantasma flex-1">
                  <Icono nombre="tiktok" tamano={18} /> TikTok
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
