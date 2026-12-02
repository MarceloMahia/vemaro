import type { EmailOtpType } from "@supabase/supabase-js";
import { type NextRequest, NextResponse } from "next/server";
import { COOKIE_CARRITO } from "@/lib/carrito-cookie";
import { registrarError } from "@/lib/errores";
import { clienteServidor } from "@/lib/supabase/servidor";
import { rutaSegura } from "@/lib/validaciones/tienda";

const TIPOS: EmailOtpType[] = ["email", "signup", "recovery", "email_change", "invite", "magiclink"];

/**
 * Destino de los enlaces de los emails (verificación de cuenta, recuperación, cambio de email).
 * Acepta token_hash (plantillas propias, sirven en cualquier dispositivo) o code (flujo PKCE por defecto).
 */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const tokenHash = url.searchParams.get("token_hash");
  const tipo = url.searchParams.get("type") as EmailOtpType | null;
  const codigo = url.searchParams.get("code");
  const siguiente = rutaSegura(url.searchParams.get("siguiente"), "/cuenta");
  const supabase = await clienteServidor();

  let error: unknown = null;
  if (tokenHash && tipo && TIPOS.includes(tipo)) {
    ({ error } = await supabase.auth.verifyOtp({ type: tipo, token_hash: tokenHash }));
  } else if (codigo) {
    ({ error } = await supabase.auth.exchangeCodeForSession(codigo));
  } else {
    error = new Error("Enlace incompleto");
  }

  if (error) {
    registrarError("auth.confirmar", error);
    const destino = new URL("/ingresar", url.origin);
    destino.searchParams.set("aviso", "enlace_vencido");
    return NextResponse.redirect(destino);
  }

  const token = request.cookies.get(COOKIE_CARRITO)?.value;
  if (token) await supabase.rpc("carrito_fusionar", { p_token: token });

  const destino = new URL(siguiente, url.origin);
  if (tipo === "email" || tipo === "signup") destino.searchParams.set("verificado", "1");
  return NextResponse.redirect(destino);
}
