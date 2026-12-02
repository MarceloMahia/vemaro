"use client";

import { useActionState } from "react";
import { guardarCliente } from "@/app/admin/clientes/acciones";
import { BotonEnviar } from "@/components/ui/BotonEnviar";
import type { EstadoAccion } from "@/lib/tipos";
import { Formulario } from "@/components/ui/Formulario";

export function FormCliente({ c, puedeEditar }: { c: { id: string; nombre: string; apellido: string | null; telefono: string | null; documento: string | null; notas_internas: string | null }; puedeEditar: boolean }) {
  const [estado, accion] = useActionState<EstadoAccion, FormData>(guardarCliente, {});
  const err = (k: string) => estado.errores?.[k]?.[0];
  return (
    <Formulario accion={accion} className="space-y-3 text-sm">
      <input type="hidden" name="id" value={c.id} />
      <fieldset disabled={!puedeEditar} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block"><span className="rotulo">Nombre</span><input name="nombre" defaultValue={c.nombre} className="campo" aria-invalid={!!err("nombre")} /></label>
          <label className="block"><span className="rotulo">Apellido</span><input name="apellido" defaultValue={c.apellido ?? ""} className="campo" /></label>
          <label className="block"><span className="rotulo">Teléfono</span><input name="telefono" defaultValue={c.telefono ?? ""} className="campo" aria-invalid={!!err("telefono")} />{err("telefono") && <span className="error-campo block">{err("telefono")}</span>}</label>
          <label className="block"><span className="rotulo">DNI</span><input name="documento" defaultValue={c.documento ?? ""} className="campo" /></label>
        </div>
        <label className="block"><span className="rotulo">Observaciones internas</span><textarea name="notas_internas" defaultValue={c.notas_internas ?? ""} maxLength={2000} className="campo min-h-28" placeholder="Preferencias, aromas favoritos, fechas especiales… Solo las ve el equipo." /></label>
      </fieldset>
      {puedeEditar ? (
        <div className="flex items-center justify-between gap-2">
          <span role="status" className={`text-sm ${estado.error ? "text-peligro" : "text-exito"}`}>{estado.error ?? estado.mensaje}</span>
          <BotonEnviar className="btn btn-primario btn-chico">Guardar</BotonEnviar>
        </div>
      ) : <p className="text-xs text-tinta-suave">Necesitás el permiso «Editar clientes» para modificar.</p>}
    </Formulario>
  );
}
