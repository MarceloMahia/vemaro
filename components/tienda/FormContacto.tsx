"use client";

import { useActionState } from "react";
import { enviarContacto } from "@/app/(tienda)/acciones";
import { BotonEnviar } from "@/components/ui/BotonEnviar";
import type { EstadoAccion } from "@/lib/tipos";
import { Formulario } from "@/components/ui/Formulario";

/** Formulario de contacto (del sitio anterior). Ahora los mensajes quedan en el panel, no en un servicio externo. */
export function FormContacto({ asunto }: { asunto?: string }) {
  const [estado, accion] = useActionState<EstadoAccion, FormData>(enviarContacto, {});
  const err = (c: string) => estado.errores?.[c]?.[0];
  if (estado.ok) {
    return <p role="status" className="rounded-xl bg-exito-suave px-5 py-4 text-exito">{estado.mensaje}</p>;
  }
  return (
    <Formulario accion={accion} className="space-y-4" noValidate>
      {estado.error && !estado.errores && <p role="alert" className="rounded-xl bg-peligro-suave px-4 py-3 text-sm text-peligro">{estado.error}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="c-nombre" className="rotulo">Nombre <span className="text-peligro">*</span></label>
          <input id="c-nombre" name="nombre" required autoComplete="name" className="campo" aria-invalid={!!err("nombre")} />
          {err("nombre") && <p className="error-campo">{err("nombre")}</p>}
        </div>
        <div>
          <label htmlFor="c-email" className="rotulo">Email <span className="text-peligro">*</span></label>
          <input id="c-email" name="email" type="email" required autoComplete="email" className="campo" aria-invalid={!!err("email")} />
          {err("email") && <p className="error-campo">{err("email")}</p>}
        </div>
        <div>
          <label htmlFor="c-telefono" className="rotulo">Teléfono (opcional)</label>
          <input id="c-telefono" name="telefono" type="tel" autoComplete="tel" className="campo" aria-invalid={!!err("telefono")} />
          {err("telefono") && <p className="error-campo">{err("telefono")}</p>}
        </div>
        <div>
          <label htmlFor="c-asunto" className="rotulo">Asunto</label>
          <select id="c-asunto" name="asunto" className="campo" defaultValue={asunto === "personalizado" ? "Pedido personalizado" : "Consulta general"}>
            <option>Consulta general</option>
            <option>Pedido personalizado</option>
            <option>Souvenirs para eventos</option>
            <option>Estado de mi pedido</option>
            <option>Ventas por mayor</option>
          </select>
        </div>
      </div>
      <div>
        <label htmlFor="c-mensaje" className="rotulo">Mensaje <span className="text-peligro">*</span></label>
        <textarea id="c-mensaje" name="mensaje" required minLength={5} maxLength={3000} rows={6} className="campo" aria-invalid={!!err("mensaje")} />
        {err("mensaje") && <p className="error-campo">{err("mensaje")}</p>}
      </div>
      {/* Trampa para bots: invisible para personas */}
      <div aria-hidden="true" className="absolute -left-[9999px]">
        <label htmlFor="c-sitio">Sitio web</label>
        <input id="c-sitio" name="sitio_web" tabIndex={-1} autoComplete="off" />
      </div>
      <BotonEnviar enviando="Enviando…">Enviar mensaje</BotonEnviar>
    </Formulario>
  );
}
