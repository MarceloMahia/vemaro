"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { guardarStockMinimo, registrarMovimiento } from "@/app/admin/inventario/acciones";
import { BotonEnviar } from "@/components/ui/BotonEnviar";
import { Icono } from "@/components/ui/Icono";
import type { EstadoAccion } from "@/lib/tipos";
import { Formulario } from "@/components/ui/Formulario";

/** Botón + diálogo para registrar un ingreso, egreso o ajuste de una variante (queda en el kardex). */
export function MovimientoStock({ varianteId, nombre, stock, stockMinimo }: { varianteId: string; nombre: string; stock: number; stockMinimo: number }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [tipo, setTipo] = useState<"ingreso" | "egreso" | "ajuste">("ingreso");
  const [estado, accion] = useActionState<EstadoAccion, FormData>(registrarMovimiento, {});
  const [estadoMin, accionMin] = useActionState<EstadoAccion, FormData>(guardarStockMinimo, {});
  useEffect(() => { if (estado.ok) dialogo.current?.close(); }, [estado]);

  return (
    <>
      <button type="button" className="btn btn-secundario btn-chico" onClick={() => dialogo.current?.showModal()}>
        <Icono nombre="actualizar" tamano={15} /> Mover stock
      </button>
      {estado.ok && <span role="status" className="ml-2 text-xs text-exito">{estado.mensaje}</span>}
      <dialog ref={dialogo} className="m-auto w-[min(28rem,94vw)] rounded-2xl border border-linea bg-superficie p-0 text-tinta shadow-fuerte backdrop:bg-black/40" aria-label={`Stock de ${nombre}`}>
        <Formulario accion={accion} className="space-y-4 p-6" noValidate>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-medium">{nombre}</h2>
              <p className="text-sm text-tinta-suave">Stock actual: <strong className="text-tinta">{stock}</strong></p>
            </div>
            <button type="button" className="btn btn-fantasma btn-icono" onClick={() => dialogo.current?.close()} aria-label="Cerrar"><Icono nombre="cerrar" /></button>
          </div>
          <input type="hidden" name="variante_id" value={varianteId} />
          <fieldset className="grid grid-cols-3 gap-2 text-sm">
            <legend className="sr-only">Tipo de movimiento</legend>
            {([["ingreso", "Ingreso", "Entra mercadería"], ["egreso", "Egreso", "Rotura, regalo, uso"], ["ajuste", "Ajuste", "Conteo real"]] as const).map(([v, t, a]) => (
              <label key={v} className={`cursor-pointer rounded-lg border p-2.5 text-center ${tipo === v ? "border-salvia bg-salvia-suave/60" : "border-linea"}`}>
                <input type="radio" name="tipo" value={v} checked={tipo === v} onChange={() => setTipo(v)} className="sr-only" />
                <span className="block font-medium">{t}</span><span className="block text-xs text-tinta-suave">{a}</span>
              </label>
            ))}
          </fieldset>
          <label className="block">
            <span className="rotulo">{tipo === "ajuste" ? "Stock real contado" : "Cantidad"}</span>
            <input type="number" name="cantidad" min={0} max={100000} required className="campo" defaultValue={tipo === "ajuste" ? stock : ""} key={tipo} />
          </label>
          <label className="block">
            <span className="rotulo">Motivo {tipo !== "ingreso" ? <span className="text-peligro">*</span> : "(opcional)"}</span>
            <input name="motivo" maxLength={300} className="campo" placeholder={tipo === "ingreso" ? "Nueva tanda" : tipo === "egreso" ? "Se rompió en el taller" : "Conteo mensual"} />
          </label>
          {estado.error && <p role="alert" className="text-sm text-peligro">{estado.error}</p>}
          <BotonEnviar className="btn btn-primario w-full">Registrar {tipo}</BotonEnviar>
        </Formulario>
        <Formulario accion={accionMin} className="flex items-end gap-2 border-t border-linea px-6 py-4">
          <input type="hidden" name="variante_id" value={varianteId} />
          <label className="flex-1"><span className="rotulo">Avisar con stock menor o igual a</span><input type="number" name="stock_minimo" min={0} defaultValue={stockMinimo} className="campo" /></label>
          <BotonEnviar className="btn btn-secundario">Guardar</BotonEnviar>
        </Formulario>
        {(estadoMin.ok || estadoMin.error) && <p className={`px-6 pb-4 text-sm ${estadoMin.error ? "text-peligro" : "text-exito"}`}>{estadoMin.error ?? estadoMin.mensaje}</p>}
      </dialog>
    </>
  );
}
