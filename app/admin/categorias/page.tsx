import type { Metadata } from "next";
import { Suspense } from "react";
import { CrudSimple } from "@/components/admin/CrudSimple";
import { EncabezadoPagina } from "@/components/admin/Ui";
import { requierePermiso } from "@/lib/auth/sesion";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Categorías" };

export default function PaginaCategorias() {
  return (
    <>
      <EncabezadoPagina titulo="Categorías" bajada="Organizá el catálogo en categorías y subcategorías. El orden es el de la tienda; una categoría inactiva se oculta con sus subcategorías." />
      <Suspense fallback={<div className="esqueleto h-96" />}>
        <Lista />
      </Suspense>
    </>
  );
}

type Cat = { id: string; padre_id: string | null; nombre: string; slug: string; orden: number; activa: boolean; imagen_url: string | null };

async function Lista() {
  await requierePermiso("categorias.gestionar");
  const supabase = await clienteServidor();
  const [{ data }, { data: usos }] = await Promise.all([
    supabase.from("categorias").select("*").order("orden").order("nombre"),
    supabase.from("producto_categorias").select("categoria_id"),
  ]);
  const cats = (data ?? []) as Cat[];
  const conteo = new Map<string, number>();
  for (const u of usos ?? []) conteo.set(u.categoria_id, (conteo.get(u.categoria_id) ?? 0) + 1);
  const filas = cats.filter((c) => !c.padre_id).flatMap((r) => [
    { ...r, nombre_arbol: r.nombre, productos: conteo.get(r.id) ?? 0 },
    ...cats.filter((c) => c.padre_id === r.id).map((h) => ({ ...h, nombre_arbol: `— ${h.nombre}`, productos: conteo.get(h.id) ?? 0 })),
  ]);
  const raices = cats.filter((c) => !c.padre_id);
  return (
    <CrudSimple
      tabla="categorias"
      filas={filas}
      ordenable
      grupoOrden="padre_id"
      nuevoTexto="Nueva categoría"
      columnas={[
        { campo: "imagen_url", etiqueta: "Imagen", tipo: "imagen" },
        { campo: "nombre_arbol", etiqueta: "Nombre" },
        { campo: "slug", etiqueta: "Dirección" },
        { campo: "productos", etiqueta: "Productos", alinear: "derecha" },
        { campo: "activa", etiqueta: "Activa", tipo: "casilla" },
      ]}
      campos={[
        { nombre: "nombre", etiqueta: "Nombre", tipo: "texto", requerido: true, ancho: "mitad" },
        { nombre: "padre_id", etiqueta: "Dentro de", tipo: "select", opciones: [["", "— Ninguna (categoría principal)"], ...raices.map((r): [string, string] => [r.id, r.nombre])], ancho: "mitad" },
        { nombre: "descripcion", etiqueta: "Descripción", tipo: "area", ayuda: "Se muestra arriba del listado de la categoría." },
        { nombre: "imagen_url", etiqueta: "Imagen", tipo: "imagen", carpeta: "categorias", ayuda: "Opcional. Si no hay, se usa la foto de un producto." },
        { nombre: "icono", etiqueta: "Ícono (opcional)", tipo: "texto", ancho: "mitad", ayuda: "flame, shapes, gift, calendar…" },
        { nombre: "slug", etiqueta: "Dirección web (slug)", tipo: "texto", ancho: "mitad", ayuda: "Se genera sola si la dejás vacía." },
        { nombre: "seo_titulo", etiqueta: "Título para Google", tipo: "texto", ayuda: "Máx. 70 caracteres." },
        { nombre: "seo_descripcion", etiqueta: "Descripción para Google", tipo: "area", ayuda: "Máx. 170 caracteres." },
        { nombre: "activa", etiqueta: "Activa (visible en la tienda)", tipo: "casilla" },
      ]}
    />
  );
}
