import type { Metadata } from "next";
import { FormRestablecer } from "@/components/tienda/auth/Formularios";
import { MarcoAcceso } from "@/components/tienda/auth/MarcoAcceso";

export const metadata: Metadata = { title: "Nueva contraseña", robots: { index: false } };

export default function PaginaRestablecer() {
  return (
    <MarcoAcceso titulo="Elegí una nueva contraseña" bajada="Usá al menos 8 caracteres, con letras y números.">
      <FormRestablecer />
    </MarcoAcceso>
  );
}
