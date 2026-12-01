import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DetallePedido } from "@/components/tienda/DetallePedido";
import { obtenerConfiguracion } from "@/lib/repos/publico";
import { clienteServidor } from "@/lib/supabase/servidor";
import type { PedidoCliente } from "@/lib/tipos";
import { uuid } from "@/lib/validaciones/comunes";

export const metadata: Metadata = { title: "Seguimiento de pedido", robots: { index: false, follow: false } };

export default function PaginaPedido(props: PageProps<"/pedido/[token]">) {
  return (
    <div className="contenedor py-10 sm:py-14">
      <Suspense fallback={<div className="esqueleto h-96" aria-label="Cargando pedido" />}>
        <Pedido params={props.params} searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

async function Pedido({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ token }, sp] = await Promise.all([params, searchParams]);
  if (!uuid.safeParse(token).success) notFound();
  const supabase = await clienteServidor();
  const [{ data }, config] = await Promise.all([supabase.rpc("pedido_por_token", { p_token: token }), obtenerConfiguracion()]);
  if (!data) notFound();
  return <DetallePedido pedido={data as PedidoCliente} whatsapp={config.whatsapp} nuevo={sp.nuevo === "1"} />;
}
