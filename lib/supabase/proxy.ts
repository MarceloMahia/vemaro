import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/entorno";

const PRIVADAS = ["/admin", "/cuenta"];

/**
 * Refresca la sesión de Supabase en cada request y protege las zonas privadas.
 * Primera de las tres capas (D-03): proxy → layout/acciones → RLS.
 */
export async function actualizarSesion(request: NextRequest) {
  let respuesta = NextResponse.next({ request });

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(aGuardar) {
        aGuardar.forEach(({ name, value }) => request.cookies.set(name, value));
        respuesta = NextResponse.next({ request });
        aGuardar.forEach(({ name, value, options }) => respuesta.cookies.set(name, value, options));
      },
    },
  });

  // getUser() valida el token contra Supabase Auth (no confía en la cookie).
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const ruta = request.nextUrl.pathname;
  const esPrivada = PRIVADAS.some((p) => ruta === p || ruta.startsWith(`${p}/`));

  if (esPrivada && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/ingresar";
    url.search = `?siguiente=${encodeURIComponent(ruta + request.nextUrl.search)}`;
    return NextResponse.redirect(url);
  }

  if (user && (ruta === "/admin" || ruta.startsWith("/admin/"))) {
    const { data: puede } = await supabase.rpc("tiene_permiso", { p_permiso: "panel.ver" });
    if (!puede) {
      const url = request.nextUrl.clone();
      url.pathname = "/cuenta";
      url.search = "";
      return NextResponse.redirect(url);
    }
  }

  return respuesta;
}
