import type { Metadata } from "next";
import { Suspense } from "react";
import { AccionesMensaje } from "@/components/admin/AccionesMensajes";
import { EncabezadoPagina } from "@/components/admin/Ui";
import { requierePermiso } from "@/lib/auth/sesion";
import { fechaHora } from "@/lib/formato";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Mensajes" };

export default function PaginaMensajes() {
  return (
    <>
      <EncabezadoPagina titulo="Mensajes de contacto" bajada="Lo que escriben desde el formulario de la tienda." />
      <Suspense fallback={<div className="esqueleto h-96" />}><Lista /></Suspense>
    </>
  );
}

async function Lista() {
  await requierePermiso("clientes.ver");
  const supabase = await clienteServidor();
  const { data } = await supabase.from("mensajes_contacto").select("*").order("leido").order("creado", { ascending: false }).limit(200);
  const mensajes = data ?? [];
  if (!mensajes.length) return <div className="rounded-xl border border-dashed border-linea bg-superficie px-6 py-14 text-center text-sm text-tinta-suave">No hay mensajes todavía.</div>;
  return (
    <ul className="space-y-3">
      {mensajes.map((m) => (
        <li key={m.id} className={`rounded-xl border bg-superficie p-5 shadow-suave ${m.leido ? "border-linea" : "border-salvia"}`}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="font-medium">{!m.leido && <span className="mr-2 inline-block h-2 w-2 rounded-full bg-arcilla" aria-label="Sin leer" />}{m.nombre} <span className="font-normal text-tinta-suave">· {m.email}{m.telefono ? ` · ${m.telefono}` : ""}</span></p>
              <p className="text-sm text-tinta-suave">{m.asunto ?? "Consulta"} · {fechaHora(m.creado)}</p>
            </div>
            <AccionesMensaje id={m.id} leido={m.leido} email={m.email} asunto={m.asunto} />
          </div>
          <p className="mt-3 text-sm whitespace-pre-line">{m.mensaje}</p>
        </li>
      ))}
    </ul>
  );
}
