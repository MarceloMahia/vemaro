import type { Metadata } from "next";
import { Suspense } from "react";
import { CrudSimple } from "@/components/admin/CrudSimple";
import { EncabezadoPagina, Tarjeta } from "@/components/admin/Ui";
import { requierePermiso } from "@/lib/auth/sesion";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Atributos" };

export default function PaginaAtributos() {
  return (
    <>
      <EncabezadoPagina titulo="Atributos" bajada="Características configurables (aroma, color, tamaño, material…). Sirven para armar variantes y, si son filtrables, como filtros de la tienda." />
      <Suspense fallback={<div className="esqueleto h-96" />}>
        <Contenido />
      </Suspense>
    </>
  );
}

type Atributo = { id: string; nombre: string; slug: string; tipo: string; unidad: string | null; filtrable: boolean; orden: number; valores: { id: string; valor: string; slug: string; color_hex: string | null; orden: number; atributo_id: string }[] };

async function Contenido() {
  await requierePermiso("productos.gestionar");
  const supabase = await clienteServidor();
  const { data } = await supabase.from("atributos").select("*, valores:atributo_valores(*)").order("orden");
  const atributos = (data ?? []) as Atributo[];
  return (
    <div className="space-y-8">
      <CrudSimple
        tabla="atributos"
        filas={atributos.map((a) => ({ ...a, tipo_texto: { seleccion: "Lista de opciones", color: "Colores", texto: "Texto libre" }[a.tipo], cantidad: a.valores.length }))}
        ordenable
        nuevoTexto="Nuevo atributo"
        columnas={[{ campo: "nombre", etiqueta: "Nombre" }, { campo: "tipo_texto", etiqueta: "Tipo", tipo: "insignia" }, { campo: "unidad", etiqueta: "Unidad" }, { campo: "cantidad", etiqueta: "Valores", alinear: "derecha" }, { campo: "filtrable", etiqueta: "Filtro en tienda", tipo: "casilla" }]}
        campos={[
          { nombre: "nombre", etiqueta: "Nombre", tipo: "texto", requerido: true, ancho: "mitad" },
          { nombre: "tipo", etiqueta: "Tipo", tipo: "select", opciones: [["seleccion", "Lista de opciones"], ["color", "Colores (con muestra)"], ["texto", "Texto libre (ej. dimensiones)"]], ancho: "mitad" },
          { nombre: "unidad", etiqueta: "Unidad (opcional)", tipo: "texto", ayuda: "g, cm, h…", ancho: "mitad" },
          { nombre: "slug", etiqueta: "Clave en la URL", tipo: "texto", ayuda: "Se genera sola. Se usa en los filtros (?aroma=lavanda).", ancho: "mitad" },
          { nombre: "filtrable", etiqueta: "Mostrar como filtro en la tienda", tipo: "casilla", defecto: false },
        ]}
      />
      {atributos.filter((a) => a.tipo !== "texto").map((a) => (
        <Tarjeta key={a.id} titulo={`Valores de «${a.nombre}»`}>
          <CrudSimple
            tabla="atributo_valores"
            filas={[...a.valores].sort((x, y) => x.orden - y.orden)}
            ordenable
            grupoOrden="atributo_id"
            valoresFijos={{ atributo_id: a.id }}
            nuevoTexto="Agregar valor"
            columnas={a.tipo === "color" ? [{ campo: "valor", etiqueta: "Valor" }, { campo: "color_hex", etiqueta: "Color" }] : [{ campo: "valor", etiqueta: "Valor" }, { campo: "slug", etiqueta: "Clave" }]}
            campos={[
              { nombre: "valor", etiqueta: "Valor", tipo: "texto", requerido: true, ancho: "mitad" },
              { nombre: "slug", etiqueta: "Clave en la URL", tipo: "texto", ayuda: "Se genera sola.", ancho: "mitad" },
              ...(a.tipo === "color" ? [{ nombre: "color_hex", etiqueta: "Color", tipo: "color" as const }] : []),
            ]}
          />
        </Tarjeta>
      ))}
    </div>
  );
}
