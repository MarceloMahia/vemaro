import { Brillo } from "@/components/tienda/Adornos";
import { BotonWhatsapp } from "@/components/tienda/BotonWhatsapp";
import { MiniCarrito } from "@/components/tienda/carrito/MiniCarrito";
import { Encabezado } from "@/components/tienda/Encabezado";
import { Pie } from "@/components/tienda/Pie";
import { obtenerBloques } from "@/lib/repos/publico";

export default function LayoutTienda({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a
        href="#contenido"
        className="sr-only z-50 rounded-full bg-salvia px-4 py-2 text-sobre-salvia focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Saltar al contenido
      </a>
      <AvisoSuperior />
      <Encabezado />
      <main id="contenido">{children}</main>
      <Pie />
      <BotonWhatsapp />
      <MiniCarrito />
    </>
  );
}

async function AvisoSuperior() {
  const bloques = await obtenerBloques();
  const aviso = bloques.aviso_superior;
  if (!aviso?.titulo) return null;
  return (
    <aside aria-label="Aviso de la tienda" className="bg-banda text-sobre-banda">
      <p className="contenedor flex items-center justify-center gap-2 py-2 text-center text-[0.75rem] tracking-[0.04em] sm:text-[0.8rem] sm:tracking-[0.12em]">
        <Brillo className="hidden h-3 w-3 shrink-0 opacity-80 sm:block" />
        {aviso.titulo}
        <Brillo className="hidden h-3 w-3 shrink-0 opacity-80 sm:block" />
      </p>
    </aside>
  );
}
