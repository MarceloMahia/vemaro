import type { Metadata } from "next";
import Link from "next/link";
import { FormRegistro } from "@/components/tienda/auth/Formularios";
import { MarcoAcceso } from "@/components/tienda/auth/MarcoAcceso";

export const metadata: Metadata = { title: "Crear cuenta", robots: { index: false } };

export default function PaginaRegistro() {
  return (
    <MarcoAcceso
      titulo="Crear cuenta"
      bajada="Con tu cuenta ves el historial de pedidos y guardás tus direcciones. Si ya compraste con este email, tus pedidos aparecen solos."
      pie={<>¿Ya tenés cuenta? <Link href="/ingresar" className="font-medium text-salvia underline underline-offset-4">Ingresá</Link></>}
    >
      <FormRegistro />
    </MarcoAcceso>
  );
}
