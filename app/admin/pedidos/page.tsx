import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BarraFiltros, CampoBusqueda, EncabezadoPagina, Paginacion, paginaDesde, primerValor, SelectFiltro, Tabla } from "@/components/admin/Ui";
import { Insignia } from "@/components/ui/Insignia";
import { requierePermiso } from "@/lib/auth/sesion";
import { ESTADOS_PAGO, ESTADOS_PEDIDO, fechaHora, moneda, nombreCompleto, type EstadoPedido } from "@/lib/formato";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Pedidos" };
const POR_PAGINA = 25;

export default function PaginaPedidos(props: PageProps<"/admin/pedidos">) {
  return (
    <>
      <EncabezadoPagina titulo="Pedidos" bajada="Buscá por número, nombre, email o teléfono. Tocá un pedido para ver el detalle y cambiar su estado." />
      <Suspense fallback={<div className="esqueleto h-96" />}>
        <Listado searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}

type Fila = { id: string; numero: number; nombre: string; apellido: string | null; email: string; telefono: string; estado: EstadoPedido; estado_pago: string; total: number; creado: string; metodo_entrega_nombre: string; metodo_pago_nombre: string };

async function Listado({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requierePermiso("pedidos.gestionar");
  const sp = await searchParams;
  const q = primerValor(sp.q)?.trim().slice(0, 80);
  const estado = primerValor(sp.estado);
  const desde = primerValor(sp.desde);
  const hasta = primerValor(sp.hasta);
  const pagina = paginaDesde(sp.pagina);
  const supabase = await clienteServidor();

  let consulta = supabase
    .from("pedidos")
    .select("id, numero, nombre, apellido, email, telefono, estado, estado_pago, total, creado, metodo_entrega_nombre, metodo_pago_nombre", { count: "exact" })
    .order("creado", { ascending: false })
    .range((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA - 1);
  if (estado === "abiertos") consulta = consulta.not("estado", "in", "(entregado,cancelado)");
  else if (estado && estado in ESTADOS_PEDIDO) consulta = consulta.eq("estado", estado);
  if (desde && /^\d{4}-\d{2}-\d{2}$/.test(desde)) consulta = consulta.gte("creado", `${desde}T00:00:00-03:00`);
  if (hasta && /^\d{4}-\d{2}-\d{2}$/.test(hasta)) consulta = consulta.lte("creado", `${hasta}T23:59:59-03:00`);
  if (q) {
    const limpio = q.replace(/[%,()]/g, " ").trim();
    const numero = Number(limpio.replace("#", ""));
    consulta = Number.isInteger(numero) && numero > 0
      ? consulta.eq("numero", numero)
      : consulta.or(`nombre.ilike.%${limpio}%,apellido.ilike.%${limpio}%,email.ilike.%${limpio}%,telefono.ilike.%${limpio}%`);
  }
  const { data, count } = await consulta;
  const filas = (data ?? []) as Fila[];
  const url = (p: number) => {
    const u = new URLSearchParams(Object.entries({ q, estado, desde, hasta }).filter(([, v]) => v) as [string, string][]);
    if (p > 1) u.set("pagina", String(p));
    return `/admin/pedidos?${u}`;
  };

  return (
    <>
      <BarraFiltros accion="/admin/pedidos">
        <CampoBusqueda valor={q} placeholder="#1001, nombre, email o teléfono" />
        <SelectFiltro nombre="estado" valor={estado} etiqueta="Estado" opciones={[["", "Todos los estados"], ["abiertos", "Abiertos (sin cerrar)"], ...Object.entries(ESTADOS_PEDIDO).map(([k, v]): [string, string] => [k, v.nombre])]} />
        <label className="text-sm"><span className="sr-only">Desde</span><input type="date" name="desde" defaultValue={desde} className="campo min-h-9 w-auto py-1.5 text-sm" aria-label="Desde" /></label>
        <label className="text-sm"><span className="sr-only">Hasta</span><input type="date" name="hasta" defaultValue={hasta} className="campo min-h-9 w-auto py-1.5 text-sm" aria-label="Hasta" /></label>
      </BarraFiltros>
      <Tabla vacia={filas.length === 0} mensajeVacia="No hay pedidos con esos filtros.">
        <thead><tr><th>Pedido</th><th>Cliente</th><th>Estado</th><th>Pago</th><th>Entrega</th><th className="text-right">Total</th></tr></thead>
        <tbody>
          {filas.map((f) => (
            <tr key={f.id}>
              <td><Link href={`/admin/pedidos/${f.id}`} className="font-medium hover:text-salvia">#{f.numero}</Link><span className="block text-xs text-tinta-suave">{fechaHora(f.creado)}</span></td>
              <td><span className="block">{nombreCompleto(f.nombre, f.apellido)}</span><span className="block text-xs text-tinta-suave">{f.email}</span></td>
              <td><Insignia tono={ESTADOS_PEDIDO[f.estado].tono}>{ESTADOS_PEDIDO[f.estado].nombre}</Insignia></td>
              <td><Insignia tono={ESTADOS_PAGO[f.estado_pago]?.tono}>{ESTADOS_PAGO[f.estado_pago]?.nombre}</Insignia><span className="block text-xs text-tinta-suave">{f.metodo_pago_nombre}</span></td>
              <td className="text-tinta-suave">{f.metodo_entrega_nombre}</td>
              <td className="text-right font-medium tabular-nums">{moneda(f.total)}</td>
            </tr>
          ))}
        </tbody>
      </Tabla>
      <Paginacion pagina={pagina} total={count ?? 0} porPagina={POR_PAGINA} href={url} />
    </>
  );
}
