"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { asegurarTokenCarrito, leerTokenCarrito } from "@/lib/carrito-cookie";
import { registrarError, traducirError } from "@/lib/errores";
import { obtenerProducto } from "@/lib/repos/publico";
import { clienteServidor } from "@/lib/supabase/servidor";
import type { Carrito, EstadoAccion, ProductoPublico } from "@/lib/tipos";
import { erroresPorCampo, formAObjeto, uuid } from "@/lib/validaciones/comunes";
import { esquemaCheckout, esquemaContacto, esquemaNewsletter } from "@/lib/validaciones/tienda";

// ---------------------------------------------------------------------------
// Newsletter y contacto
// ---------------------------------------------------------------------------

export async function suscribirNewsletter(_: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  // Trampa para bots (como en contacto): se responde igual que un alta real, sin guardar nada
  if (fd.get("sitio_web")) return { ok: true, mensaje: "¡Listo! Te vamos a escribir con las novedades del taller." };
  const r = esquemaNewsletter.safeParse(formAObjeto(fd));
  if (!r.success) return { error: r.error.issues[0].message };
  const supabase = await clienteServidor();
  const { error } = await supabase.rpc("suscribir_newsletter", { p_email: r.data.email });
  if (error) return { error: traducirError(error) };
  return { ok: true, mensaje: "¡Listo! Te vamos a escribir con las novedades del taller." };
}

export async function enviarContacto(_: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  // Trampa para bots: campo invisible que una persona nunca completa
  if (fd.get("sitio_web")) return { ok: true, mensaje: "¡Gracias! Te respondemos a la brevedad." };
  const r = esquemaContacto.safeParse(formAObjeto(fd));
  if (!r.success) return { error: "Revisá los datos marcados.", errores: erroresPorCampo(r.error) };
  const supabase = await clienteServidor();
  const { error } = await supabase.rpc("enviar_mensaje_contacto", { p: r.data });
  if (error) {
    registrarError("enviarContacto", error);
    return { error: traducirError(error) };
  }
  return { ok: true, mensaje: "¡Gracias por escribirnos! Te respondemos a la brevedad." };
}

// ---------------------------------------------------------------------------
// Carrito (D-11): todas las operaciones validan en la base
// ---------------------------------------------------------------------------

export type ResultadoCarrito = { ok: boolean; error?: string; carrito?: Carrito };

export async function agregarAlCarrito(varianteId: string, cantidad: number, personalizacion = ""): Promise<ResultadoCarrito> {
  if (!uuid.safeParse(varianteId).success) return { ok: false, error: "Elegí una opción del producto." };
  const n = Math.trunc(Number(cantidad));
  if (!Number.isFinite(n) || n < 1 || n > 99) return { ok: false, error: "Cantidad inválida." };
  const token = await asegurarTokenCarrito();
  const supabase = await clienteServidor();
  const { data, error } = await supabase.rpc("carrito_agregar", {
    p_token: token,
    p_variante: varianteId,
    p_cantidad: n,
    p_personalizacion: String(personalizacion ?? "").slice(0, 500),
  });
  if (error) return { ok: false, error: traducirError(error) };
  refresh();
  return { ok: true, carrito: data as Carrito };
}

export type ResultadoRapido =
  | { tipo: "agregado"; carrito: Carrito; varianteId: string }
  | { tipo: "opciones"; producto: ProductoPublico }
  | { tipo: "error"; error: string };

/**
 * «Agregar» desde la tarjeta del catálogo. Si el producto tiene una sola opción y no exige personalización,
 * lo agrega directo; si no, devuelve el producto para abrir la vista rápida y elegir. Todo en un solo viaje.
 */
export async function agregarRapido(slug: string): Promise<ResultadoRapido> {
  if (typeof slug !== "string" || !/^[a-z0-9-]{1,160}$/.test(slug)) return { tipo: "error", error: "Producto inválido." };
  const p = await obtenerProducto(slug);
  if (!p) return { tipo: "error", error: "Este producto ya no está disponible." };
  const comprables = p.variantes.filter((v) => v.disponibilidad !== "agotado");
  if (!comprables.length) return { tipo: "error", error: "Sin stock por el momento." };
  if (p.variantes.length > 1 || p.personalizacion_obligatoria) return { tipo: "opciones", producto: p };
  const r = await agregarAlCarrito(comprables[0].id, 1, "");
  if (!r.ok || !r.carrito) return { tipo: "error", error: r.error ?? "No pudimos agregarlo." };
  return { tipo: "agregado", carrito: r.carrito, varianteId: comprables[0].id };
}

export async function cambiarCantidad(itemId: string, cantidad: number): Promise<ResultadoCarrito> {
  if (!uuid.safeParse(itemId).success) return { ok: false, error: "Producto inválido." };
  const n = Math.trunc(Number(cantidad));
  if (!Number.isFinite(n) || n < 0 || n > 99) return { ok: false, error: "Cantidad inválida." };
  const supabase = await clienteServidor();
  const { data, error } = await supabase.rpc("carrito_cambiar", {
    p_token: await leerTokenCarrito(),
    p_item: itemId,
    p_cantidad: n,
  });
  if (error) return { ok: false, error: traducirError(error) };
  refresh();
  return { ok: true, carrito: data as Carrito };
}

export async function aplicarCupon(_: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const codigo = String(fd.get("codigo") ?? "").trim().toUpperCase();
  if (fd.get("quitar") !== "1" && !/^[A-Z0-9_-]{3,30}$/.test(codigo)) return { error: "Ingresá un código válido." };
  const token = await asegurarTokenCarrito();
  const supabase = await clienteServidor();
  const { data, error } = await supabase.rpc("carrito_cupon", {
    p_token: token,
    p_codigo: fd.get("quitar") === "1" ? null : codigo,
  });
  if (error) return { error: traducirError(error) };
  refresh();
  const cupon = (data as Carrito).cupon;
  if (fd.get("quitar") === "1") return { ok: true };
  if (cupon && !cupon.valido) return { error: cupon.mensaje ?? "El cupón no es válido." };
  return { ok: true, mensaje: "Cupón aplicado." };
}

// ---------------------------------------------------------------------------
// Pedido: el total, el stock y el cupón los resuelve crear_pedido() en una transacción
// ---------------------------------------------------------------------------

export async function crearPedido(_: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const r = esquemaCheckout.safeParse(formAObjeto(fd));
  if (!r.success) return { error: "Revisá los datos marcados.", errores: erroresPorCampo(r.error) };
  const d = r.data;
  const token = await leerTokenCarrito();
  const supabase = await clienteServidor();
  const { data, error } = await supabase.rpc("crear_pedido", {
    p_token: token,
    p: {
      nombre: d.nombre,
      apellido: d.apellido,
      email: d.email,
      telefono: d.telefono,
      documento: d.documento,
      metodo_entrega: d.metodo_entrega,
      metodo_pago: d.metodo_pago,
      notas: d.notas,
      acepta_novedades: d.acepta_novedades,
      direccion_id: d.tipo_entrega === "envio" ? d.direccion_id : null,
      direccion:
        d.tipo_entrega === "envio" && !d.direccion_id
          ? {
              calle: d.calle,
              numero: d.numero,
              piso_depto: d.piso_depto,
              ciudad: d.ciudad,
              provincia: d.provincia,
              codigo_postal: d.codigo_postal,
              referencias: d.referencias,
            }
          : null,
    },
  });
  if (error) {
    registrarError("crearPedido", error, { email: "***" });
    return { error: traducirError(error) };
  }
  const pedido = data as { token: string; numero: number };
  redirect(`/pedido/${pedido.token}?nuevo=1`);
}
