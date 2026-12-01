import type { Metadata } from "next";
import { Suspense } from "react";
import { CrudSimple } from "@/components/admin/CrudSimple";
import { EncabezadoPagina } from "@/components/admin/Ui";
import { requierePermiso } from "@/lib/auth/sesion";
import { ahoraMs } from "@/lib/formato";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Promociones" };

export default function PaginaPromociones() {
  return (
    <>
      <EncabezadoPagina titulo="Promociones" bajada="Descuentos automáticos por porcentaje o monto, para toda la tienda, categorías (incluye subcategorías) o productos. Si a un producto le corresponden varias, se aplica la que más conviene al cliente." />
      <Suspense fallback={<div className="esqueleto h-96" />}>
        <Lista />
      </Suspense>
    </>
  );
}

async function Lista() {
  await requierePermiso("promociones.gestionar");
  const supabase = await clienteServidor();
  const [{ data }, { data: cats }, { data: prods }] = await Promise.all([
    supabase.from("promociones").select("*, promocion_categorias(categoria_id), promocion_productos(producto_id)").order("creado", { ascending: false }),
    supabase.from("categorias").select("id, nombre, padre_id").order("orden"),
    supabase.from("productos").select("id, nombre").neq("estado", "archivado").order("nombre"),
  ]);
  const ahora = ahoraMs();
  const filas = (data ?? []).map((p) => {
    const vigente = p.activa && (!p.desde || Date.parse(p.desde) <= ahora) && (!p.hasta || Date.parse(p.hasta) > ahora);
    const programada = p.activa && p.desde && Date.parse(p.desde) > ahora;
    return {
      ...p,
      categorias: p.promocion_categorias.map((x: { categoria_id: string }) => x.categoria_id),
      productos: p.promocion_productos.map((x: { producto_id: string }) => x.producto_id),
      descuento: p.tipo === "porcentaje" ? `${Number(p.valor)} %` : `$ ${Number(p.valor).toLocaleString("es-AR")}`,
      situacion: !p.activa ? "Pausada" : vigente ? "Vigente" : programada ? "Programada" : "Terminada",
      a_que: p.alcance === "todo" ? "Toda la tienda" : p.alcance === "categorias" ? `${p.promocion_categorias.length} categorías` : `${p.promocion_productos.length} productos`,
    };
  });
  const opcionesCat = (cats ?? []).map((c): [string, string] => [c.id, c.padre_id ? `— ${c.nombre}` : c.nombre]);
  return (
    <CrudSimple
      tabla="promociones"
      filas={filas}
      nuevoTexto="Nueva promoción"
      vacio="No hay promociones. Creá una para aplicar descuentos automáticos."
      columnas={[{ campo: "nombre", etiqueta: "Nombre" }, { campo: "descuento", etiqueta: "Descuento" }, { campo: "a_que", etiqueta: "Aplica a" }, { campo: "desde", etiqueta: "Desde", tipo: "fecha" }, { campo: "hasta", etiqueta: "Hasta", tipo: "fecha" }, { campo: "situacion", etiqueta: "Estado", tipo: "insignia" }]}
      campos={[
        { nombre: "nombre", etiqueta: "Nombre", tipo: "texto", requerido: true, ayuda: "Se muestra en la ficha (ej.: «Semana del yeso»)." },
        { nombre: "descripcion", etiqueta: "Descripción interna", tipo: "texto" },
        { nombre: "tipo", etiqueta: "Tipo de descuento", tipo: "select", opciones: [["porcentaje", "Porcentaje (%)"], ["monto", "Monto fijo ($)"]], ancho: "mitad" },
        { nombre: "valor", etiqueta: "Valor", tipo: "dinero", requerido: true, ancho: "mitad" },
        { nombre: "alcance", etiqueta: "Se aplica a", tipo: "select", opciones: [["todo", "Toda la tienda"], ["categorias", "Categorías elegidas"], ["productos", "Productos elegidos"]] },
        { nombre: "categorias", etiqueta: "Categorías", tipo: "multiple", opciones: opcionesCat, visibleSi: ["alcance", "categorias"] },
        { nombre: "productos", etiqueta: "Productos", tipo: "multiple", opciones: (prods ?? []).map((p): [string, string] => [p.id, p.nombre]), visibleSi: ["alcance", "productos"] },
        { nombre: "desde", etiqueta: "Desde (opcional)", tipo: "fecha", ancho: "mitad" },
        { nombre: "hasta", etiqueta: "Hasta (opcional)", tipo: "fecha", ancho: "mitad" },
        { nombre: "activa", etiqueta: "Activa", tipo: "casilla" },
      ]}
    />
  );
}
