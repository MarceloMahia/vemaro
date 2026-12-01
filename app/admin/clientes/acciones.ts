"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { verificarPermiso } from "@/lib/auth/sesion";
import { traducirError } from "@/lib/errores";
import { clienteServidor } from "@/lib/supabase/servidor";
import type { EstadoAccion } from "@/lib/tipos";
import { erroresPorCampo, formAObjeto, telefonoOpcional, texto, textoOpcional, uuid } from "@/lib/validaciones/comunes";

export async function guardarCliente(_: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const permiso = await verificarPermiso("clientes.gestionar");
  if ("error" in permiso) return { error: permiso.error };
  const r = z.object({
    id: uuid, nombre: texto(1, 80, "el nombre"), apellido: textoOpcional(80), telefono: telefonoOpcional,
    documento: textoOpcional(20), notas_internas: textoOpcional(2000, "las observaciones"),
  }).safeParse(formAObjeto(fd));
  if (!r.success) return { error: "Revisá los datos.", errores: erroresPorCampo(r.error) };
  const { id, ...datos } = r.data;
  const supabase = await clienteServidor();
  const { error } = await supabase.from("clientes").update(datos).eq("id", id);
  if (error) return { error: traducirError(error) };
  refresh();
  return { ok: true, mensaje: "Cliente actualizado." };
}

export async function marcarMensaje(id: string, leido: boolean): Promise<EstadoAccion> {
  const permiso = await verificarPermiso("clientes.ver");
  if ("error" in permiso) return { error: permiso.error };
  if (!uuid.safeParse(id).success) return { error: "Mensaje inválido." };
  const supabase = await clienteServidor();
  const { error } = await supabase.from("mensajes_contacto").update({ leido }).eq("id", id);
  if (error) return { error: traducirError(error) };
  return { ok: true };
}

export async function borrarMensaje(id: string): Promise<EstadoAccion> {
  const permiso = await verificarPermiso("clientes.gestionar");
  if ("error" in permiso) return { error: permiso.error };
  const supabase = await clienteServidor();
  const { error } = await supabase.from("mensajes_contacto").delete().eq("id", id);
  if (error) return { error: traducirError(error) };
  return { ok: true };
}

export async function cambiarSuscriptor(id: string, activo: boolean | null): Promise<EstadoAccion> {
  const permiso = await verificarPermiso("clientes.gestionar");
  if ("error" in permiso) return { error: permiso.error };
  const supabase = await clienteServidor();
  const { error } = activo === null
    ? await supabase.from("suscriptores").delete().eq("id", id)
    : await supabase.from("suscriptores").update({ activo }).eq("id", id);
  if (error) return { error: traducirError(error) };
  return { ok: true };
}
