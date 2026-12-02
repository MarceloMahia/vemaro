import { urlAbsoluta } from "./entorno";
import type { Configuracion, ProductoPublico } from "./tipos";

/** Serializa JSON-LD de forma segura para incrustarlo en <script> (evita cerrar la etiqueta con "</"). */
export function jsonLd(datos: unknown): string {
  return JSON.stringify(datos).replace(/</g, "\\u003c");
}

export function ldNegocio(c: Configuracion) {
  const sameAs = [
    c.instagram && `https://www.instagram.com/${c.instagram}/`,
    c.facebook && (c.facebook.startsWith("http") ? c.facebook : `https://facebook.com/${c.facebook}`),
    c.tiktok && `https://www.tiktok.com/@${c.tiktok}`,
  ].filter(Boolean);
  return {
    "@context": "https://schema.org",
    "@type": "Store",
    "@id": urlAbsoluta("/#negocio"),
    name: c.nombre_comercial,
    description: c.descripcion ?? undefined,
    url: urlAbsoluta("/"),
    logo: c.logo_url ? urlAbsoluta(c.logo_url) : urlAbsoluta("/marca/logo.png"),
    image: c.imagen_og_url ? urlAbsoluta(c.imagen_og_url) : undefined,
    email: c.email ?? undefined,
    telephone: c.telefono ?? undefined,
    priceRange: "$$",
    currenciesAccepted: c.moneda,
    address:
      c.ciudad || c.direccion
        ? {
            "@type": "PostalAddress",
            streetAddress: c.direccion ?? undefined,
            addressLocality: c.ciudad ?? undefined,
            addressRegion: c.provincia ?? undefined,
            postalCode: c.codigo_postal ?? undefined,
            addressCountry: "AR",
          }
        : undefined,
    sameAs: sameAs.length ? sameAs : undefined,
  };
}

export function ldSitio(c: Configuracion) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": urlAbsoluta("/#sitio"),
    name: c.nombre_comercial,
    url: urlAbsoluta("/"),
    inLanguage: "es-AR",
    publisher: { "@id": urlAbsoluta("/#negocio") },
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: urlAbsoluta("/productos?q={busqueda}") },
      "query-input": "required name=busqueda",
    },
  };
}

export function ldMigas(items: { nombre: string; href: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.nombre,
      item: urlAbsoluta(it.href),
    })),
  };
}

const DISPONIBILIDAD_SCHEMA = {
  disponible: "https://schema.org/InStock",
  a_pedido: "https://schema.org/PreOrder",
  agotado: "https://schema.org/OutOfStock",
} as const;

export function ldProducto(p: ProductoPublico, c: Configuracion) {
  const url = urlAbsoluta(`/producto/${p.slug}`);
  const ofertas = p.variantes.map((v) => ({
    "@type": "Offer",
    url,
    sku: v.sku ?? undefined,
    name: p.variantes.length > 1 ? `${p.nombre} – ${v.nombre}` : p.nombre,
    price: Number(v.precio_final).toFixed(2),
    priceCurrency: c.moneda,
    availability: DISPONIBILIDAD_SCHEMA[v.disponibilidad],
    itemCondition: "https://schema.org/NewCondition",
    seller: { "@id": urlAbsoluta("/#negocio") },
  }));
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${url}#producto`,
    name: p.nombre,
    description: p.seo_descripcion ?? p.descripcion_corta ?? p.descripcion?.slice(0, 300) ?? undefined,
    image: p.imagenes.map((i) => urlAbsoluta(i.url)),
    sku: p.variantes[0]?.sku ?? undefined,
    brand: { "@type": "Brand", name: c.nombre_comercial },
    category: p.ruta_categorias.map((r) => r.nombre).join(" > ") || undefined,
    material: p.atributos.find((a) => a.slug === "material")?.valores.join(", "),
    color: p.atributos.find((a) => a.slug === "color")?.valores.join(", "),
    offers:
      ofertas.length === 1
        ? ofertas[0]
        : {
            "@type": "AggregateOffer",
            priceCurrency: c.moneda,
            lowPrice: Math.min(...p.variantes.map((v) => Number(v.precio_final))).toFixed(2),
            highPrice: Math.max(...p.variantes.map((v) => Number(v.precio_final))).toFixed(2),
            offerCount: ofertas.length,
            offers: ofertas,
          },
  };
}

/** Recorta un texto para meta description sin cortar palabras. */
export function resumir(texto: string | null | undefined, max = 160): string | undefined {
  if (!texto) return undefined;
  const limpio = texto.replace(/[#*_>\[\]()]/g, "").replace(/\s+/g, " ").trim();
  if (limpio.length <= max) return limpio;
  return `${limpio.slice(0, limpio.lastIndexOf(" ", max - 1))}…`;
}
