"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { verificarPermiso } from "@/lib/auth/sesion";
import { traducirError } from "@/lib/errores";
import { ETIQUETAS } from "@/lib/repos/publico";
import { clienteServidor } from "@/lib/supabase/servidor";
import type { EstadoAccion } from "@/lib/tipos";
import { casilla, entero, erroresPorCampo, textoOpcional, urlOpcional } from "@/lib/validaciones/comunes";

const CLAVES = ["aviso_superior", "portada", "cinta", "beneficios", "personalizados", "nosotros_resumen", "galeria", "testimonios", "newsletter"] as const;

const esquemaBloque = z.object({
  clave: z.enum(CLAVES),
  titulo: textoOpcional(160, "el título"),
  subtitulo: textoOpcional(300, "el subtítulo"),
  cuerpo: textoOpcional(5000, "el texto"),
  imagen_url: urlOpcional,
  enlace_texto: textoOpcional(40, "el texto del botón"),
  enlace_url: urlOpcional,
  activo: casilla,
});

/** Guarda un bloque de contenido. Los campos «datos.*» arman el JSON propio de cada bloque (beneficios, pasos…). */
export async function guardarBloque(_: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const permiso = await verificarPermiso("contenido.gestionar");
  if ("error" in permiso) return { error: permiso.error };
  const plano: Record<string, unknown> = {};
  for (const [k, v] of fd.entries()) if (!k.startsWith("$") && !k.startsWith("datos.")) plano[k] = v;
  const r = esquemaBloque.safeParse(plano);
  if (!r.success) return { error: "Revisá los campos.", errores: erroresPorCampo(r.error) };

  const datos: Record<string, unknown> = {};
  if (r.data.clave === "beneficios") {
    const items = [0, 1, 2, 3].map((i) => ({
      icono: String(fd.get(`datos.icono.${i}`) ?? "").slice(0, 20),
      titulo: String(fd.get(`datos.titulo.${i}`) ?? "").trim().slice(0, 60),
      texto: String(fd.get(`datos.texto.${i}`) ?? "").trim().slice(0, 160),
    })).filter((x) => x.titulo);
    datos.items = items;
  }
  if (r.data.clave === "personalizados") {
    datos.pasos = [0, 1, 2, 3].map((i) => String(fd.get(`datos.paso.${i}`) ?? "").trim().slice(0, 120)).filter(Boolean);
  }
  if (r.data.clave === "portada") {
    datos.etiqueta = String(fd.get("datos.etiqueta") ?? "").trim().slice(0, 40) || null;
    datos.enlace_secundario_texto = String(fd.get("datos.enlace_secundario_texto") ?? "").trim().slice(0, 40) || null;
    const url2 = String(fd.get("datos.enlace_secundario_url") ?? "").trim();
    if (url2 && !/^(https:\/\/|\/(?!\/))/.test(url2)) return { error: "El enlace secundario tiene que empezar con / o https://" };
    datos.enlace_secundario_url = url2 || null;
  }

  const supabase = await clienteServidor();
  const { clave, ...resto } = r.data;
  const { error } = await supabase.from("bloques_contenido").upsert({ clave, ...resto, datos });
  if (error) return { error: traducirError(error) };
  updateTag(ETIQUETAS.contenido);
  return { ok: true, mensaje: "Guardado. Ya se ve en la tienda." };
}

const esquemaPagina = z.object({
  slug_original: z.string().optional(),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Dirección: minúsculas, números y guiones").max(60),
  titulo: z.string().trim().min(2, "Completá el título").max(120),
  resumen: textoOpcional(300, "el resumen"),
  cuerpo: z.string().max(30000, "El texto es demasiado largo").default(""),
  imagen_url: urlOpcional,
  publicada: casilla,
  en_pie: casilla,
  orden: entero(0, 1000, "el orden"),
  seo_titulo: textoOpcional(70, "el título SEO"),
  seo_descripcion: textoOpcional(170, "la descripción SEO"),
});

const RESERVADAS = new Set(["productos", "producto", "categoria", "carrito", "checkout", "pedido", "cuenta", "ingresar", "registro", "recuperar", "restablecer", "contacto", "preguntas-frecuentes", "admin", "api", "auth", "img"]);

export async function guardarPagina(_: EstadoAccion, fd: FormData): Promise<EstadoAccion & { slug?: string }> {
  const permiso = await verificarPermiso("contenido.gestionar");
  if ("error" in permiso) return { error: permiso.error };
  const r = esquemaPagina.safeParse(Object.fromEntries([...fd.entries()].filter(([k]) => !k.startsWith("$"))));
  if (!r.success) return { error: "Revisá los campos.", errores: erroresPorCampo(r.error) };
  const { slug_original, ...datos } = r.data;
  if (RESERVADAS.has(datos.slug)) return { error: "Esa dirección la usa la tienda. Elegí otra.", errores: { slug: ["Dirección reservada"] } };
  const supabase = await clienteServidor();
  const { error } = slug_original
    ? await supabase.from("paginas").update(datos).eq("slug", slug_original)
    : await supabase.from("paginas").insert(datos);
  if (error) return { error: traducirError(error) };
  updateTag(ETIQUETAS.contenido);
  return { ok: true, mensaje: "Página guardada.", slug: datos.slug };
}

export async function borrarPagina(slug: string): Promise<EstadoAccion> {
  const permiso = await verificarPermiso("contenido.gestionar");
  if ("error" in permiso) return { error: permiso.error };
  const supabase = await clienteServidor();
  const { error } = await supabase.from("paginas").delete().eq("slug", slug);
  if (error) return { error: traducirError(error) };
  updateTag(ETIQUETAS.contenido);
  return { ok: true };
}
