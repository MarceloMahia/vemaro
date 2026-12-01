"use client";

import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import {
  ingresar,
  recuperar,
  reenviarConfirmacion,
  registrarse,
  restablecer,
  type EstadoIngreso,
} from "@/app/(tienda)/auth-acciones";
import { BotonEnviar } from "@/components/ui/BotonEnviar";
import { Icono } from "@/components/ui/Icono";
import type { EstadoAccion } from "@/lib/tipos";
import { Formulario } from "@/components/ui/Formulario";

function Campo({ id, etiqueta, tipo = "text", auto, error, ayuda, requerido = true, extra }: {
  id: string; etiqueta: string; tipo?: string; auto?: string; error?: string; ayuda?: string; requerido?: boolean; extra?: React.ReactNode;
}) {
  const [visible, setVisible] = useState(false);
  const esClave = tipo === "password";
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className="rotulo">{etiqueta}</label>
        {extra}
      </div>
      <div className="relative">
        <input id={id} name={id} type={esClave && visible ? "text" : tipo} autoComplete={auto} required={requerido}
          className={`campo ${esClave ? "pr-12" : ""}`} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : ayuda ? `${id}-ayuda` : undefined} />
        {esClave && (
          <button type="button" onClick={() => setVisible((v) => !v)} className="absolute top-1/2 right-2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-tinta-suave hover:bg-tinta/5" aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}>
            <Icono nombre={visible ? "ocultar" : "ver"} tamano={18} />
          </button>
        )}
      </div>
      {error ? <p id={`${id}-error`} className="error-campo">{error}</p> : ayuda ? <p id={`${id}-ayuda`} className="ayuda">{ayuda}</p> : null}
    </div>
  );
}

function ErrorGeneral({ estado }: { estado: EstadoAccion }) {
  if (!estado.error) return null;
  return <p role="alert" className="rounded-xl bg-peligro-suave px-4 py-3 text-sm text-peligro">{estado.error}</p>;
}

export function FormIngreso({ siguiente }: { siguiente?: string }) {
  const [estado, accion] = useActionState<EstadoIngreso, FormData>(ingresar, {});
  const [reenvio, setReenvio] = useState<string | null>(null);
  const [pendiente, iniciar] = useTransition();
  const err = (c: string) => estado.errores?.[c]?.[0];
  return (
    <Formulario accion={accion} className="space-y-4" noValidate>
      <ErrorGeneral estado={estado} />
      {estado.reenviar && (
        <div className="text-sm">
          {reenvio ? <p className="text-exito" role="status">{reenvio}</p> : (
            <button type="button" disabled={pendiente} className="text-salvia underline underline-offset-4" onClick={() => iniciar(async () => {
              const r = await reenviarConfirmacion(estado.reenviar!);
              setReenvio(r.mensaje ?? r.error ?? "");
            })}>
              Reenviarme el email de confirmación
            </button>
          )}
        </div>
      )}
      {siguiente && <input type="hidden" name="siguiente" value={siguiente} />}
      <Campo id="email" etiqueta="Email" tipo="email" auto="email" error={err("email")} />
      <Campo id="contrasena" etiqueta="Contraseña" tipo="password" auto="current-password" error={err("contrasena")}
        extra={<Link href="/recuperar" className="text-sm text-salvia hover:underline">¿La olvidaste?</Link>} />
      <BotonEnviar className="btn btn-primario w-full" enviando="Ingresando…">Ingresar</BotonEnviar>
    </Formulario>
  );
}

export function FormRegistro() {
  const [estado, accion] = useActionState<EstadoAccion, FormData>(registrarse, {});
  const err = (c: string) => estado.errores?.[c]?.[0];
  if (estado.ok) {
    return (
      <div className="space-y-3 text-center" role="status">
        <Icono nombre="email" tamano={40} trazo={1.2} className="mx-auto text-salvia" />
        <h2 className="font-display text-3xl">Revisá tu email</h2>
        <p className="text-tinta-suave">Te enviamos un enlace a <strong className="text-tinta">{estado.mensaje}</strong> para confirmar tu cuenta. Si no lo ves, revisá la carpeta de spam.</p>
        <Link href="/ingresar" className="btn btn-secundario mt-2">Ir a ingresar</Link>
      </div>
    );
  }
  return (
    <Formulario accion={accion} className="space-y-4" noValidate>
      <ErrorGeneral estado={estado} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo id="nombre" etiqueta="Nombre" auto="given-name" error={err("nombre")} />
        <Campo id="apellido" etiqueta="Apellido" auto="family-name" error={err("apellido")} requerido={false} />
      </div>
      <Campo id="email" etiqueta="Email" tipo="email" auto="email" error={err("email")} />
      <Campo id="contrasena" etiqueta="Contraseña" tipo="password" auto="new-password" error={err("contrasena")} ayuda="Mínimo 8 caracteres, con letras y números." />
      <Campo id="confirmar" etiqueta="Repetí la contraseña" tipo="password" auto="new-password" error={err("confirmar")} />
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" name="acepta" className="mt-1 accent-[var(--salvia)]" aria-invalid={!!err("acepta")} />
        <span>Acepto los <Link href="/terminos" className="underline">términos</Link> y la <Link href="/privacidad" className="underline">política de privacidad</Link>.</span>
      </label>
      {err("acepta") && <p className="error-campo">{err("acepta")}</p>}
      <BotonEnviar className="btn btn-primario w-full" enviando="Creando cuenta…">Crear cuenta</BotonEnviar>
    </Formulario>
  );
}

export function FormRecuperar() {
  const [estado, accion] = useActionState<EstadoAccion, FormData>(recuperar, {});
  if (estado.ok) return <p role="status" className="rounded-xl bg-exito-suave px-4 py-3 text-sm text-exito">{estado.mensaje}</p>;
  return (
    <Formulario accion={accion} className="space-y-4" noValidate>
      <ErrorGeneral estado={estado} />
      <Campo id="email" etiqueta="Email de tu cuenta" tipo="email" auto="email" />
      <BotonEnviar className="btn btn-primario w-full" enviando="Enviando…">Enviarme el enlace</BotonEnviar>
    </Formulario>
  );
}

export function FormRestablecer() {
  const [estado, accion] = useActionState<EstadoAccion, FormData>(restablecer, {});
  const err = (c: string) => estado.errores?.[c]?.[0];
  return (
    <Formulario accion={accion} className="space-y-4" noValidate>
      <ErrorGeneral estado={estado} />
      <Campo id="contrasena" etiqueta="Nueva contraseña" tipo="password" auto="new-password" error={err("contrasena")} ayuda="Mínimo 8 caracteres, con letras y números." />
      <Campo id="confirmar" etiqueta="Repetí la nueva contraseña" tipo="password" auto="new-password" error={err("confirmar")} />
      <BotonEnviar className="btn btn-primario w-full" enviando="Guardando…">Guardar contraseña</BotonEnviar>
    </Formulario>
  );
}
