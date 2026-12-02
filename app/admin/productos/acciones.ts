"use server";

import { updateTag } from "next/cache";
import { verificarPermiso } from "@/lib/auth/sesion";
import { registrarError, traducirError } from "@/lib/errores";
import { ETIQUETAS } from "@/lib/repos/publico";
import { clienteServidor } from "@/lib/supabase/servidor";
import { erroresPorCampo, uuid } from "@/lib/validaciones/comunes";
import { esquemaProducto } from "@/lib/validaciones/producto";

export type ResultadoProducto = { ok: boolean; id?: string; slug?: string; error?: string; errores?: Record<string, string[]> };

/** Borra de Storage los archivos que ya no usa ningún producto (la base informa cuáles). */
async function limpiarArchivos(rutas: string[] | undefined) {
  if (!rutas?.length) return;
  const supabase = await clienteServidor();
  const { error } = await supabase.storage.from("catalogo").remove(rutas);
  if (error) registrarError("productos.limpiarArchivos", error, { rutas });
}

export async function guardarProducto(datos: unknown): Promise<ResultadoProducto> {
  const permiso = await verificarPermiso("productos.gestionar");
  if ("error" in permiso) return { ok: false, error: permiso.error };
  const r = esquemaProducto.safeParse(datos);
  if (!r.success) return { ok: false, error: "Revisá los campos marcados.", errores: erroresPorCampo(r.error) };

  const p = r.data;
  const supabase = await clienteServidor();
  const { data, error } = await supabase.rpc("guardar_producto", {
    p: {
      ...p,
      slug: p.slug || null,
      descripcion_corta: p.descripcion_corta || null,
      descripcion: p.descripcion || null,
      personalizacion_instrucciones: p.personalizacion_instrucciones || null,
      seo_titulo: p.seo_titulo || null,
      seo_descripcion: p.seo_descripcion || null,
      variantes: p.variantes.map((v) => ({ ...v, sku: v.sku || null, nombre: v.nombre || null })),
    },
  });
  if (error) {
    registrarError("guardarProducto", error);
    return { ok: false, error: traducirError(error) };
  }
  const res = data as { id: string; slug: string; rutas_eliminadas: string[] };
  await limpiarArchivos(res.rutas_eliminadas);
  updateTag(ETIQUETAS.catalogo);
  return { ok: true, id: res.id, slug: res.slug };
}

export async function duplicarProducto(id: string): Promise<ResultadoProducto> {
  const permiso = await verificarPermiso("productos.gestionar");
  if ("error" in permiso) return { ok: false, error: permiso.error };
  if (!uuid.safeParse(id).success) return { ok: false, error: "Producto inválido." };
  const supabase = await clienteServidor();
  const { data, error } = await supabase.rpc("duplicar_producto", { p_producto: id });
  if (error) return { ok: false, error: traducirError(error) };
  return { ok: true, id: data as string };
}

export async function eliminarProducto(id: string): Promise<ResultadoProducto> {
  const permiso = await verificarPermiso("productos.gestionar");
  if ("error" in permiso) return { ok: false, error: permiso.error };
  if (!uuid.safeParse(id).success) return { ok: false, error: "Producto inválido." };
  const supabase = await clienteServidor();
  const { data, error } = await supabase.rpc("eliminar_producto", { p_producto: id });
  if (error) return { ok: false, error: traducirError(error) };
  await limpiarArchivos((data as { rutas_eliminadas: string[] }).rutas_eliminadas);
  updateTag(ETIQUETAS.catalogo);
  return { ok: true };
}

/** Acciones rápidas desde el listado: publicar, pasar a borrador, archivar, destacar. */
export async function cambiarProducto(id: string, cambios: { estado?: "borrador" | "publicado" | "archivado"; destacado?: boolean }): Promise<ResultadoProducto> {
  const permiso = await verificarPermiso("productos.gestionar");
  if ("error" in permiso) return { ok: false, error: permiso.error };
  if (!uuid.safeParse(id).success) return { ok: false, error: "Producto inválido." };
  const limpio: Record<string, unknown> = {};
  if (cambios.estado && ["borrador", "publicado", "archivado"].includes(cambios.estado)) limpio.estado = cambios.estado;
  if (typeof cambios.destacado === "boolean") limpio.destacado = cambios.destacado;
  if (!Object.keys(limpio).length) return { ok: false, error: "Nada para cambiar." };
  const supabase = await clienteServidor();
  if (limpio.estado === "publicado") {
    const { count } = await supabase.from("producto_categorias").select("producto_id", { count: "exact", head: true }).eq("producto_id", id);
    if (!count) return { ok: false, error: "Para publicar, asigná al menos una categoría (editá el producto)." };
  }
  const { error } = await supabase.from("productos").update(limpio).eq("id", id);
  if (error) return { ok: false, error: traducirError(error) };
  updateTag(ETIQUETAS.catalogo);
  return { ok: true };
}
