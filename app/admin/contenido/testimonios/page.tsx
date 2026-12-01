import type { Metadata } from "next";
import { Suspense } from "react";
import { CrudSimple } from "@/components/admin/CrudSimple";
import { requierePermiso } from "@/lib/auth/sesion";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Testimonios" };

export default function PaginaTestimonios() {
  return <Suspense fallback={<div className="esqueleto h-96" />}><Lista /></Suspense>;
}

async function Lista() {
  await requierePermiso("contenido.gestionar");
  const supabase = await clienteServidor();
  const { data } = await supabase.from("testimonios").select("*").order("orden");
  return (
    <CrudSimple tabla="testimonios" filas={data ?? []} ordenable nuevoTexto="Nuevo testimonio" vacio="Cargá opiniones reales de clientes (con su permiso)."
      columnas={[{ campo: "nombre", etiqueta: "Nombre" }, { campo: "texto", etiqueta: "Testimonio" }, { campo: "calificacion", etiqueta: "Estrellas", alinear: "derecha" }, { campo: "activo", etiqueta: "Visible", tipo: "casilla" }]}
      campos={[
        { nombre: "nombre", etiqueta: "Nombre", tipo: "texto", requerido: true, ancho: "mitad" },
        { nombre: "ubicacion", etiqueta: "Ciudad o barrio", tipo: "texto", ancho: "mitad" },
        { nombre: "texto", etiqueta: "Testimonio", tipo: "area", requerido: true },
        { nombre: "calificacion", etiqueta: "Calificación", tipo: "select", opciones: [["5", "★★★★★"], ["4", "★★★★"], ["3", "★★★"], ["2", "★★"], ["1", "★"]], ancho: "mitad" },
        { nombre: "activo", etiqueta: "Visible", tipo: "casilla", ancho: "mitad" },
      ]} />
  );
}
