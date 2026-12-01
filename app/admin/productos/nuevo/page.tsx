import type { Metadata } from "next";
import { Suspense } from "react";
import { FormProducto } from "@/components/admin/producto/FormProducto";
import { EncabezadoPagina } from "@/components/admin/Ui";
import { requierePermiso } from "@/lib/auth/sesion";
import { opcionesCatalogo } from "@/lib/repos/admin-catalogo";

export const metadata: Metadata = { title: "Nuevo producto" };

export default function NuevoProducto() {
  return (
    <>
      <EncabezadoPagina titulo="Nuevo producto" volver={{ href: "/admin/productos", texto: "Productos" }} bajada="Completá los datos, subí las fotos y publicalo. Lo que no sepas todavía lo podés dejar para después." />
      <Suspense fallback={<div className="esqueleto h-[40rem]" />}>
        <Formulario />
      </Suspense>
    </>
  );
}

async function Formulario() {
  await requierePermiso("productos.gestionar");
  const { categorias, atributos } = await opcionesCatalogo();
  return <FormProducto categorias={categorias} atributos={atributos} />;
}
