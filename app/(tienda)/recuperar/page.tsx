import type { Metadata } from "next";
import Link from "next/link";
import { FormRecuperar } from "@/components/tienda/auth/Formularios";
import { MarcoAcceso } from "@/components/tienda/auth/MarcoAcceso";

export const metadata: Metadata = { title: "Recuperar contraseña", robots: { index: false } };

export default function PaginaRecuperar() {
  return (
    <MarcoAcceso
      titulo="¿Olvidaste tu contraseña?"
      bajada="Te enviamos un enlace por email para que elijas una nueva."
      pie={<Link href="/ingresar" className="text-salvia underline underline-offset-4">Volver a ingresar</Link>}
    >
      <FormRecuperar />
    </MarcoAcceso>
  );
}
