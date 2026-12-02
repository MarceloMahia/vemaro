"use client";

import { useActionState } from "react";
import { asignarRol, borrarRol, crearRol, guardarPermisos } from "@/app/admin/usuarios/acciones";
import { BotonEnviar } from "@/components/ui/BotonEnviar";
import type { EstadoAccion } from "@/lib/tipos";
import { BotonAccion } from "./BotonAccion";
import { Formulario } from "@/components/ui/Formulario";

type Rol = { codigo: string; nombre: string; descripcion: string | null; es_sistema: boolean };

export function FilaUsuario({ id, rol, activo, roles, esYo }: { id: string; rol: string; activo: boolean; roles: Rol[]; esYo: boolean }) {
  const [estado, accion] = useActionState<EstadoAccion, FormData>(asignarRol, {});
  return (
    <Formulario accion={accion} className="flex flex-wrap items-center justify-end gap-2">
      <input type="hidden" name="usuario" value={id} />
      <select name="rol" defaultValue={rol} className="campo min-h-9 w-auto py-1 text-sm" disabled={esYo} aria-label="Rol">
        {roles.map((r) => <option key={r.codigo} value={r.codigo}>{r.nombre}</option>)}
      </select>
      <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" name="activo" defaultChecked={activo} disabled={esYo} className="accent-[var(--salvia)]" /> Activa</label>
      {!esYo && <BotonEnviar className="btn btn-secundario btn-chico">Guardar</BotonEnviar>}
      {esYo && <span className="text-xs text-tinta-suave">(tu cuenta)</span>}
      {(estado.error || estado.ok) && <span role="status" className={`w-full text-right text-xs ${estado.error ? "text-peligro" : "text-exito"}`}>{estado.error ?? estado.mensaje}</span>}
    </Formulario>
  );
}

export function PermisosRol({ rol, permisos, marcados }: { rol: Rol; permisos: { codigo: string; nombre: string; grupo: string; descripcion: string | null }[]; marcados: string[] }) {
  const [estado, accion] = useActionState<EstadoAccion, FormData>(guardarPermisos, {});
  const fijo = rol.codigo === "admin" || rol.codigo === "cliente";
  const grupos = [...new Set(permisos.map((p) => p.grupo))];
  return (
    <Formulario accion={accion} className="space-y-4">
      <input type="hidden" name="rol" value={rol.codigo} />
      {rol.codigo === "admin" && <p className="text-sm text-tinta-suave">El administrador siempre tiene todos los permisos.</p>}
      {rol.codigo === "cliente" && <p className="text-sm text-tinta-suave">Los clientes no entran al panel: solo ven su cuenta, carrito e historial.</p>}
      {!fijo && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {grupos.map((g) => (
            <fieldset key={g} className="space-y-2">
              <legend className="mb-1 text-xs font-medium tracking-wide text-tinta-suave uppercase">{g}</legend>
              {permisos.filter((p) => p.grupo === g).map((p) => (
                <label key={p.codigo} className="flex items-start gap-2 text-sm">
                  <input type="checkbox" name="permisos" value={p.codigo} defaultChecked={marcados.includes(p.codigo)} className="mt-1 accent-[var(--salvia)]" />
                  <span>{p.nombre}{p.descripcion && <span className="block text-xs text-tinta-suave">{p.descripcion}</span>}</span>
                </label>
              ))}
            </fieldset>
          ))}
        </div>
      )}
      {!fijo && (
        <div className="flex flex-wrap items-center justify-end gap-2">
          {(estado.error || estado.ok) && <span role="status" className={`mr-auto text-sm ${estado.error ? "text-peligro" : "text-exito"}`}>{estado.error ?? estado.mensaje}</span>}
          {!rol.es_sistema && <BotonAccion accion={() => borrarRol(rol.codigo)} confirmar={`¿Borrar el rol «${rol.nombre}»?`} textoConfirmar="Borrar" peligroso className="btn btn-fantasma btn-chico text-peligro">Borrar rol</BotonAccion>}
          <BotonEnviar className="btn btn-primario btn-chico">Guardar permisos</BotonEnviar>
        </div>
      )}
    </Formulario>
  );
}

export function NuevoRol() {
  const [estado, accion] = useActionState<EstadoAccion, FormData>(crearRol, {});
  return (
    <Formulario accion={accion} className="grid gap-3 sm:grid-cols-[10rem_1fr_2fr_auto] sm:items-end">
      <label className="block"><span className="rotulo">Código</span><input name="codigo" className="campo" placeholder="ventas" /></label>
      <label className="block"><span className="rotulo">Nombre</span><input name="nombre" className="campo" placeholder="Ventas" /></label>
      <label className="block"><span className="rotulo">Descripción</span><input name="descripcion" className="campo" placeholder="Atiende pedidos y clientes" /></label>
      <BotonEnviar className="btn btn-secundario">Crear rol</BotonEnviar>
      {(estado.error || estado.ok) && <p role="status" className={`text-sm sm:col-span-4 ${estado.error ? "text-peligro" : "text-exito"}`}>{estado.error ?? estado.mensaje}</p>}
    </Formulario>
  );
}
