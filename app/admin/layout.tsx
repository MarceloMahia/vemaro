import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { salir } from "@/app/(tienda)/auth-acciones";
import { MenuPanel } from "@/components/admin/MenuPanel";
import { SelectorTema } from "@/components/tienda/SelectorTema";
import { Icono } from "@/components/ui/Icono";
import { menuPara } from "@/lib/auth/permisos";
import { requierePermiso } from "@/lib/auth/sesion";
import { nombreCompleto } from "@/lib/formato";
import { obtenerConfiguracion } from "@/lib/repos/publico";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = {
  title: { default: "Panel", template: "%s · Panel" },
  robots: { index: false, follow: false },
};

/**
 * Panel administrativo. Segunda capa de seguridad (D-03): además del proxy, acá se exige el permiso
 * «panel.ver» en el servidor; cada página y cada acción vuelven a verificar el suyo, y la RLS decide al final.
 */
export default function LayoutPanel({ children }: { children: React.ReactNode }) {
  return (
    <div data-zona="panel" className="min-h-dvh bg-fondo text-tinta">
      <Suspense fallback={<EsqueletoPanel />}>
        <Marco>{children}</Marco>
      </Suspense>
    </div>
  );
}

async function Marco({ children }: { children: React.ReactNode }) {
  const sesion = await requierePermiso("panel.ver");
  const supabase = await clienteServidor();
  const [config, pedidos, mensajes] = await Promise.all([
    obtenerConfiguracion(),
    sesion.permisos.includes("pedidos.gestionar")
      ? supabase.from("pedidos").select("id", { count: "exact", head: true }).in("estado", ["pendiente", "esperando_pago", "pago_confirmado"])
      : Promise.resolve({ count: 0 }),
    sesion.permisos.includes("clientes.ver")
      ? supabase.from("mensajes_contacto").select("id", { count: "exact", head: true }).eq("leido", false)
      : Promise.resolve({ count: 0 }),
  ]);
  const grupos = menuPara(sesion.permisos);
  const nombre = nombreCompleto(sesion.nombre, sesion.apellido) || sesion.email;

  return (
    <>
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b border-linea bg-superficie px-4 sm:px-6">
          <MenuPanel grupos={grupos} nombreTienda={config.nombre_comercial} pendientes={{ "/admin/pedidos": pedidos.count ?? 0, "/admin/mensajes": mensajes.count ?? 0 }} />
          <div className="flex-1" />
          <SelectorTema />
          <details className="relative">
            <summary className="flex cursor-pointer list-none items-center gap-2 rounded-full py-1 pr-3 pl-1 hover:bg-superficie-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-salvia text-sm font-medium text-sobre-salvia" aria-hidden="true">
                {(sesion.nombre ?? sesion.email).charAt(0).toUpperCase()}
              </span>
              <span className="sr-only sm:not-sr-only sm:text-sm">{nombre}</span>
              <Icono nombre="abajo" tamano={14} />
            </summary>
            <div className="absolute right-0 mt-2 w-56 rounded-xl border border-linea bg-superficie p-2 shadow-fuerte">
              <p className="px-3 py-2 text-xs text-tinta-suave">{sesion.email}<br />Rol: {sesion.rol}</p>
              <Link href="/cuenta" className="block rounded-lg px-3 py-2 text-sm hover:bg-superficie-2">Mi cuenta</Link>
              <form action={salir}>
                <button type="submit" className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-superficie-2">
                  <Icono nombre="salir" tamano={16} /> Cerrar sesión
                </button>
              </form>
            </div>
          </details>
        </header>
        <main id="contenido" className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
      </div>
    </>
  );
}

function EsqueletoPanel() {
  return (
    <div className="lg:pl-64">
      <div className="fixed inset-y-0 left-0 hidden w-64 border-r border-linea bg-superficie lg:block" />
      <div className="h-16 border-b border-linea bg-superficie" />
      <div className="mx-auto max-w-7xl space-y-4 px-6 py-8">
        <div className="esqueleto h-9 w-64" />
        <div className="grid gap-4 sm:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <div key={i} className="esqueleto h-28" />)}</div>
        <div className="esqueleto h-80" />
      </div>
    </div>
  );
}
