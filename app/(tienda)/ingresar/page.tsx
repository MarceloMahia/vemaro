import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FormIngreso } from "@/components/tienda/auth/Formularios";
import { MarcoAcceso } from "@/components/tienda/auth/MarcoAcceso";
import { Aviso } from "@/components/ui/Aviso";

export const metadata: Metadata = { title: "Ingresar", robots: { index: false } };

export default function PaginaIngresar(props: PageProps<"/ingresar">) {
  return (
    <MarcoAcceso
      titulo="Ingresar"
      bajada="Seguí tus pedidos, guardá tus direcciones y comprá más rápido."
      pie={<>¿No tenés cuenta? <Link href="/registro" className="font-medium text-salvia underline underline-offset-4">Creala en un minuto</Link>. También podés comprar sin cuenta.</>}
    >
      <Suspense fallback={<div className="esqueleto h-64" aria-label="Cargando" />}>
        <ConParametros searchParams={props.searchParams} />
      </Suspense>
    </MarcoAcceso>
  );
}

async function ConParametros({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const siguiente = typeof sp.siguiente === "string" ? sp.siguiente : undefined;
  return (
    <>
      {sp.aviso === "enlace_vencido" && <Aviso tipo="aviso" className="mb-4">El enlace venció o ya se usó. Ingresá o pedí uno nuevo.</Aviso>}
      {siguiente?.startsWith("/admin") && <Aviso className="mb-4">Ingresá con tu cuenta del equipo para entrar al panel.</Aviso>}
      <FormIngreso siguiente={siguiente} />
    </>
  );
}
