"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { verificarPermiso } from "@/lib/auth/sesion";
import { traducirError } from "@/lib/errores";
import { ETIQUETAS } from "@/lib/repos/publico";
import { clienteServidor } from "@/lib/supabase/servidor";
import type { EstadoAccion } from "@/lib/tipos";
import { erroresPorCampo, formAObjeto, textoOpcional, urlOpcional, uuid } from "@/lib/validaciones/comunes";

const ESTADOS = ["pendiente", "esperando_pago", "pago_confirmado", "en_preparacion", "listo_para_retirar", "enviado", "entregado", "cancelado"] as const;

export async function cambiarEstadoPedido(_: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const permiso = await verificarPermiso("pedidos.gestionar");
  if ("error" in permiso) return { error: permiso.error };
  const r = z.object({ id: uuid, estado: z.enum(ESTADOS), nota: textoOpcional(1000, "la nota") }).safeParse(formAObjeto(fd));
  if (!r.success) return { error: r.error.issues[0].message };
  const supabase = await clienteServidor();
  const { error } = await supabase.rpc("cambiar_estado_pedido", { p_pedido: r.data.id, p_estado: r.data.estado, p_nota: r.data.nota });
  if (error) return { error: traducirError(error) };
  // Cancelar devuelve stock y cambia la disponibilidad que ve la tienda
  if (r.data.estado === "cancelado") updateTag(ETIQUETAS.catalogo);
  refresh();
  return { ok: true, mensaje: "Estado actualizado." };
}

export async function guardarNotasPedido(_: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const permiso = await verificarPermiso("pedidos.gestionar");
  if ("error" in permiso) return { error: permiso.error };
  const r = z.object({ id: uuid, notas_internas: textoOpcional(2000, "las notas") }).safeParse(formAObjeto(fd));
  if (!r.success) return { error: r.error.issues[0].message };
  const supabase = await clienteServidor();
  const { error } = await supabase.from("pedidos").update({ notas_internas: r.data.notas_internas }).eq("id", r.data.id);
  if (error) return { error: traducirError(error) };
  refresh();
  return { ok: true, mensaje: "Notas guardadas." };
}

export async function guardarEnvio(_: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const permiso = await verificarPermiso("pedidos.gestionar");
  if ("error" in permiso) return { error: permiso.error };
  const r = z
    .object({ id: uuid, transportista: textoOpcional(60, "el transportista"), codigo_seguimiento: textoOpcional(80, "el código"), url_seguimiento: urlOpcional })
    .refine((d) => !d.url_seguimiento || d.url_seguimiento.startsWith("https://"), { path: ["url_seguimiento"], message: "El enlace tiene que empezar con https://" })
    .safeParse(formAObjeto(fd));
  if (!r.success) return { error: "Revisá los datos del envío.", errores: erroresPorCampo(r.error) };
  const { id, ...datos } = r.data;
  const supabase = await clienteServidor();
  const { error } = await supabase.from("envios").update(datos).eq("pedido_id", id);
  if (error) return { error: traducirError(error) };
  refresh();
  return { ok: true, mensaje: "Datos de envío guardados." };
}
