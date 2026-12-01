// Variables de entorno públicas, validadas en un solo lugar.

function requerida(nombre: string, valor: string | undefined): string {
  if (!valor) {
    throw new Error(`Falta la variable de entorno ${nombre}. Ver .env.example.`);
  }
  return valor;
}

export const SUPABASE_URL = requerida("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL);
export const SUPABASE_ANON_KEY = requerida("NEXT_PUBLIC_SUPABASE_ANON_KEY", process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

/** URL absoluta del sitio para canonical, Open Graph, sitemap y emails. */
export function urlAbsoluta(ruta = "/"): string {
  if (/^https?:\/\//.test(ruta)) return ruta;
  return `${SITE_URL}${ruta.startsWith("/") ? "" : "/"}${ruta}`;
}
