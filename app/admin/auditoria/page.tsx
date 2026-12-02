import type { Metadata } from "next";
import { Suspense } from "react";
import { BarraFiltros, EncabezadoPagina, Paginacion, paginaDesde, primerValor, SelectFiltro } from "@/components/admin/Ui";
import { Insignia } from "@/components/ui/Insignia";
import { requierePermiso } from "@/lib/auth/sesion";
import { fechaHora } from "@/lib/formato";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Auditoría" };
const POR_PAGINA = 40;
const TABLAS: Record<string, string> = {
  productos: "Productos", variantes: "Variantes", producto_imagenes: "Imágenes", categorias: "Categorías", atributos: "Atributos", atributo_valores: "Valores de atributos",
  promociones: "Promociones", cupones: "Cupones", clientes: "Clientes", configuracion: "Configuración", metodos_pago: "Medios de pago", metodos_entrega: "Formas de entrega",
  bloques_contenido: "Contenido", paginas: "Páginas", banners: "Banners", galeria: "Galería", testimonios: "Testimonios", preguntas_frecuentes: "Preguntas",
  perfiles: "Cuentas", roles: "Roles", rol_permisos: "Permisos",
};
const ACCION: Record<string, { nombre: string; tono: "verde" | "ambar" | "rojo" }> = { INSERT: { nombre: "Alta", tono: "verde" }, UPDATE: { nombre: "Cambio", tono: "ambar" }, DELETE: { nombre: "Baja", tono: "rojo" } };

export default function PaginaAuditoria(props: PageProps<"/admin/auditoria">) {
  return (
    <>
      <EncabezadoPagina titulo="Auditoría" bajada="Quién cambió qué y cuándo. Se registra en la base para cualquier cambio administrativo, también los hechos por fuera del panel." />
      <Suspense fallback={<div className="esqueleto h-96" />}><Lista searchParams={props.searchParams} /></Suspense>
    </>
  );
}

function resumen(v: unknown): string {
  if (v === null || v === undefined) return "—";
  const s = typeof v === "string" ? v : JSON.stringify(v);
  return s.length > 80 ? `${s.slice(0, 80)}…` : s;
}

async function Lista({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requierePermiso("auditoria.ver");
  const sp = await searchParams;
  const tabla = primerValor(sp.tabla);
  const pagina = paginaDesde(sp.pagina);
  const supabase = await clienteServidor();
  let consulta = supabase.from("auditoria").select("*", { count: "exact" }).order("creado", { ascending: false }).range((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA - 1);
  if (tabla && TABLAS[tabla]) consulta = consulta.eq("tabla", tabla);
  const { data, count } = await consulta;
  return (
    <>
      <BarraFiltros accion="/admin/auditoria">
        <SelectFiltro nombre="tabla" valor={tabla} etiqueta="Sección" opciones={[["", "Todas las secciones"], ...Object.entries(TABLAS)]} />
      </BarraFiltros>
      <ul className="space-y-2">
        {(data ?? []).map((a) => {
          const campos = Object.keys((a.despues ?? a.antes ?? {}) as object).filter((k) => !["creado", "actualizado", "busqueda"].includes(k));
          return (
            <li key={a.id} className="rounded-xl border border-linea bg-superficie p-4 text-sm shadow-suave">
              <div className="flex flex-wrap items-center gap-2">
                <Insignia tono={ACCION[a.accion].tono}>{ACCION[a.accion].nombre}</Insignia>
                <span className="font-medium">{TABLAS[a.tabla] ?? a.tabla}</span>
                <span className="text-tinta-suave">{(a.despues as Record<string, unknown> | null)?.nombre as string ?? (a.antes as Record<string, unknown> | null)?.nombre as string ?? a.registro_id}</span>
                <span className="ml-auto text-xs text-tinta-suave">{fechaHora(a.creado)} · {a.usuario_email ?? (a.usuario_id ? "usuario" : "sistema / tienda")}</span>
              </div>
              {a.accion === "UPDATE" && (
                <dl className="mt-2 grid gap-1 text-xs">
                  {campos.slice(0, 8).map((k) => (
                    <div key={k} className="grid grid-cols-[9rem_1fr] gap-2">
                      <dt className="text-tinta-suave">{k}</dt>
                      <dd className="break-all"><s className="text-tinta-suave">{resumen((a.antes as Record<string, unknown>)?.[k])}</s> → {resumen((a.despues as Record<string, unknown>)?.[k])}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </li>
          );
        })}
      </ul>
      <Paginacion pagina={pagina} total={count ?? 0} porPagina={POR_PAGINA} href={(p) => `/admin/auditoria?${new URLSearchParams({ ...(tabla ? { tabla } : {}), ...(p > 1 ? { pagina: String(p) } : {}) })}`} />
    </>
  );
}
