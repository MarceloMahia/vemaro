import "server-only";
import { cookies } from "next/headers";

// Identifica el carrito de quien todavía no inició sesión (D-11). UUID aleatorio, solo legible por el servidor.
export const COOKIE_CARRITO = "vemaro_carrito";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function leerTokenCarrito(): Promise<string | null> {
  const valor = (await cookies()).get(COOKIE_CARRITO)?.value;
  return valor && UUID.test(valor) ? valor : null;
}

/** Solo en Server Actions / Route Handlers (pueden escribir cookies). */
export async function asegurarTokenCarrito(): Promise<string> {
  const existente = await leerTokenCarrito();
  if (existente) return existente;
  const token = crypto.randomUUID();
  (await cookies()).set(COOKIE_CARRITO, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 90,
  });
  return token;
}
