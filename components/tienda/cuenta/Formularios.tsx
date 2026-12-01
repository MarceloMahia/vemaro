"use client";

import { useActionState, useState, useTransition } from "react";
import { actualizarCuenta, borrarDireccion, guardarDireccion } from "@/app/(tienda)/cuenta/acciones";
import { BotonEnviar } from "@/components/ui/BotonEnviar";
import { Icono } from "@/components/ui/Icono";
import type { Direccion, EstadoAccion } from "@/lib/tipos";
import { Formulario } from "@/components/ui/Formulario";

type Cuenta = { email: string; nombre: string | null; apellido: string | null; telefono: string | null; documento: string | null; acepta_novedades: boolean };

function Campo({ id, etiqueta, defecto, error, tipo = "text", auto, requerido }: { id: string; etiqueta: string; defecto?: string | null; error?: string; tipo?: string; auto?: string; requerido?: boolean }) {
  return (
    <div>
      <label htmlFor={id} className="rotulo">{etiqueta}{requerido && <span className="text-peligro"> *</span>}</label>
      <input id={id} name={id} type={tipo} defaultValue={defecto ?? ""} autoComplete={auto} className="campo" aria-invalid={!!error} />
      {error && <p className="error-campo">{error}</p>}
    </div>
  );
}

export function FormCuenta({ cuenta }: { cuenta: Cuenta }) {
  const [estado, accion] = useActionState<EstadoAccion, FormData>(actualizarCuenta, {});
  const err = (c: string) => estado.errores?.[c]?.[0];
  return (
    <Formulario accion={accion} className="space-y-4" noValidate>
      {estado.ok && <p role="status" className="rounded-xl bg-exito-suave px-4 py-3 text-sm text-exito">{estado.mensaje}</p>}
      {estado.error && <p role="alert" className="rounded-xl bg-peligro-suave px-4 py-3 text-sm text-peligro">{estado.error}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo id="nombre" etiqueta="Nombre" defecto={cuenta.nombre} error={err("nombre")} auto="given-name" requerido />
        <Campo id="apellido" etiqueta="Apellido" defecto={cuenta.apellido} error={err("apellido")} auto="family-name" />
        <div>
          <label htmlFor="email-cuenta" className="rotulo">Email</label>
          <input id="email-cuenta" value={cuenta.email} readOnly className="campo bg-superficie-2 text-tinta-suave" />
        </div>
        <Campo id="telefono" etiqueta="Teléfono" tipo="tel" defecto={cuenta.telefono} error={err("telefono")} auto="tel" />
        <Campo id="documento" etiqueta="DNI" defecto={cuenta.documento} error={err("documento")} />
      </div>
      <label className="flex items-center gap-3 text-sm">
        <input type="checkbox" name="acepta_novedades" defaultChecked={cuenta.acepta_novedades} className="accent-[var(--salvia)]" />
        Quiero recibir novedades por email
      </label>
      <BotonEnviar>Guardar cambios</BotonEnviar>
    </Formulario>
  );
}

export function FormDireccion({ direccion, destinatario, alGuardar }: { direccion?: Direccion; destinatario: string; alGuardar?: () => void }) {
  const [estado, accion] = useActionState<EstadoAccion, FormData>(async (prev, fd) => {
    const r = await guardarDireccion(prev, fd);
    if (r.ok) alGuardar?.();
    return r;
  }, {});
  const err = (c: string) => estado.errores?.[c]?.[0];
  const d = direccion;
  return (
    <Formulario accion={accion} className="space-y-4" noValidate>
      {estado.error && <p role="alert" className="rounded-xl bg-peligro-suave px-4 py-3 text-sm text-peligro">{estado.error}</p>}
      {d?.id && <input type="hidden" name="id" value={d.id} />}
      <input type="hidden" name="destinatario_defecto" value={destinatario} />
      <div className="grid gap-4 sm:grid-cols-6">
        <div className="sm:col-span-2"><Campo id="alias" etiqueta="Alias (Casa, Trabajo…)" defecto={d?.alias} error={err("alias")} /></div>
        <div className="sm:col-span-4"><Campo id="destinatario" etiqueta="Quién recibe" defecto={d?.destinatario ?? destinatario} error={err("destinatario")} auto="name" /></div>
        <div className="sm:col-span-4"><Campo id="calle" etiqueta="Calle" defecto={d?.calle} error={err("calle")} auto="address-line1" requerido /></div>
        <div className="sm:col-span-2"><Campo id="numero" etiqueta="Número" defecto={d?.numero} error={err("numero")} requerido /></div>
        <div className="sm:col-span-2"><Campo id="piso_depto" etiqueta="Piso / Depto" defecto={d?.piso_depto} error={err("piso_depto")} /></div>
        <div className="sm:col-span-4"><Campo id="ciudad" etiqueta="Ciudad" defecto={d?.ciudad} error={err("ciudad")} auto="address-level2" requerido /></div>
        <div className="sm:col-span-3"><Campo id="provincia" etiqueta="Provincia" defecto={d?.provincia} error={err("provincia")} auto="address-level1" requerido /></div>
        <div className="sm:col-span-3"><Campo id="codigo_postal" etiqueta="Código postal" defecto={d?.codigo_postal} error={err("codigo_postal")} auto="postal-code" requerido /></div>
        <div className="sm:col-span-3"><Campo id="telefono" etiqueta="Teléfono de contacto" tipo="tel" defecto={d?.telefono} error={err("telefono")} /></div>
        <div className="sm:col-span-3"><Campo id="referencias" etiqueta="Referencias" defecto={d?.referencias} error={err("referencias")} /></div>
      </div>
      <label className="flex items-center gap-3 text-sm">
        <input type="checkbox" name="predeterminada" defaultChecked={d?.predeterminada} className="accent-[var(--salvia)]" /> Usar como dirección principal
      </label>
      <BotonEnviar>Guardar dirección</BotonEnviar>
    </Formulario>
  );
}

export function ListaDirecciones({ direcciones, destinatario }: { direcciones: Direccion[]; destinatario: string }) {
  const [editando, setEditando] = useState<string | null>(direcciones.length === 0 ? "nueva" : null);
  const [pendiente, iniciar] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="space-y-4">
      {error && <p role="alert" className="rounded-xl bg-peligro-suave px-4 py-3 text-sm text-peligro">{error}</p>}
      {direcciones.map((d) =>
        editando === d.id ? (
          <div key={d.id} className="tarjeta p-5"><FormDireccion direccion={d} destinatario={destinatario} alGuardar={() => setEditando(null)} /></div>
        ) : (
          <div key={d.id} className="tarjeta flex flex-wrap items-start justify-between gap-4 p-5">
            <div className="text-sm">
              <p className="font-medium">{d.alias ?? "Dirección"} {d.predeterminada && <span className="ml-2 rounded-full bg-salvia-suave px-2 py-0.5 text-xs text-salvia-fuerte">Principal</span>}</p>
              <p className="mt-1">{d.calle} {d.numero}{d.piso_depto ? `, ${d.piso_depto}` : ""}</p>
              <p className="text-tinta-suave">{d.ciudad}, {d.provincia} ({d.codigo_postal})</p>
              {d.destinatario && <p className="text-tinta-suave">Recibe: {d.destinatario}</p>}
            </div>
            <div className="flex gap-2">
              <button type="button" className="btn btn-secundario btn-chico" onClick={() => setEditando(d.id!)}><Icono nombre="editar" tamano={16} /> Editar</button>
              <button type="button" className="btn btn-fantasma btn-chico text-peligro" disabled={pendiente} onClick={() => {
                if (!confirm("¿Borrar esta dirección?")) return;
                iniciar(async () => { const r = await borrarDireccion(d.id!); setError(r.error ?? null); });
              }}><Icono nombre="borrar" tamano={16} /> Borrar</button>
            </div>
          </div>
        ),
      )}
      {editando === "nueva" ? (
        <div className="tarjeta p-5">
          <h2 className="mb-4 font-display text-2xl">Nueva dirección</h2>
          <FormDireccion destinatario={destinatario} alGuardar={() => setEditando(null)} />
        </div>
      ) : (
        <button type="button" className="btn btn-secundario" onClick={() => setEditando("nueva")}><Icono nombre="mas" tamano={18} /> Agregar dirección</button>
      )}
    </div>
  );
}
