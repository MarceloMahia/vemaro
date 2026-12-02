import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { clientePublico } from "@/lib/supabase/publico";
import { registrarError } from "@/lib/errores";
import type {
  Bloque,
  CategoriaPublica,
  Configuracion,
  FiltroAtributo,
  MetodoEntrega,
  MetodoPago,
  Pagina,
  ProductoPublico,
  ResultadoCatalogo,
} from "@/lib/tipos";

/**
 * Lecturas públicas de la tienda, cacheadas (D-12). Cada función lleva una etiqueta:
 *   catalogo  → productos, categorías, atributos, promociones
 *   contenido → bloques, banners, páginas, galería, testimonios, preguntas
 *   config    → configuración del negocio, medios de pago y entrega
 * Las Server Actions del panel llaman a updateTag(etiqueta) al guardar.
 */
export const ETIQUETAS = { catalogo: "catalogo", contenido: "contenido", config: "config" } as const;

export type ParametrosCatalogo = {
  texto?: string;
  categoria?: string;
  precio_min?: number;
  precio_max?: number;
  disponibilidad?: "disponible" | "a_pedido";
  atributos?: Record<string, string[]>;
  orden?: "destacados" | "recientes" | "precio_asc" | "precio_desc" | "mas_vendidos";
  pagina?: number;
  por_pagina?: number;
  solo_destacados?: boolean;
  solo_ofertas?: boolean;
  solo_novedades?: boolean;
  personalizable?: boolean;
  etiqueta?: string;
  excluir?: string;
};

const CONFIG_VACIA: Configuracion = {
  nombre_comercial: "Tienda",
  eslogan: null,
  descripcion: null,
  logo_url: null,
  favicon_url: null,
  imagen_og_url: null,
  color_primario: "#5b6a2e",
  color_secundario: "#a3561f",
  color_fondo: "#f5f3e9",
  moneda: "ARS",
  locale: "es-AR",
  zona_horaria: "America/Argentina/Buenos_Aires",
  email: null,
  telefono: null,
  whatsapp: null,
  whatsapp_mensaje: null,
  instagram: null,
  facebook: null,
  tiktok: null,
  direccion: null,
  ciudad: null,
  provincia: null,
  codigo_postal: null,
  mapa_url: null,
  horarios: null,
  pedido_minimo: 0,
  mostrar_stock: true,
  palabras_clave: null,
  actualizado: "",
};

export async function obtenerConfiguracion(): Promise<Configuracion> {
  "use cache";
  cacheTag(ETIQUETAS.config);
  cacheLife("tienda");
  const { data, error } = await clientePublico().from("configuracion").select("*").eq("id", 1).maybeSingle();
  if (error) registrarError("obtenerConfiguracion", error);
  return { ...CONFIG_VACIA, ...(data ?? {}), pedido_minimo: Number(data?.pedido_minimo ?? 0) } as Configuracion;
}

export async function obtenerCategorias(): Promise<CategoriaPublica[]> {
  "use cache";
  cacheTag(ETIQUETAS.catalogo);
  cacheLife("tienda");
  const { data, error } = await clientePublico().rpc("categorias_publicas");
  if (error) registrarError("obtenerCategorias", error);
  return (data as CategoriaPublica[] | null) ?? [];
}

export async function buscarCatalogo(p: ParametrosCatalogo): Promise<ResultadoCatalogo> {
  "use cache";
  cacheTag(ETIQUETAS.catalogo);
  cacheLife("tienda");
  const { data, error } = await clientePublico().rpc("catalogo_buscar", { p });
  if (error) {
    registrarError("buscarCatalogo", error, { p });
    return { total: 0, pagina: 1, por_pagina: p.por_pagina ?? 12, items: [], precio: { min: null, max: null } };
  }
  return data as ResultadoCatalogo;
}

export async function obtenerFiltros(categoria?: string): Promise<FiltroAtributo[]> {
  "use cache";
  cacheTag(ETIQUETAS.catalogo);
  cacheLife("tienda");
  const { data, error } = await clientePublico().rpc("catalogo_filtros", { p_categoria: categoria ?? null });
  if (error) registrarError("obtenerFiltros", error);
  return (data as FiltroAtributo[] | null) ?? [];
}

export async function obtenerProducto(slug: string): Promise<ProductoPublico | null> {
  "use cache";
  cacheTag(ETIQUETAS.catalogo);
  cacheLife("tienda");
  const { data, error } = await clientePublico().rpc("producto_publico", { p_slug: slug });
  if (error) registrarError("obtenerProducto", error, { slug });
  return (data as ProductoPublico | null) ?? null;
}

