import type { Metadata } from "next";
import { Suspense } from "react";
import { CrudSimple } from "@/components/admin/CrudSimple";
import { requierePermiso } from "@/lib/auth/sesion";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Preguntas frecuentes" };

export default function PaginaPreguntasAdmin() {
  return <Suspense fallback={<div className="esqueleto h-96" />}><Lista /></Suspense>;
}

async function Lista() {
  await requierePermiso("contenido.gestionar");
  const supabase = await clienteServidor();
  const { data } = await supabase.from("preguntas_frecuentes").select("*").order("orden");
  return (
    <CrudSimple tabla="preguntas_frecuentes" filas={data ?? []} ordenable nuevoTexto="Nueva pregunta"
      columnas={[{ campo: "pregunta", etiqueta: "Pregunta" }, { campo: "grupo", etiqueta: "Grupo" }, { campo: "activo", etiqueta: "Visible", tipo: "casilla" }]}
      campos={[
        { nombre: "pregunta", etiqueta: "Pregunta", tipo: "texto", requerido: true },
        { nombre: "respuesta", etiqueta: "Respuesta", tipo: "area", requerido: true, ayuda: "Admite **negrita**, listas con - y [enlaces](/contacto)." },
        { nombre: "grupo", etiqueta: "Grupo", tipo: "texto", ayuda: "Productos, Pedidos, Pagos y envíos…", ancho: "mitad" },
        { nombre: "activo", etiqueta: "Visible", tipo: "casilla", ancho: "mitad" },
      ]} />
  );
}
