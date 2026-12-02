import type { Metadata } from "next";
import { Suspense } from "react";
import { FormConfiguracion } from "@/components/admin/FormConfiguracion";
import { requierePermiso } from "@/lib/auth/sesion";
import { clienteServidor } from "@/lib/supabase/servidor";
import type { Configuracion } from "@/lib/tipos";

export const metadata: Metadata = { title: "Configuración" };

export default function PaginaConfiguracion() {
  return <Suspense fallback={<div className="esqueleto h-96" />}><Formulario /></Suspense>;
}

async function Formulario() {
  await requierePermiso("configuracion.gestionar");
  const supabase = await clienteServidor();
  const { data } = await supabase.from("configuracion").select("*").eq("id", 1).single();
  return <FormConfiguracion c={{ ...(data as Configuracion), pedido_minimo: Number(data?.pedido_minimo ?? 0) }} />;
}
