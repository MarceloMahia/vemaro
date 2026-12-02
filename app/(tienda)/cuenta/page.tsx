import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FormCuenta } from "@/components/tienda/cuenta/Formularios";
import { Aviso } from "@/components/ui/Aviso";
import { Insignia } from "@/components/ui/Insignia";
import { requiereSesion } from "@/lib/auth/sesion";
import { ESTADOS_PEDIDO, fecha, moneda, type EstadoPedido } from "@/lib/formato";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Mi cuenta", robots: { index: false } };

export default function PaginaCuenta(props: PageProps<"/cuenta">) {
  return (
    <Suspense fallback={<div className="esqueleto h-96" />}>
      <Cuenta searchParams={props.searchParams} />
    </Suspense>
  );
}

type ResumenPedido = { id: string; numero: number; estado: EstadoPedido; creado: string; total: number; cantidad: number };

async function Cuenta({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [sesion, sp] = await Promise.all([requiereSesion("/cuenta"), searchParams]);
  const supabase = await clienteServidor();
  const [{ data: cuenta }, { data: pedidos }] = await Promise.all([supabase.rpc("mi_cuenta"), supabase.rpc("mis_pedidos")]);
  const recientes = ((pedidos as ResumenPedido[] | null) ?? []).slice(0, 3);
  return (
    <div className="space-y-12">
      {sp.verificado === "1" && <Aviso tipo="exito">¡Tu email quedó verificado! Ya podés usar tu cuenta.</Aviso>}
      {sp.contrasena === "1" && <Aviso tipo="exito">Cambiamos tu contraseña.</Aviso>}
      <section aria-labelledby="titulo-datos">
        <h1 id="titulo-datos" className="titulo-display mb-6 text-4xl">Mis datos</h1>
        <FormCuenta cuenta={{ email: sesion.email, nombre: null, apellido: null, telefono: null, documento: null, acepta_novedades: false, ...(cuenta ?? {}) }} />
      </section>
      <section aria-labelledby="titulo-recientes">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 id="titulo-recientes" className="titulo-display text-3xl">Últimos pedidos</h2>
          <Link href="/cuenta/pedidos" className="text-sm text-salvia hover:underline">Ver todos</Link>
        </div>
        {recientes.length === 0 ? (
          <p className="text-tinta-suave">Todavía no hiciste pedidos. <Link href="/productos" className="text-salvia underline">Ir a la tienda</Link></p>
        ) : (
          <ul className="divide-y divide-linea rounded-2xl border border-linea bg-superficie">
            {recientes.map((p) => (
              <li key={p.id}>
                <Link href={`/cuenta/pedidos/${p.id}`} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 hover:bg-superficie-2/60">
                  <span><span className="font-medium">#{p.numero}</span> <span className="text-sm text-tinta-suave">· {fecha(p.creado)}</span></span>
                  <Insignia tono={ESTADOS_PEDIDO[p.estado].tono}>{ESTADOS_PEDIDO[p.estado].nombre}</Insignia>
                  <span className="tabular-nums">{moneda(p.total)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
