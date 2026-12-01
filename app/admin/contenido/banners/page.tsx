import type { Metadata } from "next";
import { Suspense } from "react";
import { CrudSimple } from "@/components/admin/CrudSimple";
import { requierePermiso } from "@/lib/auth/sesion";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Banners" };

export default function PaginaBanners() {
  return <Suspense fallback={<div className="esqueleto h-96" />}><Lista /></Suspense>;
}

async function Lista() {
  await requierePermiso("contenido.gestionar");
  const supabase = await clienteServidor();
  const { data } = await supabase.from("banners").select("*").order("orden");
  return (
    <>
      <p className="mb-4 text-sm text-tinta-suave">Si hay banners activos, reemplazan al banner principal de la portada y se muestran como carrusel. Usá fotos horizontales (2100 × 900 px aprox.).</p>
      <CrudSimple tabla="banners" filas={data ?? []} ordenable nuevoTexto="Nuevo banner" vacio="No hay banners: la portada usa el banner principal."
        columnas={[{ campo: "imagen_url", etiqueta: "Imagen", tipo: "imagen" }, { campo: "titulo", etiqueta: "Título" }, { campo: "desde", etiqueta: "Desde", tipo: "fecha" }, { campo: "hasta", etiqueta: "Hasta", tipo: "fecha" }, { campo: "activo", etiqueta: "Activo", tipo: "casilla" }]}
        campos={[
          { nombre: "imagen_url", etiqueta: "Imagen", tipo: "imagen", carpeta: "contenido", requerido: true },
          { nombre: "titulo", etiqueta: "Título", tipo: "texto", requerido: true },
          { nombre: "subtitulo", etiqueta: "Subtítulo", tipo: "area" },
          { nombre: "enlace_texto", etiqueta: "Texto del botón", tipo: "texto", ancho: "mitad" },
          { nombre: "enlace_url", etiqueta: "Enlace del botón", tipo: "texto", ancho: "mitad", ayuda: "Ej.: /categoria/temporada" },
          { nombre: "desde", etiqueta: "Mostrar desde", tipo: "fecha", ancho: "mitad" },
          { nombre: "hasta", etiqueta: "Mostrar hasta", tipo: "fecha", ancho: "mitad" },
          { nombre: "activo", etiqueta: "Activo", tipo: "casilla" },
        ]} />
    </>
  );
}
