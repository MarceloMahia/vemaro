import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BarraFiltros, CampoBusqueda, EncabezadoPagina, Paginacion, paginaDesde, primerValor, SelectFiltro, Tabla } from "@/components/admin/Ui";
import { Insignia } from "@/components/ui/Insignia";
import { requierePermiso } from "@/lib/auth/sesion";
import { fecha, moneda, nombreCompleto } from "@/lib/formato";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Clientes" };
const POR_PAGINA = 30;

export default function PaginaClientes(props: PageProps<"/admin/clientes">) {
  return (
    <>
      <EncabezadoPagina titulo="Clientes" bajada="Todas las personas que compraron (con o sin cuenta) y las cuentas registradas." />
      <Suspense fallback={<div className="esqueleto h-96" />}>
        <Listado searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}

type Fila = { id: string; nombre: string; apellido: string | null; email: string; telefono: string | null; registrado: boolean; pedidos: number; total_comprado: number; ultimo_pedido: string | null; creado: string };
const ORDENES: Record<string, [string, boolean]> = { recientes: ["creado", false], total: ["total_comprado", false], ultimo: ["ultimo_pedido", false], nombre: ["nombre", true] };

async function Listado({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requierePermiso("clientes.ver");
  const sp = await searchParams;
  const q = primerValor(sp.q)?.trim().slice(0, 80);
  const tipo = primerValor(sp.tipo);
  const orden = ORDENES[primerValor(sp.orden) ?? ""] ? primerValor(sp.orden)! : "recientes";
  const pagina = paginaDesde(sp.pagina);
  const supabase = await clienteServidor();
  let consulta = supabase.from("v_clientes").select("id, nombre, apellido, email, telefono, registrado, pedidos, total_comprado, ultimo_pedido, creado", { count: "exact" })
    .order(ORDENES[orden][0], { ascending: ORDENES[orden][1], nullsFirst: false })
    .range((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA - 1);
  if (q) consulta = consulta.ilike("busqueda", `%${q.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")}%`);
  if (tipo === "registrados") consulta = consulta.eq("registrado", true);
  if (tipo === "invitados") consulta = consulta.eq("registrado", false);
  const { data, count } = await consulta;
  const filas = (data ?? []) as Fila[];
  const url = (p: number) => `/admin/clientes?${new URLSearchParams({ ...(q ? { q } : {}), ...(tipo ? { tipo } : {}), orden, ...(p > 1 ? { pagina: String(p) } : {}) })}`;
  return (
    <>
      <BarraFiltros accion="/admin/clientes">
        <CampoBusqueda valor={q} placeholder="Nombre, email o teléfono" />
        <SelectFiltro nombre="tipo" valor={tipo} etiqueta="Tipo" opciones={[["", "Todos"], ["registrados", "Con cuenta"], ["invitados", "Compraron sin cuenta"]]} />
        <SelectFiltro nombre="orden" valor={orden} etiqueta="Orden" opciones={[["recientes", "Más recientes"], ["total", "Mayor total comprado"], ["ultimo", "Último pedido"], ["nombre", "Nombre"]]} />
      </BarraFiltros>
      <Tabla vacia={filas.length === 0} mensajeVacia="No hay clientes con esos filtros.">
        <thead><tr><th>Cliente</th><th>Contacto</th><th className="text-right">Pedidos</th><th className="text-right">Total comprado</th><th>Último pedido</th></tr></thead>
        <tbody>
          {filas.map((f) => (
            <tr key={f.id}>
              <td><Link href={`/admin/clientes/${f.id}`} className="font-medium hover:text-salvia">{nombreCompleto(f.nombre, f.apellido)}</Link>{f.registrado && <Insignia tono="salvia" className="ml-2">Cuenta</Insignia>}</td>
              <td><span className="block">{f.email}</span><span className="block text-xs text-tinta-suave">{f.telefono ?? "—"}</span></td>
              <td className="text-right tabular-nums">{f.pedidos}</td>
              <td className="text-right tabular-nums">{moneda(f.total_comprado)}</td>
              <td className="text-tinta-suave">{f.ultimo_pedido ? fecha(f.ultimo_pedido) : "—"}</td>
            </tr>
          ))}
        </tbody>
      </Tabla>
      <Paginacion pagina={pagina} total={count ?? 0} porPagina={POR_PAGINA} href={url} />
    </>
  );
}
