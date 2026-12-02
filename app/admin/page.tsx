import Link from "next/link";
import { Suspense } from "react";
import { GraficoVentas } from "@/components/admin/GraficoVentas";
import { EncabezadoPagina, Kpi, Tarjeta } from "@/components/admin/Ui";
import { Aviso } from "@/components/ui/Aviso";
import { Insignia } from "@/components/ui/Insignia";
import { requierePermiso } from "@/lib/auth/sesion";
import { ESTADOS_PEDIDO, fechaHora, moneda, nombreCompleto, numero, type EstadoPedido } from "@/lib/formato";
import { clienteServidor } from "@/lib/supabase/servidor";

type Resumen = {
  pedidos_total: number;
  pedidos_pendientes: number;
  pedidos_para_preparar: number;
  pedidos_por_estado: Record<string, number>;
  productos_activos: number;
  productos_sin_stock: number;
  variantes_stock_bajo: number;
  clientes_registrados: number;
  clientes_total: number;
  mensajes_sin_leer: number;
  mas_vendidos: { nombre: string; producto_id: string | null; unidades: number; importe: number }[];
  ultimos_pedidos: { id: string; numero: number; nombre: string; apellido: string | null; estado: EstadoPedido; total: number; creado: string }[];
  ventas: null | { total: number; hoy: number; mes: number; pedidos_mes: number; ticket_promedio: number; serie: { fecha: string; total: number; pedidos: number }[] };
};

