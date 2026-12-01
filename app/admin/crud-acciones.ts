"use server";

import { updateTag } from "next/cache";
import { verificarPermiso } from "@/lib/auth/sesion";
import { TABLAS, type DefinicionTabla, type NombreTabla } from "@/lib/crud";
import { registrarError, traducirError } from "@/lib/errores";
import { clienteServidor } from "@/lib/supabase/servidor";
import type { EstadoAccion } from "@/lib/tipos";
import { erroresPorCampo } from "@/lib/validaciones/comunes";

function definicion(tabla: string): DefinicionTabla | null {
  return Object.hasOwn(TABLAS, tabla) ? (TABLAS[tabla as NombreTabla] as DefinicionTabla) : null;
}

function leerFormulario(fd: FormData): Record<string, unknown> {
  const o: Record<string, unknown> = {};
  for (const [k, v] of fd.entries()) {
    if (k.startsWith("$ACTION") || k === "__id") continue;
    if (k.endsWith("[]")) {
      const c = k.slice(0, -2);
      o[c] = [...((o[c] as string[]) ?? []), String(v)];
    } else o[k] = typeof v === "string" ? v : "";
  }
  return o;
}

/** Alta o modificación de un registro de una tabla del registro. `__id` vacío = alta. */
export async function guardarRegistro(tabla: string, _: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const def = definicion(tabla);
  if (!def) return { error: "Tabla no permitida." };
  const permiso = await verificarPermiso(def.permiso);
  if ("error" in permiso) return { error: permiso.error };

  const r = def.esquema.safeParse(leerFormulario(fd));
  if (!r.success) return { error: "Revisá los campos marcados.", errores: erroresPorCampo(r.error) };
  const datos = { ...r.data };
  const relaciones: Record<string, string[]> = {};
  for (const rel of def.relaciones ?? []) {
    relaciones[rel.campo] = (datos[rel.campo] as string[]) ?? [];
    delete datos[rel.campo];
  }
  const id = String(fd.get("__id") ?? "");
  const supabase = await clienteServidor();

  let claveFinal = id;
  if (id) {
    const { error } = await supabase.from(tabla).update(datos).eq(def.clave, id);
    if (error) return { error: traducirError(error) };
  } else {
    if (def.orden) {
      const { data: ultimo } = await supabase.from(tabla).select("orden").order("orden", { ascending: false }).limit(1).maybeSingle();
      datos.orden = ((ultimo?.orden as number | undefined) ?? 0) + 10;
    }
    const { data, error } = await supabase.from(tabla).insert(datos).select(def.clave).single();
    if (error) return { error: traducirError(error) };
    claveFinal = String((data as Record<string, unknown>)[def.clave]);
  }

  for (const rel of def.relaciones ?? []) {
    const { error: e1 } = await supabase.from(rel.tabla).delete().eq(rel.columnaPropia, claveFinal);
    if (e1) return { error: traducirError(e1) };
    const filas = relaciones[rel.campo].map((otro) => ({ [rel.columnaPropia]: claveFinal, [rel.columnaOtra]: otro }));
    if (filas.length) {
      const { error: e2 } = await supabase.from(rel.tabla).insert(filas);
      if (e2) return { error: traducirError(e2) };
    }
  }
  updateTag(def.etiqueta);
  return { ok: true, mensaje: id ? "Cambios guardados." : "Creado correctamente." };
}

export async function borrarRegistro(tabla: string, id: string): Promise<EstadoAccion> {
  const def = definicion(tabla);
  if (!def) return { error: "Tabla no permitida." };
  const permiso = await verificarPermiso(def.permiso);
  if ("error" in permiso) return { error: permiso.error };
  const supabase = await clienteServidor();
  const { error, count } = await supabase.from(tabla).delete({ count: "exact" }).eq(def.clave, id);
  if (error) {
    registrarError(`borrarRegistro.${tabla}`, error);
    if (error.code === "23503") return { error: "No se puede borrar porque está en uso (por ejemplo, en pedidos o productos). Desactivalo en su lugar." };
    return { error: traducirError(error) };
  }
  if (!count) return { error: "No se encontró el registro (o no tenés permiso)." };
  updateTag(def.etiqueta);
  return { ok: true };
}

/** Sube o baja un registro en el orden de visualización (intercambia con el vecino). */
export async function moverRegistro(tabla: string, id: string, direccion: -1 | 1, filtro?: { columna: string; valor: string | null }): Promise<EstadoAccion> {
  const def = definicion(tabla);
  if (!def?.orden) return { error: "Esta lista no se puede ordenar." };
  const permiso = await verificarPermiso(def.permiso);
  if ("error" in permiso) return { error: permiso.error };
  const supabase = await clienteServidor();
  let consulta = supabase.from(tabla).select(`${def.clave}, orden`).order("orden").order(def.clave);
  if (filtro) consulta = filtro.valor === null ? consulta.is(filtro.columna, null) : consulta.eq(filtro.columna, filtro.valor);
  const { data, error } = await consulta;
  if (error || !data) return { error: traducirError(error) };
  const filas = data as unknown as Record<string, string | number>[];
  const i = filas.findIndex((f) => String(f[def.clave]) === id);
  const j = i + direccion;
  if (i < 0 || j < 0 || j >= filas.length) return { ok: true };
  // Reasigna órdenes consecutivos para que el intercambio sea estable aunque hubiera empates
  const nuevos = filas.map((f, k) => ({ clave: String(f[def.clave]), orden: (k === i ? j : k === j ? i : k) * 10 }));
  for (const n of nuevos) {
    const { error: e } = await supabase.from(tabla).update({ orden: n.orden }).eq(def.clave, n.clave);
    if (e) return { error: traducirError(e) };
  }
  updateTag(def.etiqueta);
  return { ok: true };
}
