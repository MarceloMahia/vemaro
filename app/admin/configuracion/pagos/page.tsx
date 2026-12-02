import type { Metadata } from "next";
import { Suspense } from "react";
import { CrudSimple } from "@/components/admin/CrudSimple";
import { requierePermiso } from "@/lib/auth/sesion";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Medios de pago" };

export default function PaginaPagos() {
  return <Suspense fallback={<div className="esqueleto h-96" />}><Lista /></Suspense>;
}

async function Lista() {
  await requierePermiso("configuracion.gestionar");
  const supabase = await clienteServidor();
  const { data } = await supabase.from("metodos_pago").select("*").order("orden");
  return (
    <>
      <p className="mb-4 text-sm text-tinta-suave">Los pagos manuales (transferencia, efectivo) se confirman desde el pedido. Mercado Pago queda preparado: se activa al cargar las credenciales (ver la guía de puesta en marcha).</p>
      <CrudSimple tabla="metodos_pago" filas={(data ?? []).map((m) => ({ ...m, ajuste: Number(m.recargo_porcentaje) === 0 ? "—" : `${Number(m.recargo_porcentaje) > 0 ? "+" : ""}${Number(m.recargo_porcentaje)} %` }))} clave="codigo" ordenable nuevoTexto="Nuevo medio de pago"
        columnas={[{ campo: "nombre", etiqueta: "Nombre" }, { campo: "proveedor", etiqueta: "Tipo", tipo: "insignia" }, { campo: "ajuste", etiqueta: "Recargo / descuento" }, { campo: "solo_retiro", etiqueta: "Solo retiro", tipo: "casilla" }, { campo: "activo", etiqueta: "Activo", tipo: "casilla" }]}
        campos={[
          { nombre: "nombre", etiqueta: "Nombre", tipo: "texto", requerido: true, ancho: "mitad" },
          { nombre: "codigo", etiqueta: "Código interno", tipo: "texto", requerido: true, soloAlta: true, ayuda: "Ej.: transferencia. No se puede cambiar después.", ancho: "mitad" },
          { nombre: "descripcion", etiqueta: "Descripción (la ve el cliente al elegir)", tipo: "texto" },
          { nombre: "instrucciones", etiqueta: "Instrucciones de pago", tipo: "area", ayuda: "Alias, CBU, titular… Se muestran al confirmar el pedido." },
          { nombre: "proveedor", etiqueta: "Tipo", tipo: "select", opciones: [["manual", "Manual (se confirma a mano)"], ["mercadopago", "Mercado Pago (requiere credenciales)"]], ancho: "mitad" },
          { nombre: "recargo_porcentaje", etiqueta: "Recargo (+) o descuento (−) en %", tipo: "numero", ancho: "mitad", ayuda: "Ej.: −10 para 10 % off por transferencia." },
          { nombre: "requiere_pago_previo", etiqueta: "Se paga antes de preparar el pedido", tipo: "casilla" },
          { nombre: "solo_retiro", etiqueta: "Solo disponible con retiro", tipo: "casilla", defecto: false },
          { nombre: "activo", etiqueta: "Activo", tipo: "casilla" },
        ]} />
    </>
  );
}
