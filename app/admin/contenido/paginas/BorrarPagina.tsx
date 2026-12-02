"use client";

import { borrarPagina } from "@/app/admin/contenido/acciones";
import { BotonAccion } from "@/components/admin/BotonAccion";

export function BorrarPagina({ slug }: { slug: string }) {
  return (
    <BotonAccion accion={() => borrarPagina(slug)} confirmar={`¿Borrar la página /${slug}? Los enlaces a ella dejarán de funcionar.`} textoConfirmar="Borrar" peligroso className="btn btn-fantasma btn-chico text-peligro">
      Borrar
    </BotonAccion>
  );
}
