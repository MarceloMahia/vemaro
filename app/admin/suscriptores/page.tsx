import type { Metadata } from "next";
import { Suspense } from "react";
import { AccionesSuscriptor } from "@/components/admin/AccionesMensajes";
import { EncabezadoPagina, Tabla } from "@/components/admin/Ui";
import { Icono } from "@/components/ui/Icono";
import { Insignia } from "@/components/ui/Insignia";
import { requierePermiso } from "@/lib/auth/sesion";
import { fecha } from "@/lib/formato";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Suscriptores" };
const ORIGEN: Record<string, string> = { pie: "Pie de página", checkout: "Al comprar", cuenta: "Mi cuenta", panel: "Panel" };

export default function PaginaSuscriptores() {
  return (
    <>
      <EncabezadoPagina titulo="Suscriptores" bajada="Emails que aceptaron recibir novedades. Exportalos para tu herramienta de email marketing."
        acciones={/* Descarga de archivo: enlace normal, no navegación del cliente */
          // eslint-disable-next-line @next/next/no-html-link-for-pages
          <a href="/api/admin/suscriptores" className="btn btn-secundario btn-chico"><Icono nombre="descargar" tamano={16} /> Exportar CSV</a>} />
      <Suspense fallback={<div className="esqueleto h-96" />}><Lista /></Suspense>
    </>
  );
}

async function Lista() {
  await requierePermiso("clientes.ver");
  const supabase = await clienteServidor();
  const { data } = await supabase.from("suscriptores").select("*").order("creado", { ascending: false }).limit(1000);
  const filas = data ?? [];
  return (
    <Tabla vacia={!filas.length} mensajeVacia="Todavía no hay suscriptores.">
      <thead><tr><th>Email</th><th>Origen</th><th>Alta</th><th>Estado</th><th className="text-right">Acciones</th></tr></thead>
      <tbody>{filas.map((s) => (
        <tr key={s.id}><td>{s.email}</td><td className="text-tinta-suave">{ORIGEN[s.origen] ?? s.origen}</td><td className="text-tinta-suave">{fecha(s.creado)}</td>
          <td><Insignia tono={s.activo ? "verde" : "gris"}>{s.activo ? "Activo" : "Baja"}</Insignia></td><td><AccionesSuscriptor id={s.id} activo={s.activo} /></td></tr>
      ))}</tbody>
    </Tabla>
  );
}
