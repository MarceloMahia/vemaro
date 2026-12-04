import type { NextRequest } from "next/server";
import { actualizarSesion } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return actualizarSesion(request);
}

export const config = {
  matcher: [
    {
      // Todo menos archivos estáticos, imágenes y las rutas públicas cacheables (sugerencias del buscador y
      // vistos recientemente: pasar por el proxy sumaría una consulta de sesión y evitaría la caché)…
      source: "/((?!_next/static|_next/image|favicon.ico|icon|img/|marca/|api/buscar|api/vistos|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico)$).*)",
      // …y menos las precargas del router. Una precarga parcial de una zona privada redirigida a /ingresar
      // pide un segmento que esa página no tiene y termina en 404 (pasaba al salir de la cuenta). Sin proxy,
      // la precarga trae solo el esqueleto estático; los datos privados siguen detrás de la sesión, que exigen
      // la página (requiereSesion / requierePermiso) y la RLS. Las navegaciones reales sí pasan por el proxy.
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
