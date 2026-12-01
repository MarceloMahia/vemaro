import "server-only";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/entorno";

/**
 * Cliente anónimo y sin cookies para leer datos públicos dentro de funciones `'use cache'`.
 * Ve exactamente lo que ve un visitante sin sesión (RLS de `anon`).
 */
export function clientePublico() {
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
