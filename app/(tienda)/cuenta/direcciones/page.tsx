import type { Metadata } from "next";
import { Suspense } from "react";
import { ListaDirecciones } from "@/components/tienda/cuenta/Formularios";
import { requiereSesion } from "@/lib/auth/sesion";
import { nombreCompleto } from "@/lib/formato";
import { clienteServidor } from "@/lib/supabase/servidor";
import type { Direccion } from "@/lib/tipos";

export const metadata: Metadata = { title: "Mis direcciones", robots: { index: false } };

export default function PaginaDirecciones() {
  return (
    <>
      <h1 className="titulo-display mb-2 text-4xl">Direcciones de entrega</h1>
      <p className="mb-6 text-tinta-suave">Las usás para completar el envío en un clic al finalizar la compra.</p>
      <Suspense fallback={<div className="esqueleto h-48" />}>
        <Direcciones />
      </Suspense>
    </>
  );
}

async function Direcciones() {
  const sesion = await requiereSesion("/cuenta/direcciones");
  const supabase = await clienteServidor();
  const { data } = await supabase.rpc("mi_cuenta");
  const cuenta = data as { direcciones: Direccion[] } | null;
  return <ListaDirecciones direcciones={cuenta?.direcciones ?? []} destinatario={nombreCompleto(sesion.nombre, sesion.apellido)} />;
}
