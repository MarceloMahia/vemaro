import type { Metadata } from "next";
import { Suspense } from "react";
import { CrudSimple } from "@/components/admin/CrudSimple";
import { requierePermiso } from "@/lib/auth/sesion";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Formas de entrega" };

export default function PaginaEntregas() {
  return <Suspense fallback={<div className="esqueleto h-96" />}><Lista /></Suspense>;
}

async function Lista() {
  await requierePermiso("configuracion.gestionar");
  const supabase = await clienteServidor();
  const { data } = await supabase.from("metodos_entrega").select("*").order("orden");
  return (
    <CrudSimple tabla="metodos_entrega" filas={data ?? []} clave="codigo" ordenable nuevoTexto="Nueva forma de entrega"
      columnas={[{ campo: "nombre", etiqueta: "Nombre" }, { campo: "tipo", etiqueta: "Tipo", tipo: "insignia" }, { campo: "costo", etiqueta: "Costo", tipo: "dinero" }, { campo: "gratis_desde", etiqueta: "Gratis desde", tipo: "dinero" }, { campo: "activo", etiqueta: "Activa", tipo: "casilla" }]}
      campos={[
        { nombre: "nombre", etiqueta: "Nombre", tipo: "texto", requerido: true, ancho: "mitad" },
        { nombre: "codigo", etiqueta: "Código interno", tipo: "texto", requerido: true, soloAlta: true, ancho: "mitad", ayuda: "Ej.: envio_caba" },
        { nombre: "tipo", etiqueta: "Tipo", tipo: "select", opciones: [["retiro", "Retiro (el cliente pasa a buscar)"], ["envio", "Envío (pide dirección)"]], ancho: "mitad" },
        { nombre: "tiempo_estimado", etiqueta: "Tiempo estimado", tipo: "texto", ancho: "mitad", ayuda: "Ej.: 3 a 7 días hábiles" },
        { nombre: "costo", etiqueta: "Costo", tipo: "dinero", ancho: "mitad" },
        { nombre: "gratis_desde", etiqueta: "Gratis desde (opcional)", tipo: "dinero", ancho: "mitad" },
        { nombre: "descripcion", etiqueta: "Descripción", tipo: "texto" },
        { nombre: "direccion_retiro", etiqueta: "Dirección o punto de retiro", tipo: "texto", ayuda: "Solo para retiro. Se muestra al cliente." },
        { nombre: "activo", etiqueta: "Activa", tipo: "casilla" },
      ]} />
  );
}
