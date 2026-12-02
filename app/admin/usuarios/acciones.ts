"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { verificarPermiso } from "@/lib/auth/sesion";
import { traducirError } from "@/lib/errores";
import { clienteServidor } from "@/lib/supabase/servidor";
import type { EstadoAccion } from "@/lib/tipos";
import { formAObjeto, texto, textoOpcional, uuid } from "@/lib/validaciones/comunes";

export async function asignarRol(_: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const permiso = await verificarPermiso("usuarios.gestionar");
  if ("error" in permiso) return { error: permiso.error };
  const r = z.object({ usuario: uuid, rol: z.string().regex(/^[a-z][a-z0-9_]{1,30}$/), activo: z.preprocess((v) => v === "on", z.boolean()) }).safeParse(formAObjeto(fd));
  if (!r.success) return { error: "Datos inválidos." };
  const supabase = await clienteServidor();
  const { error } = await supabase.rpc("asignar_rol", { p_usuario: r.data.usuario, p_rol: r.data.rol, p_activo: r.data.activo });
  if (error) return { error: traducirError(error) };
  refresh();
  return { ok: true, mensaje: "Guardado." };
}

export async function guardarPermisos(_: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const permiso = await verificarPermiso("usuarios.gestionar");
  if ("error" in permiso) return { error: permiso.error };
  const rol = String(fd.get("rol") ?? "");
  const permisos = fd.getAll("permisos").map(String).filter((p) => /^[a-z]+\.[a-z]+$/.test(p));
  const supabase = await clienteServidor();
  const { error } = await supabase.rpc("guardar_permisos_rol", { p_rol: rol, p_permisos: permisos });
  if (error) return { error: traducirError(error) };
  refresh();
  return { ok: true, mensaje: "Permisos actualizados." };
}

export async function crearRol(_: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const permiso = await verificarPermiso("usuarios.gestionar");
  if ("error" in permiso) return { error: permiso.error };
  const r = z.object({
    codigo: z.string().trim().toLowerCase().regex(/^[a-z][a-z0-9_]{1,30}$/, "Código: minúsculas, números y guion bajo"),
    nombre: texto(2, 60, "el nombre"), descripcion: textoOpcional(300),
  }).safeParse(formAObjeto(fd));
  if (!r.success) return { error: r.error.issues[0].message };
  const supabase = await clienteServidor();
  const { error } = await supabase.from("roles").insert(r.data);
  if (error) return { error: traducirError(error) };
  refresh();
  return { ok: true, mensaje: "Rol creado. Ahora elegí sus permisos." };
}

export async function borrarRol(codigo: string): Promise<EstadoAccion> {
  const permiso = await verificarPermiso("usuarios.gestionar");
  if ("error" in permiso) return { error: permiso.error };
  const supabase = await clienteServidor();
  const { error, count } = await supabase.from("roles").delete({ count: "exact" }).eq("codigo", codigo).eq("es_sistema", false);
  if (error) return { error: error.code === "23503" ? "Hay cuentas con este rol: cambiales el rol antes de borrarlo." : traducirError(error) };
  if (!count) return { error: "Los roles del sistema no se pueden borrar." };
  refresh();
  return { ok: true };
}
