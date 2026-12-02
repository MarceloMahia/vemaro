import Link from "next/link";
import { EncabezadoPagina } from "@/components/admin/Ui";

export default function LayoutConfiguracion({ children }: { children: React.ReactNode }) {
  return (
    <>
      <EncabezadoPagina titulo="Configuración" bajada="Datos del negocio, marca, medios de pago y formas de entrega. Todo se aplica a la tienda sin tocar código." />
      <nav aria-label="Secciones de configuración" className="mb-6 flex gap-1 overflow-x-auto border-b border-linea text-sm">
        <Link href="/admin/configuracion" className="border-b-2 border-transparent px-3 py-2.5 whitespace-nowrap hover:text-tinta aria-[current=page]:border-salvia">Negocio y marca</Link>
        <Link href="/admin/configuracion/pagos" className="border-b-2 border-transparent px-3 py-2.5 whitespace-nowrap hover:text-tinta">Medios de pago</Link>
        <Link href="/admin/configuracion/entregas" className="border-b-2 border-transparent px-3 py-2.5 whitespace-nowrap hover:text-tinta">Formas de entrega</Link>
      </nav>
      {children}
    </>
  );
}
