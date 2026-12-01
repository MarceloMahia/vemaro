import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AccionesProducto } from "@/components/admin/AccionesProducto";
import { BarraFiltros, CampoBusqueda, EncabezadoPagina, Paginacion, paginaDesde, primerValor, SelectFiltro, Tabla } from "@/components/admin/Ui";
import { Foto } from "@/components/ui/Foto";
import { Insignia } from "@/components/ui/Insignia";
import { requierePermiso } from "@/lib/auth/sesion";
import { MODOS_STOCK, moneda } from "@/lib/formato";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Productos" };
const POR_PAGINA = 20;

const ESTADOS: Record<string, { nombre: string; tono: "verde" | "gris" | "ambar" }> = {
  publicado: { nombre: "Publicado", tono: "verde" },
  borrador: { nombre: "Borrador", tono: "ambar" },
  archivado: { nombre: "Archivado", tono: "gris" },
};

export default function PaginaProductos(props: PageProps<"/admin/productos">) {
  return (
    <>
      <EncabezadoPagina
        titulo="Productos"
        bajada="Todo lo que publiques acá aparece en la tienda al instante."
        acciones={<Link href="/admin/productos/nuevo" className="btn btn-primario btn-chico">+ Nuevo producto</Link>}
      />
      <Suspense fallback={<div className="esqueleto h-96" />}>
        <Listado searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}

type Fila = {
  id: string; nombre: string; slug: string; estado: string; destacado: boolean; modo_stock: string; precio: number;
  precio_promocional: number | null; stock_total: number; variantes: number; variantes_stock_bajo: number; imagen_url: string | null;
  categoria: string | null; ventas: number;
};

async function Listado({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requierePermiso("productos.gestionar");
  const sp = await searchParams;
  const q = primerValor(sp.q)?.trim().slice(0, 80);
  const estado = primerValor(sp.estado);
  const categoria = primerValor(sp.categoria);
  const stock = primerValor(sp.stock);
  const pagina = paginaDesde(sp.pagina);
  const supabase = await clienteServidor();

  let consulta = supabase
    .from("v_productos_admin")
    .select("id, nombre, slug, estado, destacado, modo_stock, precio, precio_promocional, stock_total, variantes, variantes_stock_bajo, imagen_url, categoria, ventas", { count: "exact" })
    .order("actualizado", { ascending: false })
    .range((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA - 1);
  if (q) consulta = consulta.ilike("busqueda", `%${q.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")}%`);
  if (estado && ESTADOS[estado]) consulta = consulta.eq("estado", estado);
  if (categoria && /^[0-9a-f-]{36}$/.test(categoria)) consulta = consulta.contains("categoria_ids", [categoria]);
  if (stock === "bajo") consulta = consulta.gt("variantes_stock_bajo", 0);
  if (stock === "sin") consulta = consulta.eq("stock_total", 0).neq("modo_stock", "bajo_pedido");

  const [{ data, count, error }, { data: categorias }] = await Promise.all([
    consulta,
    supabase.from("categorias").select("id, nombre, padre_id").order("orden"),
  ]);
  const filas = (data ?? []) as Fila[];
  const raices = (categorias ?? []).filter((c) => !c.padre_id);
  const opcionesCategoria: [string, string][] = [["", "Todas las categorías"]];
  for (const r of raices) {
    opcionesCategoria.push([r.id, r.nombre]);
    for (const h of (categorias ?? []).filter((c) => c.padre_id === r.id)) opcionesCategoria.push([h.id, `— ${h.nombre}`]);
  }
  const url = (p: number) => {
    const u = new URLSearchParams(Object.entries({ q, estado, categoria, stock }).filter(([, v]) => v) as [string, string][]);
    if (p > 1) u.set("pagina", String(p));
    return `/admin/productos?${u}`;
  };

  return (
    <>
      <BarraFiltros accion="/admin/productos">
        <CampoBusqueda valor={q} placeholder="Buscar por nombre o etiqueta…" />
        <SelectFiltro nombre="estado" valor={estado} etiqueta="Estado" opciones={[["", "Todos los estados"], ["publicado", "Publicados"], ["borrador", "Borradores"], ["archivado", "Archivados"]]} />
        <SelectFiltro nombre="categoria" valor={categoria} etiqueta="Categoría" opciones={opcionesCategoria} />
        <SelectFiltro nombre="stock" valor={stock} etiqueta="Stock" opciones={[["", "Cualquier stock"], ["bajo", "Stock bajo"], ["sin", "Sin stock"]]} />
      </BarraFiltros>
      {error && <p className="mb-3 text-sm text-peligro">No pudimos cargar los productos.</p>}
      <Tabla vacia={filas.length === 0} mensajeVacia={<>No hay productos con esos filtros. <Link href="/admin/productos/nuevo" className="text-salvia underline">Crear uno</Link></>}>
        <thead>
          <tr><th>Producto</th><th>Estado</th><th className="text-right">Precio</th><th className="text-right">Stock</th><th className="text-right">Ventas</th><th className="text-right">Acciones</th></tr>
        </thead>
        <tbody>
          {filas.map((f) => (
            <tr key={f.id}>
              <td>
                <div className="flex items-center gap-3">
                  <span className="relative h-12 w-10 shrink-0 overflow-hidden rounded-md bg-superficie-2"><Foto src={f.imagen_url} alt="" sizes="40px" /></span>
                  <span className="min-w-0">
                    <Link href={`/admin/productos/${f.id}`} className="block truncate font-medium hover:text-salvia">{f.nombre}</Link>
                    <span className="block truncate text-xs text-tinta-suave">{f.categoria ?? "Sin categoría"} · {f.variantes} {f.variantes === 1 ? "variante" : "variantes"}</span>
                  </span>
                </div>
              </td>
              <td><Insignia tono={ESTADOS[f.estado]?.tono}>{ESTADOS[f.estado]?.nombre ?? f.estado}</Insignia></td>
              <td className="text-right tabular-nums">
                {f.precio_promocional !== null ? (<><span>{moneda(f.precio_promocional)}</span> <s className="text-xs text-tinta-suave">{moneda(f.precio)}</s></>) : moneda(f.precio)}
              </td>
              <td className="text-right">
                {f.modo_stock === "bajo_pedido" ? (
                  <span className="text-xs text-info">{MODOS_STOCK.bajo_pedido.nombre}</span>
                ) : (
                  <span className={`tabular-nums ${f.stock_total === 0 ? "text-peligro" : f.variantes_stock_bajo > 0 ? "text-aviso" : ""}`}>
                    {f.stock_total}{f.variantes_stock_bajo > 0 && f.stock_total > 0 && <span className="ml-1 text-xs">(bajo)</span>}
                  </span>
                )}
              </td>
              <td className="text-right tabular-nums">{f.ventas}</td>
              <td><AccionesProducto id={f.id} nombre={f.nombre} estado={f.estado} destacado={f.destacado} /></td>
            </tr>
          ))}
        </tbody>
      </Tabla>
      <Paginacion pagina={pagina} total={count ?? 0} porPagina={POR_PAGINA} href={url} />
    </>
  );
}
