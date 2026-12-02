"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { verificarPermiso } from "@/lib/auth/sesion";
import { traducirError } from "@/lib/errores";
import { ETIQUETAS } from "@/lib/repos/publico";
import { clienteServidor } from "@/lib/supabase/servidor";
import type { EstadoAccion } from "@/lib/tipos";
import { casilla, colorHex, erroresPorCampo, precio, texto, textoOpcional, urlOpcional } from "@/lib/validaciones/comunes";

const opcional = <T extends z.ZodTypeAny>(e: T) => z.preprocess((v) => (v === "" || v === undefined ? null : v), e.nullable());

const esquema = z.object({
  nombre_comercial: texto(2, 60, "el nombre comercial"),
  eslogan: textoOpcional(120, "el eslogan"),
  descripcion: textoOpcional(300, "la descripción"),
  logo_url: urlOpcional, favicon_url: urlOpcional, imagen_og_url: urlOpcional,
  color_primario: colorHex, color_secundario: colorHex, color_fondo: colorHex,
  moneda: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/, "Código de 3 letras (ARS, USD…)"),
  email: opcional(z.string().trim().toLowerCase().email("Email inválido")),
  telefono: textoOpcional(30, "el teléfono"),
  whatsapp: opcional(z.string().trim().transform((v) => v.replace(/\D/g, "")).pipe(z.string().regex(/^[0-9]{8,15}$/, "WhatsApp: código de país + área + número, solo dígitos (ej. 5491123456789)"))),
  whatsapp_mensaje: textoOpcional(300, "el mensaje de WhatsApp"),
  instagram: opcional(z.string().trim()),
  facebook: textoOpcional(200, "Facebook"),
  tiktok: opcional(z.string().trim()),
  direccion: textoOpcional(200, "la dirección"), ciudad: textoOpcional(80), provincia: textoOpcional(80), codigo_postal: textoOpcional(10),
  mapa_url: opcional(z.string().trim().refine((v) => /^https:\/\/(www\.)?google\.[a-z.]+\/maps\/embed/.test(v), "Pegá el enlace de «Insertar mapa» de Google Maps (https://www.google.com/maps/embed?…)")),
  horarios: textoOpcional(300, "los horarios"),
  pedido_minimo: precio("el pedido mínimo"),
  mostrar_stock: casilla,
  palabras_clave: textoOpcional(300, "las palabras clave"),
});

/** Acepta «@usuario», «usuario» o la URL completa y deja solo el nombre de usuario. */
function usuarioRed(v: unknown): string {
  return String(v ?? "").trim().replace(/^https?:\/\/(www\.)?(instagram|tiktok)\.com\/@?/i, "").replace(/^@/, "").replace(/\/.*$/, "");
}

export async function guardarConfiguracion(_: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const permiso = await verificarPermiso("configuracion.gestionar");
  if ("error" in permiso) return { error: permiso.error };
  const crudo = Object.fromEntries([...fd.entries()].filter(([k]) => !k.startsWith("$")));
  crudo.instagram = usuarioRed(crudo.instagram);
  crudo.tiktok = usuarioRed(crudo.tiktok);
  const r = esquema.safeParse(crudo);
  if (!r.success) return { error: "Revisá los campos marcados.", errores: erroresPorCampo(r.error) };
  for (const red of ["instagram", "tiktok"] as const) {
    const v = r.data[red] as string | null;
    if (v && !/^[A-Za-z0-9._]{1,30}$/.test(v)) return { error: "Revisá los campos marcados.", errores: { [red]: ["Usuario inválido"] } };
  }
  const supabase = await clienteServidor();
  const { error } = await supabase.from("configuracion").update(r.data).eq("id", 1);
  if (error) return { error: traducirError(error) };
  updateTag(ETIQUETAS.config);
  return { ok: true, mensaje: "Configuración guardada. Ya se aplica en la tienda." };
}
