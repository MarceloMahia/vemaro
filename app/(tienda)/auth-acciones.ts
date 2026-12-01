"use server";

import { redirect } from "next/navigation";
import { leerTokenCarrito } from "@/lib/carrito-cookie";
import { SITE_URL } from "@/lib/entorno";
import { registrarError, traducirError } from "@/lib/errores";
import { clienteServidor } from "@/lib/supabase/servidor";
import type { EstadoAccion } from "@/lib/tipos";
import { erroresPorCampo, formAObjeto } from "@/lib/validaciones/comunes";
import {
  esquemaIngreso,
  esquemaRecuperar,
  esquemaRegistro,
  esquemaRestablecer,
  rutaSegura,
} from "@/lib/validaciones/tienda";

export type EstadoIngreso = EstadoAccion & { reenviar?: string };

export async function ingresar(_: EstadoIngreso, fd: FormData): Promise<EstadoIngreso> {
  const r = esquemaIngreso.safeParse(formAObjeto(fd));
  if (!r.success) return { error: "Revisá los datos.", errores: erroresPorCampo(r.error) };
  const supabase = await clienteServidor();
  const { error } = await supabase.auth.signInWithPassword({ email: r.data.email, password: r.data.contrasena });
  if (error) {
    const sinConfirmar = /not confirmed/i.test(error.message);
    return { error: traducirError(error), reenviar: sinConfirmar ? r.data.email : undefined };
  }
  // El carrito armado como invitado pasa a la cuenta
  const token = await leerTokenCarrito();
  if (token) {
    const { error: e } = await supabase.rpc("carrito_fusionar", { p_token: token });
    if (e) registrarError("ingresar.carrito_fusionar", e);
  }
  const { data: esEquipo } = await supabase.rpc("tiene_permiso", { p_permiso: "panel.ver" });
  redirect(rutaSegura(r.data.siguiente, esEquipo ? "/admin" : "/cuenta"));
}

export async function registrarse(_: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const r = esquemaRegistro.safeParse(formAObjeto(fd));
  if (!r.success) return { error: "Revisá los datos marcados.", errores: erroresPorCampo(r.error) };
  const supabase = await clienteServidor();
  const { error } = await supabase.auth.signUp({
    email: r.data.email,
    password: r.data.contrasena,
    options: {
      emailRedirectTo: `${SITE_URL}/auth/confirmar?siguiente=/cuenta`,
      data: { nombre: r.data.nombre, apellido: r.data.apellido },
    },
  });
  if (error) return { error: traducirError(error) };
  // Por privacidad, la respuesta es la misma exista o no la cuenta.
  return { ok: true, mensaje: r.data.email };
}

export async function reenviarConfirmacion(email: string): Promise<EstadoAccion> {
  const supabase = await clienteServidor();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo: `${SITE_URL}/auth/confirmar?siguiente=/cuenta` },
  });
  if (error) return { error: traducirError(error) };
  return { ok: true, mensaje: "Te reenviamos el email de confirmación." };
}

export async function recuperar(_: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const r = esquemaRecuperar.safeParse(formAObjeto(fd));
  if (!r.success) return { error: r.error.issues[0].message };
  const supabase = await clienteServidor();
  const { error } = await supabase.auth.resetPasswordForEmail(r.data.email, {
    redirectTo: `${SITE_URL}/auth/confirmar?siguiente=/restablecer`,
  });
  if (error && !/rate limit|security purposes/i.test(error.message)) registrarError("recuperar", error);
  if (error && /rate limit|security purposes/i.test(error.message)) return { error: traducirError(error) };
  return { ok: true, mensaje: "Si el email tiene una cuenta, te enviamos un enlace para elegir una nueva contraseña." };
}

export async function restablecer(_: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const r = esquemaRestablecer.safeParse(formAObjeto(fd));
  if (!r.success) return { error: "Revisá la contraseña.", errores: erroresPorCampo(r.error) };
  const supabase = await clienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "El enlace venció. Pedí uno nuevo desde «Olvidé mi contraseña»." };
  const { error } = await supabase.auth.updateUser({ password: r.data.contrasena });
  if (error) return { error: traducirError(error) };
  redirect("/cuenta?contrasena=1");
}

export async function salir() {
  const supabase = await clienteServidor();
  await supabase.auth.signOut();
  redirect("/");
}
