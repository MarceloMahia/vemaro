import { PestanasContenido } from "@/components/admin/contenido/Pestanas";
import { EncabezadoPagina } from "@/components/admin/Ui";

export default function LayoutContenido({ children }: { children: React.ReactNode }) {
  return (
    <>
      <EncabezadoPagina titulo="Contenido del sitio" bajada="Cambiá textos, imágenes y secciones de la tienda sin programar. Los cambios se ven al instante." />
      <PestanasContenido />
      {children}
    </>
  );
}
