import type { Metadata } from "next";
import { ProgresoCompra } from "@/components/tienda/ProgresoCompra";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { FormCheckout } from "@/components/tienda/carrito/FormCheckout";
import { obtenerSesion } from "@/lib/auth/sesion";
import { obtenerCarrito } from "@/lib/repos/carrito";
import { obtenerMetodos } from "@/lib/repos/publico";
import { clienteServidor } from "@/lib/supabase/servidor";
import type { Direccion } from "@/lib/tipos";

export const metadata: Metadata = { title: "Finalizar compra", robots: { index: false } };

export default function PaginaCheckout() {
  return (
    <div className="contenedor py-10 sm:py-14">
      <Link href="/carrito" className="text-sm text-tinta-suave hover:text-tinta">← Volver al carrito</Link>
      <h1 className="titulo-display mt-3 mb-6 text-5xl">Finalizar compra</h1>
      <ProgresoCompra paso={2} />
      <Suspense fallback={<div className="esqueleto h-96" aria-label="Cargando" />}>
        <Checkout />
      </Suspense>
    </div>
  );
}

async function Checkout() {
  const [carrito, metodos, sesion] = await Promise.all([obtenerCarrito(), obtenerMetodos(), obtenerSesion()]);
  if (carrito.items.length === 0 || carrito.items.some((i) => i.problema)) redirect("/carrito");

  let previo: { nombre?: string | null; apellido?: string | null; email?: string | null; telefono?: string | null; documento?: string | null; direcciones?: Direccion[] } = {};
  if (sesion) {
    const supabase = await clienteServidor();
    const { data } = await supabase.rpc("mi_cuenta");
    previo = (data as typeof previo) ?? { email: sesion.email };
  }

  return (
    <>
      {!sesion && (
        <p className="mb-8 rounded-xl bg-superficie-2 px-4 py-3 text-sm">
          ¿Ya tenés cuenta? <Link href="/ingresar?siguiente=/checkout" className="font-medium text-salvia underline underline-offset-4">Ingresá</Link> para usar tus datos y direcciones guardadas. También podés comprar sin cuenta.
        </p>
      )}
      <FormCheckout carrito={carrito} pagos={metodos.pago} entregas={metodos.entrega} previo={previo} />
    </>
  );
}
