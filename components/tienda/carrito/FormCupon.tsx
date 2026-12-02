"use client";

import { useActionState } from "react";
import { aplicarCupon } from "@/app/(tienda)/acciones";
import { BotonEnviar } from "@/components/ui/BotonEnviar";
import type { Cupon, EstadoAccion } from "@/lib/tipos";
import { Formulario } from "@/components/ui/Formulario";

export function FormCupon({ cupon }: { cupon: Cupon | null }) {
  const [estado, accion] = useActionState<EstadoAccion, FormData>(aplicarCupon, {});
  if (cupon) {
    return (
      <Formulario accion={accion} className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-linea px-4 py-3 text-sm">
        <div>
          <p className="font-medium tracking-wider">{cupon.codigo}</p>
          <p className={cupon.valido ? "text-exito" : "text-peligro"}>
            {cupon.valido ? (cupon.descripcion ?? cupon.mensaje ?? "Cupón aplicado") : cupon.mensaje}
          </p>
        </div>
        <input type="hidden" name="quitar" value="1" />
        <BotonEnviar className="text-sm text-tinta-suave underline underline-offset-4 hover:text-tinta" enviando="Quitando…">Quitar</BotonEnviar>
      </Formulario>
    );
  }
  return (
    <Formulario accion={accion} noValidate>
      <label htmlFor="codigo-cupon" className="rotulo">¿Tenés un cupón?</label>
      <div className="flex gap-2">
        <input id="codigo-cupon" name="codigo" className="campo uppercase" autoComplete="off" placeholder="CÓDIGO" maxLength={30} aria-invalid={!!estado.error} aria-describedby={estado.error ? "cupon-error" : undefined} />
        <BotonEnviar className="btn btn-secundario" enviando="Aplicando…">Aplicar</BotonEnviar>
      </div>
      {estado.error && <p id="cupon-error" className="error-campo" role="alert">{estado.error}</p>}
    </Formulario>
  );
}