export default function Resumen(props: PageProps<"/admin">) {
  return (
    <Suspense fallback={<div className="esqueleto h-96" />}>
      <Contenido searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Contenido({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [sesion, sp] = await Promise.all([requierePermiso("panel.ver"), searchParams]);
  const supabase = await clienteServidor();
  const { data, error } = await supabase.rpc("dashboard_resumen");
  if (error || !data) return <Aviso tipo="error">No pudimos cargar el resumen. Probá recargar la página.</Aviso>;
  const r = data as Resumen;
  const v = r.ventas;

  return (
    <>
      {sp.sin_permiso === "1" && <Aviso tipo="aviso" className="mb-6">No tenés permiso para entrar a esa sección. Pedíselo a un administrador.</Aviso>}
      <EncabezadoPagina
        titulo={`Hola${sesion.nombre ? `, ${sesion.nombre}` : ""}`}
        bajada="Así viene la tienda."
        acciones={
          <>
            {sesion.permisos.includes("productos.gestionar") && <Link href="/admin/productos/nuevo" className="btn btn-primario btn-chico">+ Nuevo producto</Link>}
            {sesion.permisos.includes("pedidos.gestionar") && <Link href="/admin/pedidos" className="btn btn-secundario btn-chico">Ver pedidos</Link>}
          </>
        }
      />

      {v && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Kpi etiqueta="Ventas de hoy" valor={moneda(v.hoy)} icono="efectivo" />
          <Kpi etiqueta="Ventas del mes" valor={moneda(v.mes)} detalle={`${numero(v.pedidos_mes)} pedidos confirmados`} icono="calendar" />
          <Kpi etiqueta="Ventas totales" valor={moneda(v.total)} detalle={`Ticket promedio ${moneda(v.ticket_promedio)}`} icono="pedidos" />
          <Kpi etiqueta="Pedidos" valor={numero(r.pedidos_total)} detalle="Sin contar cancelados" icono="caja" href="/admin/pedidos" />
        </div>
      )}

      <div className={`grid grid-cols-2 gap-4 lg:grid-cols-4 ${v ? "mt-4" : ""}`}>
        <Kpi etiqueta="Pedidos pendientes" valor={numero(r.pedidos_pendientes)} detalle="Pendientes o esperando pago" icono="reloj" tono={r.pedidos_pendientes ? "aviso" : "salvia"} href="/admin/pedidos?estado=esperando_pago" />
        <Kpi etiqueta="Para preparar" valor={numero(r.pedidos_para_preparar)} detalle="Pagados o en preparación" icono="pincel" tono="info" href="/admin/pedidos?estado=pago_confirmado" />
        <Kpi etiqueta="Productos activos" valor={numero(r.productos_activos)} detalle={`${r.productos_sin_stock} sin stock · ${r.variantes_stock_bajo} variantes bajo mínimo`} icono="productos" tono={r.productos_sin_stock ? "arcilla" : "salvia"} href="/admin/inventario?estado=bajo" />
        <Kpi etiqueta="Clientes registrados" valor={numero(r.clientes_registrados)} detalle={`${numero(r.clientes_total)} compradores en total`} icono="clientes" href="/admin/clientes" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        {v ? (
          <Tarjeta titulo="Ventas confirmadas por día · últimos 30 días">
            <GraficoVentas serie={v.serie} />
          </Tarjeta>
        ) : (
          <Tarjeta titulo="Pedidos por estado">
            <ul className="grid gap-2 sm:grid-cols-2">
              {Object.entries(ESTADOS_PEDIDO).map(([k, e]) => (
                <li key={k} className="flex items-center justify-between rounded-lg bg-superficie-2/60 px-3 py-2 text-sm">
                  <Insignia tono={e.tono}>{e.nombre}</Insignia>
                  <span className="tabular-nums">{r.pedidos_por_estado[k] ?? 0}</span>
                </li>
              ))}
            </ul>
          </Tarjeta>
        )}
        <Tarjeta titulo="Más vendidos · 90 días">
          {r.mas_vendidos.length === 0 ? (
            <p className="text-sm text-tinta-suave">Todavía no hay ventas en este período.</p>
          ) : (
            <ol className="space-y-3">
              {r.mas_vendidos.map((m, i) => {
                const maximo = r.mas_vendidos[0].unidades || 1;
                return (
                  <li key={m.nombre + i} className="text-sm">
                    <div className="flex justify-between gap-3">
                      <span className="truncate">{i + 1}. {m.producto_id ? <Link className="hover:underline" href={`/admin/productos/${m.producto_id}`}>{m.nombre}</Link> : m.nombre}</span>
                      <span className="shrink-0 tabular-nums text-tinta-suave">{m.unidades} u.</span>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-superficie-2">
                      <div className="h-1.5 rounded-full" style={{ width: `${(m.unidades / maximo) * 100}%`, background: "var(--grafico)" }} />
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </Tarjeta>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        {sesion.permisos.includes("pedidos.gestionar") && (
          <Tarjeta titulo="Últimos pedidos" acciones={<Link href="/admin/pedidos" className="text-sm text-salvia hover:underline">Ver todos</Link>}>
            <ul className="-my-2 divide-y divide-linea">
              {r.ultimos_pedidos.map((p) => (
                <li key={p.id}>
                  <Link href={`/admin/pedidos/${p.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 text-sm hover:text-salvia">
                    <span className="w-14 font-medium">#{p.numero}</span>
                    <span className="min-w-32 flex-1 truncate">{nombreCompleto(p.nombre, p.apellido)}</span>
                    <Insignia tono={ESTADOS_PEDIDO[p.estado].tono}>{ESTADOS_PEDIDO[p.estado].nombre}</Insignia>
                    <span className="w-24 text-right tabular-nums">{moneda(p.total)}</span>
                    <span className="hidden w-44 text-right text-xs text-tinta-suave sm:inline">{fechaHora(p.creado)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Tarjeta>
        )}
        <Tarjeta titulo="Para atender">
          <ul className="space-y-2 text-sm">
            <Pendiente href="/admin/pedidos?estado=esperando_pago" texto="Pedidos esperando pago" n={r.pedidos_por_estado.esperando_pago ?? 0} />
            <Pendiente href="/admin/pedidos?estado=pendiente" texto="Pedidos para confirmar" n={r.pedidos_por_estado.pendiente ?? 0} />
            <Pendiente href="/admin/inventario?estado=bajo" texto="Variantes con stock bajo" n={r.variantes_stock_bajo} />
            <Pendiente href="/admin/mensajes" texto="Mensajes sin leer" n={r.mensajes_sin_leer} />
          </ul>
        </Tarjeta>
      </div>
    </>
  );
}

function Pendiente({ href, texto, n }: { href: string; texto: string; n: number }) {
  return (
    <li>
      <Link href={href} className="flex items-center justify-between rounded-lg px-3 py-2.5 hover:bg-superficie-2">
        <span>{texto}</span>
        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${n ? "bg-aviso-suave text-aviso" : "bg-superficie-2 text-tinta-suave"}`}>{n}</span>
      </Link>
    </li>
  );
}
