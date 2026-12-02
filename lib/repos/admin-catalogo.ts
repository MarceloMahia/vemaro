import "server-only";
import type { AtributoOpcion, CategoriaOpcion } from "@/components/admin/producto/FormProducto";
import { clienteServidor } from "@/lib/supabase/servidor";
import type { DatosProducto } from "@/lib/validaciones/producto";

/** Lecturas del panel para el catálogo (con la sesión: las filtra la RLS). */
export async function opcionesCatalogo(): Promise<{ categorias: CategoriaOpcion[]; atributos: AtributoOpcion[] }> {
  const supabase = await clienteServidor();
  const [{ data: categorias }, { data: atributos }] = await Promise.all([
    supabase.from("categorias").select("id, nombre, padre_id").order("orden").order("nombre"),
    supabase.from("atributos").select("id, nombre, slug, tipo, unidad, valores:atributo_valores(id, valor, color_hex, orden)").order("orden"),
  ]);
  return {
    categorias: (categorias ?? []) as CategoriaOpcion[],
    atributos: ((atributos ?? []) as (AtributoOpcion & { valores: { orden: number }[] })[]).map((a) => ({
      ...a,
      valores: [...a.valores].sort((x, y) => x.orden - y.orden) as AtributoOpcion["valores"],
    })),
  };
}

/** Producto completo en el formato del formulario. */
export async function productoParaEditar(id: string): Promise<DatosProducto | null> {
  const supabase = await clienteServidor();
  const { data: p } = await supabase
    .from("productos")
    .select(`*, producto_categorias(categoria_id, principal), producto_atributos(atributo_id, valor_id, valor_texto),
      producto_imagenes(id, url, ruta, alt, ancho, alto, orden), variantes(id, nombre, sku, precio, precio_promocional, stock, stock_minimo, activa, orden, imagen_id, variante_valores(atributo_id, valor_id))`)
    .eq("id", id)
    .maybeSingle();
  if (!p) return null;
  const imagenes = [...p.producto_imagenes].sort((a, b) => a.orden - b.orden);
  type AtributoForm = { atributo_id: string; valor_ids: string[]; valor_texto: string };
  const atributos = new Map<string, AtributoForm>();
  for (const a of p.producto_atributos) {
    const x: AtributoForm = atributos.get(a.atributo_id) ?? { atributo_id: a.atributo_id, valor_ids: [], valor_texto: "" };
    if (a.valor_id) x.valor_ids.push(a.valor_id);
    if (a.valor_texto) x.valor_texto = a.valor_texto;
    atributos.set(a.atributo_id, x);
  }
  const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));
  return {
    id: p.id,
    nombre: p.nombre,
    slug: p.slug,
    descripcion_corta: p.descripcion_corta ?? "",
    descripcion: p.descripcion ?? "",
    precio: Number(p.precio),
    precio_promocional: num(p.precio_promocional),
    estado: p.estado,
    destacado: p.destacado,
    modo_stock: p.modo_stock,
    dias_elaboracion: p.dias_elaboracion,
    personalizable: p.personalizable,
    personalizacion_instrucciones: p.personalizacion_instrucciones ?? "",
    personalizacion_obligatoria: p.personalizacion_obligatoria,
    etiquetas: p.etiquetas ?? [],
    seo_titulo: p.seo_titulo ?? "",
    seo_descripcion: p.seo_descripcion ?? "",
    categorias: p.producto_categorias.map((c: { categoria_id: string }) => c.categoria_id),
    categoria_principal: p.producto_categorias.find((c: { principal: boolean }) => c.principal)?.categoria_id ?? null,
    atributos: [...atributos.values()],
    imagenes: imagenes.map((i) => ({ id: i.id, url: i.url, ruta: i.ruta, alt: i.alt ?? "", ancho: i.ancho, alto: i.alto })),
    variantes: [...p.variantes]
      .sort((a, b) => a.orden - b.orden)
      .map((v) => ({
        id: v.id,
        nombre: v.nombre,
        sku: v.sku ?? "",
        precio: num(v.precio),
        precio_promocional: num(v.precio_promocional),
        stock: v.stock,
        stock_minimo: v.stock_minimo,
        activa: v.activa,
        valores: v.variante_valores,
        imagen_indice: v.imagen_id ? Math.max(imagenes.findIndex((i) => i.id === v.imagen_id), -1) : null,
      }))
      .map((v) => ({ ...v, imagen_indice: v.imagen_indice === -1 ? null : v.imagen_indice })),
  };
}
