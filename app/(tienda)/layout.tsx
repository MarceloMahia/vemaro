import { BotonWhatsapp } from "@/components/tienda/BotonWhatsapp";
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
    </>
  );
}

async function AvisoSuperior() {
  const bloques = await obtenerBloques();
  const aviso = bloques.aviso_superior;
  if (!aviso?.titulo) return null;
  return (
    <div className="bg-salvia text-sobre-salvia">
      <p className="contenedor py-2 text-center text-[0.8rem] tracking-[0.12em]">{aviso.titulo}</p>
    </div>
  );
}
