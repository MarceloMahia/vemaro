"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { verificarPermiso } from "@/lib/auth/sesion";
import { traducirError } from "@/lib/errores";
import { ETIQUETAS } from "@/lib/repos/publico";
import { clienteServidor } from "@/lib/supabase/servidor";
import type { EstadoAccion } from "@/lib/tipos";
import { entero, formAObjeto, textoOpcional, uuid } from "@/lib/validaciones/comunes";

const esquema = z
  .object({
    variante_id: uuid,
    tipo: z.enum(["ingreso", "egreso", "ajuste"]),
    cantidad: entero(0, 100000, "la cantidad"),
    motivo: textoOpcional(300, "el motivo"),
  })
  .refine((d) => d.tipo === "ajuste" || d.cantidad > 0, { path: ["cantidad"], message: "La cantidad tiene que ser mayor a 0" })
  .refine((d) => d.tipo === "ingreso" || !!d.motivo, { path: ["motivo"], message: "Indicá el motivo" });

export async function registrarMovimiento(_: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const permiso = await verificarPermiso("inventario.gestionar");
  if ("error" in permiso) return { error: permiso.error };
  const r = esquema.safeParse(formAObjeto(fd));
  if (!r.success) return { error: r.error.issues[0].message };
  const supabase = await clienteServidor();
  const { data, error } = await supabase.rpc("registrar_movimiento_stock", {
    p_variante: r.data.variante_id, p_tipo: r.data.tipo, p_cantidad: r.data.cantidad, p_motivo: r.data.motivo,
  });
  if (error) return { error: traducirError(error) };
  updateTag(ETIQUETAS.catalogo);
  refresh();
  return { ok: true, mensaje: `Listo. Stock actual: ${data}.` };
}

export async function guardarStockMinimo(_: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const permiso = await verificarPermiso("inventario.gestionar");
  if ("error" in permiso) return { error: permiso.error };
  const r = z.object({ variante_id: uuid, stock_minimo: entero(0, 100000, "el stock mínimo") }).safeParse(formAObjeto(fd));
  if (!r.success) return { error: r.error.issues[0].message };
  const supabase = await clienteServidor();
  const { error } = await supabase.from("variantes").update({ stock_minimo: r.data.stock_minimo }).eq("id", r.data.variante_id);
  if (error) return { error: traducirError(error) };
  refresh();
  return { ok: true, mensaje: "Mínimo actualizado." };
}
