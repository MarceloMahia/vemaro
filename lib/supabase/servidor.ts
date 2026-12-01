import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/entorno";

/**
 * Cliente con la sesión de la persona (cookies). Lo usan Server Components, Server Actions y
 * Route Handlers. Todo lo que hace pasa por la RLS con el rol de esa sesión.
 */
export async function clienteServidor() {
  // Todo lo que depende de la sesión se resuelve con la request real (no en el prerender ni en el prefetch).
  await connection();
  const almacen = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return almacen.getAll();
      },
      setAll(aGuardar) {
        try {
          aGuardar.forEach(({ name, value, options }) => almacen.set(name, value, options));
        } catch {
          // Desde un Server Component no se pueden escribir cookies: el proxy refresca la sesión.
        }
      },
    },
  });
}
