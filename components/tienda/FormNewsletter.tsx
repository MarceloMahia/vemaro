"use client";

import { useActionState } from "react";
import { suscribirNewsletter } from "@/app/(tienda)/acciones";
import { BotonEnviar } from "@/components/ui/BotonEnviar";
import type { EstadoAccion } from "@/lib/tipos";
import { Formulario } from "@/components/ui/Formulario";

export function FormNewsletter({ id = "newsletter", invertido = false }: { id?: string; invertido?: boolean }) {
  const [estado, accion] = useActionState<EstadoAccion, FormData>(suscribirNewsletter, {});
  if (estado.ok) {
    return (
      <p role="status" className={`rounded-xl px-4 py-3 text-sm ${invertido ? "bg-white/10" : "bg-exito-suave text-exito"}`}>
        {estado.mensaje}
      </p>
    );
  }
  return (
    <Formulario accion={accion} className="relative flex flex-col gap-2 sm:flex-row" noValidate>
      {/* Trampa para bots: campo invisible que una persona nunca completa */}
      <div aria-hidden="true" className="absolute -left-[9999px]">
        <label htmlFor={`${id}-sitio`}>Sitio web</label>
        <input id={`${id}-sitio`} name="sitio_web" tabIndex={-1} autoComplete="off" />
      </div>
      <label htmlFor={`${id}-email`} className="sr-only">Tu email</label>
      <input
        id={`${id}-email`}
        name="email"
        type="email"
        required
        autoComplete="email"
        placeholder="tu@email.com"
        className="campo flex-1"
        aria-invalid={!!estado.error}
        aria-describedby={estado.error ? `${id}-error` : undefined}
      />
      <BotonEnviar enviando="Enviando…" className="btn btn-primario">Suscribirme</BotonEnviar>
      {estado.error && (
        <p id={`${id}-error`} className="error-campo sm:basis-full" role="alert">{estado.error}</p>
      )}
    </Formulario>
  );
}
