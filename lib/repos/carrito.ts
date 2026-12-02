import "server-only";
import { leerTokenCarrito } from "@/lib/carrito-cookie";
import { clienteServidor } from "@/lib/supabase/servidor";
import { registrarError } from "@/lib/errores";
import type { Carrito } from "@/lib/tipos";

const VACIO: Carrito = { items: [], cantidad: 0, subtotal: 0, descuento: 0, total: 0, cupon: null, pedido_minimo: 0 };

/** Carrito de la sesión (cuenta) o del invitado (cookie). Precios siempre vigentes: los calcula la base. */
export async function obtenerCarrito(): Promise<Carrito> {
  const token = await leerTokenCarrito();
  const supabase = await clienteServidor();
  const { data, error } = await supabase.rpc("carrito_ver", { p_token: token });
  if (error) {
    registrarError("obtenerCarrito", error);
    return VACIO;
  }
  return (data as Carrito) ?? VACIO;
}
