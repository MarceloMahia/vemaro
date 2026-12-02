import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FormCliente } from "@/components/admin/FormCliente";
import { EncabezadoPagina, Kpi, Tarjeta } from "@/components/admin/Ui";
import { Insignia } from "@/components/ui/Insignia";
import { requierePermiso } from "@/lib/auth/sesion";
import { ESTADOS_PEDIDO, fecha, moneda, nombreCompleto, type EstadoPedido } from "@/lib/formato";
import { clienteServidor } from "@/lib/supabase/servidor";
import { uuid } from "@/lib/validaciones/comunes";

export const metadata: Metadata = { title: "Cliente" };

export default function PaginaCliente(props: PageProps<"/admin/clientes/[id]">) {
  return <Suspense fallback={<div className="esqueleto h-96" />}><Ficha params={props.params} /></Suspense>;
}

async function Ficha({ params }: { params: Promise<{ id: string }> }) {
  const sesion = await requierePermiso("clientes.ver");
  const { id } = await params;
  if (!uuid.safeParse(id).success) notFound();
  const supabase = await clienteServidor();
  const [{ data: c }, { data: pedidos }, { data: direcciones }] = await Promise.all([
    supabase.from("v_clientes").select("*").eq("id", id).maybeSingle(),
    supabase.from("pedidos").select("id, numero, estado, total, creado").eq("cliente_id", id).order("creado", { ascending: false }),
    supabase.from("direcciones").select("*").eq("cliente_id", id).order("predeterminada", { ascending: false }),
  ]);
  if (!c) notFound();
  return (
    <>
      <EncabezadoPagina titulo={nombreCompleto(c.nombre, c.apellido)} volver={{ href: "/admin/clientes", texto: "Clientes" }} bajada={<>{c.email} · {c.registrado ? "Con cuenta" : "Compró sin cuenta"} · Desde {fecha(c.creado)}</>} />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-3">
        <Kpi etiqueta="Total comprado" valor={moneda(c.total_comprado)} icono="efectivo" />
        <Kpi etiqueta="Pedidos" valor={c.pedidos} icono="pedidos" />
        <Kpi etiqueta="Último pedido" valor={c.ultimo_pedido ? fecha(c.ultimo_pedido) : "—"} icono="calendar" />
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <Tarjeta titulo="Historial de compras">
          {(pedidos ?? []).length === 0 ? <p className="text-sm text-tinta-suave">Sin pedidos.</p> : (
            <ul className="-my-2 divide-y divide-linea text-sm">
              {(pedidos ?? []).map((p) => (
                <li key={p.id}><Link href={`/admin/pedidos/${p.id}`} className="flex items-center gap-4 py-2.5 hover:text-salvia">
                  <span className="w-14 font-medium">#{p.numero}</span><span className="flex-1 text-tinta-suave">{fecha(p.creado)}</span>
                  <Insignia tono={ESTADOS_PEDIDO[p.estado as EstadoPedido].tono}>{ESTADOS_PEDIDO[p.estado as EstadoPedido].nombre}</Insignia>
                  <span className="w-24 text-right tabular-nums">{moneda(p.total)}</span>
                </Link></li>
              ))}
            </ul>
          )}
        </Tarjeta>
        <div className="space-y-6">
          <Tarjeta titulo="Datos y observaciones"><FormCliente c={c} puedeEditar={sesion.permisos.includes("clientes.gestionar")} /></Tarjeta>
          <Tarjeta titulo="Direcciones">
            {(direcciones ?? []).length === 0 ? <p className="text-sm text-tinta-suave">Sin direcciones guardadas.</p> : (
              <ul className="space-y-3 text-sm">{(direcciones ?? []).map((d) => (
                <li key={d.id}><p className="font-medium">{d.alias ?? "Dirección"}{d.predeterminada && " · principal"}</p><p className="text-tinta-suave">{d.calle} {d.numero}{d.piso_depto ? ` ${d.piso_depto}` : ""}, {d.ciudad}, {d.provincia} ({d.codigo_postal})</p></li>
              ))}</ul>
            )}
          </Tarjeta>
        </div>
      </div>
    </>
  );
}
