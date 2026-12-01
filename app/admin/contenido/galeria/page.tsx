import type { Metadata } from "next";
import { Suspense } from "react";
import { CrudSimple } from "@/components/admin/CrudSimple";
import { requierePermiso } from "@/lib/auth/sesion";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Galería" };

export default function PaginaGaleria() {
  return <Suspense fallback={<div className="esqueleto h-96" />}><Lista /></Suspense>;
}

async function Lista() {
  await requierePermiso("contenido.gestionar");
  const supabase = await clienteServidor();
  const { data } = await supabase.from("galeria").select("*").order("orden");
  return (
    <CrudSimple tabla="galeria" filas={data ?? []} ordenable nuevoTexto="Agregar foto" vacio="Subí fotos de trabajos realizados: eventos, regalos, pedidos especiales."
      columnas={[{ campo: "imagen_url", etiqueta: "Foto", tipo: "imagen" }, { campo: "titulo", etiqueta: "Título" }, { campo: "descripcion", etiqueta: "Descripción" }, { campo: "activo", etiqueta: "Visible", tipo: "casilla" }]}
      campos={[
        { nombre: "imagen_url", etiqueta: "Foto", tipo: "imagen", carpeta: "contenido", requerido: true },
        { nombre: "titulo", etiqueta: "Título", tipo: "texto" },
        { nombre: "descripcion", etiqueta: "Descripción", tipo: "texto" },
        { nombre: "activo", etiqueta: "Visible", tipo: "casilla" },
      ]} />
  );
}
