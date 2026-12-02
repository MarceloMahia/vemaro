import type { Metadata } from "next";
import { Suspense } from "react";
import { CrudSimple } from "@/components/admin/CrudSimple";
import { EncabezadoPagina } from "@/components/admin/Ui";
import { requierePermiso } from "@/lib/auth/sesion";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Cupones" };

export default function PaginaCupones() {
  return (
    <>
      <EncabezadoPagina titulo="Cupones" bajada="Códigos de descuento que el cliente ingresa en el carrito. Se validan en la base al confirmar el pedido." />
      <Suspense fallback={<div className="esqueleto h-96" />}>
        <Lista />
      </Suspense>
    </>
  );
}

async function Lista() {
  await requierePermiso("promociones.gestionar");
  const supabase = await clienteServidor();
  const { data } = await supabase.from("cupones").select("*").order("creado", { ascending: false });
  const filas = (data ?? []).map((c) => ({
    ...c,
    descuento: c.tipo === "porcentaje" ? `${Number(c.valor)} %` : `$ ${Number(c.valor).toLocaleString("es-AR")}`,
    uso: c.usos_maximos ? `${c.usos} / ${c.usos_maximos}` : String(c.usos),
  }));
  return (
    <CrudSimple
      tabla="cupones"
      filas={filas}
      nuevoTexto="Nuevo cupón"
      vacio="No hay cupones todavía."
      columnas={[{ campo: "codigo", etiqueta: "Código" }, { campo: "descuento", etiqueta: "Descuento" }, { campo: "minimo_compra", etiqueta: "Mínimo", tipo: "dinero" }, { campo: "uso", etiqueta: "Usos", alinear: "derecha" }, { campo: "hasta", etiqueta: "Vence", tipo: "fecha" }, { campo: "activo", etiqueta: "Activo", tipo: "casilla" }]}
      campos={[
        { nombre: "codigo", etiqueta: "Código", tipo: "texto", requerido: true, ayuda: "Ej.: BIENVENIDA10. Se guarda en mayúsculas.", ancho: "mitad" },
        { nombre: "descripcion", etiqueta: "Descripción", tipo: "texto", ayuda: "La ve el cliente al aplicarlo.", ancho: "mitad" },
        { nombre: "tipo", etiqueta: "Tipo", tipo: "select", opciones: [["porcentaje", "Porcentaje (%)"], ["monto", "Monto fijo ($)"]], ancho: "mitad" },
        { nombre: "valor", etiqueta: "Valor", tipo: "dinero", requerido: true, ancho: "mitad" },
        { nombre: "minimo_compra", etiqueta: "Compra mínima", tipo: "dinero", ancho: "mitad" },
        { nombre: "envio_gratis", etiqueta: "Incluye envío gratis", tipo: "casilla", defecto: false, ancho: "mitad" },
        { nombre: "usos_maximos", etiqueta: "Usos máximos (total)", tipo: "numero", ayuda: "Vacío = ilimitado", ancho: "mitad" },
        { nombre: "usos_por_cliente", etiqueta: "Usos por cliente (email)", tipo: "numero", ayuda: "Vacío = ilimitado", ancho: "mitad" },
        { nombre: "desde", etiqueta: "Desde (opcional)", tipo: "fecha", ancho: "mitad" },
        { nombre: "hasta", etiqueta: "Hasta (opcional)", tipo: "fecha", ancho: "mitad" },
        { nombre: "activo", etiqueta: "Activo", tipo: "casilla" },
      ]}
    />
  );
}
