import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DetallePedido } from "@/components/tienda/DetallePedido";
import { requiereSesion } from "@/lib/auth/sesion";
import { obtenerConfiguracion } from "@/lib/repos/publico";
import { clienteServidor } from "@/lib/supabase/servidor";
import type { PedidoCliente } from "@/lib/tipos";
import { uuid } from "@/lib/validaciones/comunes";

export const metadata: Metadata = { title: "Detalle del pedido", robots: { index: false } };

export default function PaginaMiPedido(props: PageProps<"/cuenta/pedidos/[id]">) {
  return (
    <>
      <Link href="/cuenta/pedidos" className="text-sm text-tinta-suave hover:text-tinta">← Mis pedidos</Link>
      <div className="mt-4">
        <Suspense fallback={<div className="esqueleto h-96" />}>
          <Detalle params={props.params} />
        </Suspense>
      </div>
    </>
  );
}

async function Detalle({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requiereSesion(`/cuenta/pedidos/${id}`);
  if (!uuid.safeParse(id).success) notFound();
  const supabase = await clienteServidor();
  const [{ data }, config] = await Promise.all([supabase.rpc("mi_pedido", { p_pedido: id }), obtenerConfiguracion()]);
  if (!data) notFound();
  return <DetallePedido pedido={data as PedidoCliente} whatsapp={config.whatsapp} />;
}
