import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Foto } from "@/components/ui/Foto";
import { Insignia } from "@/components/ui/Insignia";
import { requiereSesion } from "@/lib/auth/sesion";
import { ESTADOS_PEDIDO, fecha, moneda, type EstadoPedido } from "@/lib/formato";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Mis pedidos", robots: { index: false } };

type ResumenPedido = { id: string; numero: number; estado: EstadoPedido; creado: string; total: number; cantidad: number; imagen: string | null };

export default function PaginaMisPedidos() {
  return (
    <>
      <h1 className="titulo-display mb-6 text-4xl">Mis pedidos</h1>
      <Suspense fallback={<div className="esqueleto h-64" />}>
        <Lista />
      </Suspense>
    </>
  );
}

async function Lista() {
  await requiereSesion("/cuenta/pedidos");
  const supabase = await clienteServidor();
  const { data } = await supabase.rpc("mis_pedidos");
  const pedidos = (data as ResumenPedido[] | null) ?? [];
  if (pedidos.length === 0) {
    return (
      <div className="tarjeta p-8 text-center">
        <p className="font-display text-2xl">Todavía no hay pedidos</p>
        <p className="mt-2 text-tinta-suave">Si compraste sin cuenta con este mismo email, tus pedidos aparecen acá automáticamente.</p>
        <Link href="/productos" className="btn btn-primario mt-6">Ir a la tienda</Link>
      </div>
    );
  }
  return (
    <ul className="space-y-3">
      {pedidos.map((p) => (
        <li key={p.id}>
          <Link href={`/cuenta/pedidos/${p.id}`} className="tarjeta flex items-center gap-4 p-4 transition hover:border-tinta/30">
            <span className="relative h-16 w-14 shrink-0 overflow-hidden rounded-lg bg-superficie-2"><Foto src={p.imagen} alt="" sizes="56px" /></span>
            <span className="min-w-0 flex-1">
              <span className="block font-medium">Pedido #{p.numero}</span>
              <span className="block text-sm text-tinta-suave">{fecha(p.creado)} · {p.cantidad} {p.cantidad === 1 ? "producto" : "productos"}</span>
            </span>
            <span className="flex flex-col items-end gap-1">
              <Insignia tono={ESTADOS_PEDIDO[p.estado].tono}>{ESTADOS_PEDIDO[p.estado].nombre}</Insignia>
              <span className="tabular-nums">{moneda(p.total)}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