export async function productosParaSitemap(): Promise<{ slug: string; actualizado: string; imagenes: string[] }[]> {
  "use cache";
  cacheTag(ETIQUETAS.catalogo);
  cacheLife("tienda");
  const { data } = await clientePublico()
    .from("productos")
    .select("slug, actualizado, producto_imagenes(url, orden)")
    .eq("estado", "publicado")
    .order("actualizado", { ascending: false })
    .limit(5000);
  // Hasta 5 fotos por producto, en el orden de la galería (Google Imágenes las usa para indexarlas)
  return (data ?? []).map((p) => ({
    slug: p.slug,
    actualizado: p.actualizado,
    imagenes: [...(p.producto_imagenes ?? [])].sort((x, y) => x.orden - y.orden).slice(0, 5).map((i) => i.url),
  }));
}

export async function obtenerBloques(): Promise<Record<string, Bloque>> {
  "use cache";
  cacheTag(ETIQUETAS.contenido);
  cacheLife("tienda");
  const { data, error } = await clientePublico().from("bloques_contenido").select("*").eq("activo", true);
  if (error) registrarError("obtenerBloques", error);
  return Object.fromEntries((data ?? []).map((b) => [b.clave, b as Bloque]));
}

export type Banner = {
  id: string;
  titulo: string;
  subtitulo: string | null;
  imagen_url: string;
  imagen_movil_url: string | null;
  enlace_texto: string | null;
  enlace_url: string | null;
  desde: string | null;
  hasta: string | null;
};

export async function obtenerBanners(): Promise<Banner[]> {
  "use cache";
  cacheTag(ETIQUETAS.contenido);
  cacheLife("tienda");
  const { data } = await clientePublico().from("banners").select("*").eq("activo", true).order("orden");
  const ahora = Date.now();
  return ((data ?? []) as Banner[]).filter(
    (b) => (!b.desde || Date.parse(b.desde) <= ahora) && (!b.hasta || Date.parse(b.hasta) > ahora),
  );
}

export async function obtenerPaginas(): Promise<Pagina[]> {
  "use cache";
  cacheTag(ETIQUETAS.contenido);
  cacheLife("tienda");
  const { data } = await clientePublico()
    .from("paginas")
    .select("slug, titulo, resumen, en_pie, orden, actualizado")
    .eq("publicada", true)
    .order("orden");
  return (data ?? []) as Pagina[];
}

export async function obtenerPagina(slug: string): Promise<Pagina | null> {
  "use cache";
  cacheTag(ETIQUETAS.contenido);
  cacheLife("tienda");
  const { data } = await clientePublico().from("paginas").select("*").eq("slug", slug).eq("publicada", true).maybeSingle();
  return (data as Pagina | null) ?? null;
}

export async function obtenerPreguntas(): Promise<{ id: string; pregunta: string; respuesta: string; grupo: string | null }[]> {
  "use cache";
  cacheTag(ETIQUETAS.contenido);
  cacheLife("tienda");
  const { data } = await clientePublico()
    .from("preguntas_frecuentes")
    .select("id, pregunta, respuesta, grupo")
    .eq("activo", true)
    .order("orden");
  return data ?? [];
}

export async function obtenerTestimonios(): Promise<
  { id: string; nombre: string; ubicacion: string | null; texto: string; calificacion: number; imagen_url: string | null }[]
> {
  "use cache";
  cacheTag(ETIQUETAS.contenido);
  cacheLife("tienda");
  const { data } = await clientePublico()
    .from("testimonios")
    .select("id, nombre, ubicacion, texto, calificacion, imagen_url")
    .eq("activo", true)
    .order("orden")
    .limit(12);
  return data ?? [];
}

export async function obtenerGaleria(): Promise<{ id: string; imagen_url: string; titulo: string | null; descripcion: string | null }[]> {
  "use cache";
  cacheTag(ETIQUETAS.contenido);
  cacheLife("tienda");
  const { data } = await clientePublico()
    .from("galeria")
    .select("id, imagen_url, titulo, descripcion")
    .eq("activo", true)
    .order("orden")
    .limit(24);
  return data ?? [];
}

export async function obtenerMetodos(): Promise<{ pago: MetodoPago[]; entrega: MetodoEntrega[] }> {
  "use cache";
  cacheTag(ETIQUETAS.config);
  cacheLife("tienda");
  const sb = clientePublico();
  const [pago, entrega] = await Promise.all([
    // Solo medios manuales hasta que se conecte un proveedor de pago online (docs/05-pagos-y-envios.md)
    sb.from("metodos_pago").select("*").eq("activo", true).eq("proveedor", "manual").order("orden"),
    sb.from("metodos_entrega").select("*").eq("activo", true).order("orden"),
  ]);
  return {
    pago: ((pago.data ?? []) as MetodoPago[]).map((m) => ({ ...m, recargo_porcentaje: Number(m.recargo_porcentaje) })),
    entrega: ((entrega.data ?? []) as MetodoEntrega[]).map((m) => ({
      ...m,
      costo: Number(m.costo),
      gratis_desde: m.gratis_desde === null ? null : Number(m.gratis_desde),
    })),
  };
}
