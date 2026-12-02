import Link from "next/link";
import { Suspense } from "react";
import { Icono } from "@/components/ui/Icono";
import { obtenerSesion } from "@/lib/auth/sesion";
import { armarArbol, conProductos } from "@/lib/categorias";
import { obtenerCarrito } from "@/lib/repos/carrito";
import { obtenerCategorias, obtenerConfiguracion } from "@/lib/repos/publico";
import { Buscador } from "./Buscador";
import { Logo } from "./Logo";
import { MenuMovil } from "./MenuMovil";
import { SelectorTema } from "./SelectorTema";

export const PAGINAS_MENU = [
  { href: "/productos?personalizable=1", nombre: "Personalizados" },
  { href: "/nosotros", nombre: "Nosotros" },
  { href: "/preguntas-frecuentes", nombre: "Preguntas frecuentes" },
  { href: "/contacto", nombre: "Contacto" },
];

export async function Encabezado() {
  const [config, categorias] = await Promise.all([obtenerConfiguracion(), obtenerCategorias()]);
  const arbol = conProductos(armarArbol(categorias));

  return (
    <header className="sticky top-0 z-40 border-b border-linea/80 bg-fondo/90 backdrop-blur-md supports-[backdrop-filter]:bg-fondo/75">
      <div className="contenedor flex h-16 items-center gap-1 sm:gap-2 lg:h-20">
        <div className="flex flex-1 items-center gap-1 lg:hidden">
          <MenuMovil categorias={arbol} paginas={PAGINAS_MENU} />
        </div>

        <Logo nombre={config.nombre_comercial} logoUrl={config.logo_url} className="shrink-0" />

        <nav aria-label="Principal" className="ml-10 hidden flex-1 items-center gap-1 lg:flex">
          {arbol.slice(0, 5).map((c) => (
            <div key={c.id} className="group relative">
              <Link
                href={`/categoria/${c.slug}`}
                className="subrayado flex items-center gap-1 rounded-full px-3 py-2 text-[0.95rem]"
              >
                {c.nombre}
                {c.hijas.length > 0 && <Icono nombre="abajo" tamano={14} className="opacity-60" />}
              </Link>
              {c.hijas.length > 0 && (
                <div className="invisible absolute top-full left-0 z-50 pt-2 opacity-0 transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                  <ul className="tarjeta min-w-56 p-2 shadow-fuerte">
                    {c.hijas.map((h) => (
                      <li key={h.id}>
                        <Link href={`/categoria/${h.slug}`} className="flex items-center justify-between gap-4 rounded-lg px-3 py-2 hover:bg-superficie-2">
                          {h.nombre}
                          <span className="text-xs text-tinta-suave">{h.cantidad}</span>
                        </Link>
                      </li>
                    ))}
                    <li className="mt-1 border-t border-linea pt-1">
                      <Link href={`/categoria/${c.slug}`} className="block rounded-lg px-3 py-2 text-sm text-salvia hover:bg-superficie-2">
                        Ver todo {c.nombre.toLowerCase()}
                      </Link>
                    </li>
                  </ul>
                </div>
              )}
            </div>
          ))}
          <Link href="/productos?personalizable=1" className="subrayado rounded-full px-3 py-2 text-[0.95rem]">
            Personalizados
          </Link>
          <Link href="/nosotros" className="subrayado rounded-full px-3 py-2 text-[0.95rem]">
            Nosotros
          </Link>
        </nav>

        <div className="flex flex-1 items-center justify-end gap-0.5 lg:flex-none">
          <Buscador />
          <span className="hidden lg:contents">
            <SelectorTema />
          </span>
          <Suspense fallback={<AccesosEsqueleto />}>
            <Accesos />
          </Suspense>
        </div>
      </div>
    </header>
  );
}

/** Cuenta y carrito: dependen de la sesión, por eso se transmiten aparte (no bloquean el resto de la página). */
async function Accesos() {
  const [sesion, carrito] = await Promise.all([obtenerSesion(), obtenerCarrito()]);
  const esEquipo = sesion?.permisos.includes("panel.ver");
  return (
    <>
      {esEquipo && (
        <Link href="/admin" className="btn btn-secundario btn-chico mr-1 hidden sm:inline-flex">
          Panel
        </Link>
      )}
      <Link
        href={sesion ? "/cuenta" : "/ingresar"}
        className="btn btn-fantasma btn-icono"
        aria-label={sesion ? "Mi cuenta" : "Ingresar"}
        title={sesion ? "Mi cuenta" : "Ingresar"}
      >
        <Icono nombre="usuario" />
      </Link>
      <Link href="/carrito" className="btn btn-fantasma btn-icono relative" aria-label={`Carrito, ${carrito.cantidad} productos`}>
        <Icono nombre="bolsa" />
        {carrito.cantidad > 0 && (
          <span className="absolute top-0.5 right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-arcilla px-1 text-[0.7rem] font-semibold text-sobre-arcilla">
            {carrito.cantidad > 99 ? "99+" : carrito.cantidad}
          </span>
        )}
      </Link>
    </>
  );
}

function AccesosEsqueleto() {
  return (
    <>
      <Link href="/ingresar" className="btn btn-fantasma btn-icono" aria-label="Mi cuenta">
        <Icono nombre="usuario" />
      </Link>
      <Link href="/carrito" className="btn btn-fantasma btn-icono" aria-label="Carrito">
        <Icono nombre="bolsa" />
      </Link>
    </>
  );
}
