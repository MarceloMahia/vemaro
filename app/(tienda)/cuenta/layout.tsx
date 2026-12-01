import Link from "next/link";
import { Suspense } from "react";
import { salir } from "@/app/(tienda)/auth-acciones";
import { Icono } from "@/components/ui/Icono";
import { obtenerSesion } from "@/lib/auth/sesion";

const SECCIONES = [
  { href: "/cuenta", nombre: "Mis datos", icono: "usuario" },
  { href: "/cuenta/pedidos", nombre: "Mis pedidos", icono: "pedidos" },
  { href: "/cuenta/direcciones", nombre: "Direcciones", icono: "ubicacion" },
];

export default function LayoutCuenta({ children }: { children: React.ReactNode }) {
  return (
    <div className="contenedor py-10 sm:py-14">
      <div className="grid gap-10 lg:grid-cols-[14rem_1fr] lg:gap-14">
        <aside>
          <Suspense fallback={<div className="esqueleto h-10 w-40" />}>
            <Saludo />
          </Suspense>
          <nav aria-label="Mi cuenta" className="mt-6">
            <ul className="flex gap-1 overflow-x-auto lg:flex-col">
              {SECCIONES.map((s) => (
                <li key={s.href}>
                  <Link href={s.href} className="flex items-center gap-2.5 rounded-full px-4 py-2.5 whitespace-nowrap hover:bg-tinta/5">
                    <Icono nombre={s.icono} tamano={18} /> {s.nombre}
                  </Link>
                </li>
              ))}
              <li>
                <form action={salir}>
                  <button type="submit" className="flex w-full items-center gap-2.5 rounded-full px-4 py-2.5 text-tinta-suave whitespace-nowrap hover:bg-tinta/5">
                    <Icono nombre="salir" tamano={18} /> Salir
                  </button>
                </form>
              </li>
            </ul>
          </nav>
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}

async function Saludo() {
  const sesion = await obtenerSesion();
  return (
    <div>
      <p className="etiqueta">Mi cuenta</p>
      <p className="mt-1 font-display text-3xl">Hola{sesion?.nombre ? `, ${sesion.nombre}` : ""}</p>
      {sesion?.permisos.includes("panel.ver") && (
        <Link href="/admin" className="btn btn-secundario btn-chico mt-3">Ir al panel</Link>
      )}
    </div>
  );
}
