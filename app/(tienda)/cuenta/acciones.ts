"use server";

import { refresh } from "next/cache";
import { traducirError } from "@/lib/errores";
import { clienteServidor } from "@/lib/supabase/servidor";
import type { EstadoAccion } from "@/lib/tipos";
import { erroresPorCampo, formAObjeto, telefonoOpcional, textoOpcional, uuid } from "@/lib/validaciones/comunes";
import { esquemaCuenta, esquemaDireccion } from "@/lib/validaciones/tienda";
import { z } from "zod";

export async function actualizarCuenta(_: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const r = esquemaCuenta.safeParse(formAObjeto(fd));
  if (!r.success) return { error: "Revisá los datos marcados.", errores: erroresPorCampo(r.error) };
  const supabase = await clienteServidor();
  const { error } = await supabase.rpc("actualizar_mi_cuenta", { p: r.data });
  if (error) return { error: traducirError(error) };
  refresh();
  return { ok: true, mensaje: "Guardamos tus datos." };
}

const esquemaDireccionCuenta = esquemaDireccion.extend({
  id: z.string().optional().transform((v) => (v ? v : null)),
  alias: textoOpcional(40, "el alias"),
  telefono: telefonoOpcional,
  predeterminada: z.preprocess((v) => v === "on", z.boolean()),
});

export async function guardarDireccion(_: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const r = esquemaDireccionCuenta.safeParse(formAObjeto(fd));
  if (!r.success) return { error: "Revisá los datos marcados.", errores: erroresPorCampo(r.error) };
  const supabase = await clienteServidor();
  const { error } = await supabase.rpc("guardar_direccion", {
    p: { ...r.data, destinatario: r.data.destinatario ?? (String(fd.get("destinatario_defecto") ?? "") || "Destinatario") },
  });
  if (error) return { error: traducirError(error) };
  refresh();
  return { ok: true, mensaje: "Dirección guardada." };
}

export async function borrarDireccion(id: string): Promise<EstadoAccion> {
  if (!uuid.safeParse(id).success) return { error: "Dirección inválida." };
  const supabase = await clienteServidor();
  const { error, count } = await supabase.from("direcciones").delete({ count: "exact" }).eq("id", id);
  if (error) return { error: traducirError(error) };
  if (!count) return { error: "No encontramos esa dirección." };
  refresh();
  return { ok: true };
}
