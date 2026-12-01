import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FormProducto } from "@/components/admin/producto/FormProducto";
import { EncabezadoPagina } from "@/components/admin/Ui";
import { Aviso } from "@/components/ui/Aviso";
import { requierePermiso } from "@/lib/auth/sesion";
import { urlAbsoluta } from "@/lib/entorno";
import { opcionesCatalogo, productoParaEditar } from "@/lib/repos/admin-catalogo";
import { uuid } from "@/lib/validaciones/comunes";

export const metadata: Metadata = { title: "Editar producto" };

export default function EditarProducto(props: PageProps<"/admin/productos/[id]">) {
  return (
    <Suspense fallback={<div className="esqueleto h-[40rem]" />}>
      <Formulario params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Formulario({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requierePermiso("productos.gestionar");
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  if (!uuid.safeParse(id).success) notFound();
  const [producto, { categorias, atributos }] = await Promise.all([productoParaEditar(id), opcionesCatalogo()]);
  if (!producto) notFound();
  return (
    <>
      <EncabezadoPagina
        titulo={producto.nombre}
        volver={{ href: "/admin/productos", texto: "Productos" }}
        acciones={<Link href={`/admin/inventario?q=${encodeURIComponent(producto.nombre)}`} className="btn btn-secundario btn-chico">Movimientos de stock</Link>}
      />
      {sp.guardado === "1" && <Aviso tipo="exito" className="mb-4">Producto creado. {producto.estado === "publicado" ? "Ya está en la tienda." : "Está como borrador: publicalo cuando quieras."}</Aviso>}
      {sp.duplicado === "1" && <Aviso className="mb-4">Esta es una copia en borrador (sin stock ni SKU). Cambiá lo necesario y publicala.</Aviso>}
      <FormProducto key={producto.id} inicial={producto} categorias={categorias} atributos={atributos} urlPublica={urlAbsoluta(`/producto/${producto.slug}`)} />
    </>
  );
}
