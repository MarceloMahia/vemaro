import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { MovimientoStock } from "@/components/admin/MovimientoStock";
import { BarraFiltros, CampoBusqueda, EncabezadoPagina, Paginacion, paginaDesde, primerValor, SelectFiltro, Tabla, Tarjeta } from "@/components/admin/Ui";
import { Foto } from "@/components/ui/Foto";
import { Insignia } from "@/components/ui/Insignia";
import { requierePermiso } from "@/lib/auth/sesion";
import { fechaHora, MODOS_STOCK } from "@/lib/formato";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Inventario" };
const POR_PAGINA = 30;

export default function PaginaInventario(props: PageProps<"/admin/inventario">) {
  return (
    <>
      <EncabezadoPagina titulo="Inventario" bajada="Stock por variante. Cada ingreso, egreso, ajuste, venta o devolución queda registrado en el historial." />
      <Suspense fallback={<div className="esqueleto h-96" />}>
        <Contenido searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}

type Fila = { variante_id: string; variante: string; sku: string | null; stock: number; stock_minimo: number; activa: boolean; producto_id: string; producto: string; modo_stock: string; estado: string; stock_bajo: boolean; sin_stock: boolean; imagen_url: string | null };
const TIPOS: Record<string, { nombre: string; tono: "verde" | "rojo" | "azul" | "ambar" | "gris" }> = {
  ingreso: { nombre: "Ingreso", tono: "verde" }, egreso: { nombre: "Egreso", tono: "rojo" }, ajuste: { nombre: "Ajuste", tono: "ambar" },
  venta: { nombre: "Venta", tono: "azul" }, devolucion: { nombre: "Devolución", tono: "gris" },
};

async function Contenido({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requierePermiso("inventario.gestionar");
  const sp = await searchParams;
  const q = primerValor(sp.q)?.trim().slice(0, 80);
  const estado = primerValor(sp.estado);
  const pagina = paginaDesde(sp.pagina);
  const supabase = await clienteServidor();
  let consulta = supabase.from("v_inventario").select("*", { count: "exact" }).neq("estado", "archivado").eq("activa", true)
    .order("stock_bajo", { ascending: false }).order("producto").order("variante")
    .range((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA - 1);
  if (q) consulta = consulta.ilike("busqueda", `%${q.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")}%`);
  if (estado === "bajo") consulta = consulta.eq("stock_bajo", true);
  if (estado === "sin") consulta = consulta.eq("sin_stock", true);
  if (estado === "pedido") consulta = consulta.eq("modo_stock", "bajo_pedido");
  const [{ data, count }, { data: movimientos }] = await Promise.all([
    consulta,
    supabase.from("movimientos_stock").select("id, tipo, cantidad, stock_resultante, motivo, creado, pedido_id, variantes(nombre, productos(nombre))").order("creado", { ascending: false }).limit(15),
  ]);
  const filas = (data ?? []) as Fila[];
  const url = (p: number) => `/admin/inventario?${new URLSearchParams({ ...(q ? { q } : {}), ...(estado ? { estado } : {}), ...(p > 1 ? { pagina: String(p) } : {}) })}`;

  return (
    <div className="space-y-6">
      <div>
        <BarraFiltros accion="/admin/inventario">
          <CampoBusqueda valor={q} placeholder="Buscar producto…" />
          <SelectFiltro nombre="estado" valor={estado} etiqueta="Estado de stock" opciones={[["", "Todo"], ["bajo", "Bajo el mínimo"], ["sin", "Sin stock"], ["pedido", "Bajo pedido"]]} />
        </BarraFiltros>
        <Tabla vacia={filas.length === 0} mensajeVacia="No hay variantes con esos filtros.">
          <thead><tr><th>Producto / variante</th><th>SKU</th><th>Modo</th><th className="text-right">Stock</th><th className="text-right">Mínimo</th><th className="text-right">Acción</th></tr></thead>
          <tbody>
            {filas.map((f) => (
              <tr key={f.variante_id}>
                <td>
                  <div className="flex items-center gap-3">
                    <span className="relative h-10 w-9 shrink-0 overflow-hidden rounded bg-superficie-2"><Foto src={f.imagen_url} alt="" sizes="36px" /></span>
                    <span><Link href={`/admin/productos/${f.producto_id}`} className="font-medium hover:text-salvia">{f.producto}</Link>{f.variante !== "Única" && <span className="block text-xs text-tinta-suave">{f.variante}</span>}</span>
                  </div>
                </td>
                <td className="text-tinta-suave">{f.sku ?? "—"}</td>
                <td className="text-xs">{MODOS_STOCK[f.modo_stock]?.nombre}</td>
                <td className="text-right">
                  {f.modo_stock === "bajo_pedido" ? <span className="text-tinta-suave">—</span> : (
                    <span className={`font-medium tabular-nums ${f.sin_stock ? "text-peligro" : f.stock_bajo ? "text-aviso" : ""}`}>{f.stock}</span>
                  )}
                  {f.stock_bajo && f.modo_stock !== "bajo_pedido" && <Insignia tono={f.stock === 0 ? "rojo" : "ambar"} className="ml-2">{f.stock === 0 ? "Sin stock" : "Bajo"}</Insignia>}
                </td>
                <td className="text-right tabular-nums text-tinta-suave">{f.stock_minimo}</td>
                <td className="text-right">{f.modo_stock !== "bajo_pedido" && <MovimientoStock varianteId={f.variante_id} nombre={`${f.producto}${f.variante !== "Única" ? ` · ${f.variante}` : ""}`} stock={f.stock} stockMinimo={f.stock_minimo} />}</td>
              </tr>
            ))}
          </tbody>
        </Tabla>
        <Paginacion pagina={pagina} total={count ?? 0} porPagina={POR_PAGINA} href={url} />
      </div>

      <Tarjeta titulo="Últimos movimientos">
        <ul className="-my-2 divide-y divide-linea text-sm">
          {(movimientos ?? []).map((m) => {
            const v = m.variantes as unknown as { nombre: string; productos: { nombre: string } } | null;
            return (
              <li key={m.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2">
                <Insignia tono={TIPOS[m.tipo]?.tono}>{TIPOS[m.tipo]?.nombre}</Insignia>
                <span className="min-w-40 flex-1">{v?.productos?.nombre}{v && v.nombre !== "Única" ? ` · ${v.nombre}` : ""}</span>
                <span className={`w-14 text-right font-medium tabular-nums ${m.cantidad > 0 ? "text-exito" : "text-peligro"}`}>{m.cantidad > 0 ? `+${m.cantidad}` : m.cantidad}</span>
                <span className="w-20 text-right tabular-nums text-tinta-suave">→ {m.stock_resultante}</span>
                <span className="min-w-32 flex-1 truncate text-tinta-suave">{m.pedido_id ? <Link href={`/admin/pedidos/${m.pedido_id}`} className="hover:underline">{m.motivo}</Link> : m.motivo}</span>
                <span className="text-xs text-tinta-suave">{fechaHora(m.creado)}</span>
              </li>
            );
          })}
        </ul>
      </Tarjeta>
    </div>
  );
}
