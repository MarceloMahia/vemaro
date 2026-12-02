import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { clienteServidor } from "@/lib/supabase/servidor";
import type { Permiso } from "./permisos";

export type Sesion = {
  id: string;
  email: string;
  nombre: string | null;
  apellido: string | null;
  rol: string;
  permisos: string[];
};

/**
 * Data Access Layer de autenticación: lee y valida la sesión una sola vez por request (React cache).
 * getUser() consulta a Supabase Auth: no confía en el contenido de la cookie.
 */
export const obtenerSesion = cache(async (): Promise<Sesion | null> => {
  const supabase = await clienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const [{ data: perfil }, { data: permisos }] = await Promise.all([
    supabase.from("perfiles").select("nombre, apellido, rol, activo").eq("id", user.id).maybeSingle(),
    supabase.rpc("mis_permisos"),
  ]);
  if (perfil && perfil.activo === false) return null;
  return {
    id: user.id,
    email: user.email ?? "",
    nombre: perfil?.nombre ?? null,
    apellido: perfil?.apellido ?? null,
    rol: perfil?.rol ?? "cliente",
    permisos: (permisos as string[] | null) ?? [],
  };
});

export async function requiereSesion(siguiente = "/cuenta"): Promise<Sesion> {
  const sesion = await obtenerSesion();
  if (!sesion) redirect(`/ingresar?siguiente=${encodeURIComponent(siguiente)}`);
  return sesion;
}

/** Corta la ejecución si la sesión no tiene el permiso. Se usa en layouts, páginas y Server Actions del panel. */
export async function requierePermiso(permiso: Permiso): Promise<Sesion> {
  const sesion = await obtenerSesion();
  if (!sesion) redirect("/ingresar?siguiente=/admin");
  // Sin acceso al panel, a su cuenta (volver a /admin sería un bucle); con panel pero sin este permiso, al resumen
  if (!sesion.permisos.includes("panel.ver")) redirect("/cuenta");
  if (!sesion.permisos.includes(permiso)) redirect("/admin?sin_permiso=1");
  return sesion;
}

/** Variante para Server Actions: devuelve un error en vez de redirigir. */
export async function verificarPermiso(permiso: Permiso): Promise<{ sesion: Sesion } | { error: string }> {
  const sesion = await obtenerSesion();
  if (!sesion) return { error: "Tu sesión venció. Volvé a ingresar." };
  if (!sesion.permisos.includes(permiso)) return { error: "No tenés permiso para hacer esto." };
  return { sesion };
}
