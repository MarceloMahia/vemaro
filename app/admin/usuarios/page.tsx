import type { Metadata } from "next";
import { Suspense } from "react";
import { BarraFiltros, CampoBusqueda, EncabezadoPagina, primerValor, SelectFiltro, Tabla, Tarjeta } from "@/components/admin/Ui";
import { FilaUsuario, NuevoRol, PermisosRol } from "@/components/admin/Usuarios";
import { requierePermiso } from "@/lib/auth/sesion";
import { fecha, nombreCompleto } from "@/lib/formato";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Usuarios y permisos" };

export default function PaginaUsuarios(props: PageProps<"/admin/usuarios">) {
  return (
    <>
      <EncabezadoPagina titulo="Usuarios y permisos" bajada="Para sumar a alguien al equipo: que cree su cuenta en la tienda y después asignale un rol acá. Los permisos se validan también en el servidor y en la base." />
      <Suspense fallback={<div className="esqueleto h-96" />}><Contenido searchParams={props.searchParams} /></Suspense>
    </>
  );
}

async function Contenido({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sesion = await requierePermiso("usuarios.gestionar");
  const sp = await searchParams;
  const q = primerValor(sp.q)?.trim().slice(0, 80);
  const rolFiltro = primerValor(sp.rol);
  const supabase = await clienteServidor();
  let consulta = supabase.from("perfiles").select("id, email, nombre, apellido, rol, activo, creado").order("rol").order("creado", { ascending: false }).limit(200);
  if (q) consulta = consulta.or(`email.ilike.%${q.replace(/[%,()]/g, "")}%,nombre.ilike.%${q.replace(/[%,()]/g, "")}%`);
  if (rolFiltro) consulta = consulta.eq("rol", rolFiltro);
  else consulta = consulta.neq("rol", "cliente");
  const [{ data: perfiles }, { data: roles }, { data: permisos }, { data: rolPermisos }] = await Promise.all([
    consulta,
    supabase.from("roles").select("*").order("es_sistema", { ascending: false }).order("nombre"),
    supabase.from("permisos").select("*").order("orden"),
    supabase.from("rol_permisos").select("*"),
  ]);
  return (
    <div className="space-y-8">
      <div>
        <BarraFiltros accion="/admin/usuarios">
          <CampoBusqueda valor={q} placeholder="Email o nombre" />
          <SelectFiltro nombre="rol" valor={rolFiltro} etiqueta="Rol" opciones={[["", "Equipo (sin clientes)"], ...(roles ?? []).map((r): [string, string] => [r.codigo, r.nombre])]} />
        </BarraFiltros>
        <Tabla vacia={!perfiles?.length} mensajeVacia="No hay cuentas con esos filtros. Para buscar clientes, elegí el rol «Cliente».">
          <thead><tr><th>Cuenta</th><th>Alta</th><th className="text-right">Rol y estado</th></tr></thead>
          <tbody>{(perfiles ?? []).map((p) => (
            <tr key={p.id}>
              <td><span className="block font-medium">{nombreCompleto(p.nombre, p.apellido) || "—"}</span><span className="text-xs text-tinta-suave">{p.email}</span></td>
              <td className="text-tinta-suave">{fecha(p.creado)}</td>
              <td><FilaUsuario id={p.id} rol={p.rol} activo={p.activo} roles={roles ?? []} esYo={p.id === sesion.id} /></td>
            </tr>
          ))}</tbody>
        </Tabla>
      </div>
      <div className="space-y-4">
        <h2 className="text-lg font-medium">Roles y permisos</h2>
        {(roles ?? []).map((r) => (
          <Tarjeta key={r.codigo} titulo={`${r.nombre}${r.es_sistema ? "" : " (personalizado)"}`}>
            {r.descripcion && <p className="-mt-1 mb-3 text-sm text-tinta-suave">{r.descripcion}</p>}
            <PermisosRol rol={r} permisos={permisos ?? []} marcados={(rolPermisos ?? []).filter((x) => x.rol === r.codigo).map((x) => x.permiso)} />
          </Tarjeta>
        ))}
        <Tarjeta titulo="Nuevo rol"><NuevoRol /></Tarjeta>
      </div>
    </div>
  );
}
