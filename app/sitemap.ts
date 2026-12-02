import type { MetadataRoute } from "next";
import { urlAbsoluta } from "@/lib/entorno";
import { obtenerCategorias, obtenerPaginas, productosParaSitemap } from "@/lib/repos/publico";

/** Sitemap dinámico: portada, tienda, categorías con productos, productos publicados (con sus fotos) y páginas. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [productos, categorias, paginas] = await Promise.all([productosParaSitemap(), obtenerCategorias(), obtenerPaginas()]);
  const ultima = productos[0]?.actualizado ? new Date(productos[0].actualizado) : undefined;
  return [
    { url: urlAbsoluta("/"), lastModified: ultima, changeFrequency: "daily", priority: 1 },
    { url: urlAbsoluta("/productos"), lastModified: ultima, changeFrequency: "daily", priority: 0.9 },
    ...categorias
      .filter((c) => c.cantidad > 0)
      .map((c) => ({ url: urlAbsoluta(`/categoria/${c.slug}`), lastModified: new Date(c.actualizado), changeFrequency: "weekly" as const, priority: c.padre_id ? 0.7 : 0.8 })),
    ...productos.map((p) => ({
      url: urlAbsoluta(`/producto/${p.slug}`),
      lastModified: new Date(p.actualizado),
      changeFrequency: "weekly" as const,
      priority: 0.8,
      images: p.imagenes.map((i) => urlAbsoluta(i)),
    })),
    ...paginas.map((p) => ({ url: urlAbsoluta(`/${p.slug}`), lastModified: new Date(p.actualizado), changeFrequency: "monthly" as const, priority: 0.4 })),
    { url: urlAbsoluta("/preguntas-frecuentes"), changeFrequency: "monthly", priority: 0.4 },
    { url: urlAbsoluta("/contacto"), changeFrequency: "yearly", priority: 0.4 },
  ];
}
