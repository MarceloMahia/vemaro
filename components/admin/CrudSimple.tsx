"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { borrarRegistro, guardarRegistro, moverRegistro } from "@/app/admin/crud-acciones";
import { BotonEnviar } from "@/components/ui/BotonEnviar";
import { Icono } from "@/components/ui/Icono";
import type { EstadoAccion } from "@/lib/tipos";
import { CampoImagen } from "./SubirImagen";
import { Formulario } from "@/components/ui/Formulario";

export type Campo =
  | { nombre: string; etiqueta: string; tipo: "texto" | "area" | "numero" | "dinero" | "fecha" | "color" | "url"; requerido?: boolean; ayuda?: string; soloAlta?: boolean; ancho?: "completo" | "mitad" }
  | { nombre: string; etiqueta: string; tipo: "casilla"; ayuda?: string; defecto?: boolean; ancho?: "completo" | "mitad" }
  | { nombre: string; etiqueta: string; tipo: "imagen"; carpeta: string; requerido?: boolean; ayuda?: string; ancho?: "completo" | "mitad" }
  | { nombre: string; etiqueta: string; tipo: "select"; opciones: [string, string][]; requerido?: boolean; ayuda?: string; ancho?: "completo" | "mitad" }
  | { nombre: string; etiqueta: string; tipo: "multiple"; opciones: [string, string][]; ayuda?: string; visibleSi?: [string, string]; ancho?: "completo" | "mitad" };

export type Columna = { campo: string; etiqueta: string; tipo?: "texto" | "imagen" | "casilla" | "dinero" | "fecha" | "insignia"; alinear?: "derecha" };

type Fila = Record<string, unknown>;

function aFechaLocal(v: unknown): string {
  if (!v) return "";
  const d = new Date(String(v));
  if (Number.isNaN(d.getTime())) return "";
  const z = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}`;
}

/** Lista + formulario en diálogo para tablas simples del registro (lib/crud.ts). */
export function CrudSimple({
  tabla, filas, campos, columnas, clave = "id", nuevoTexto = "Agregar", ordenable = false, vacio = "Todavía no hay elementos.", valoresFijos, grupoOrden, renderExtra,
}: {
  tabla: string; filas: Fila[]; campos: Campo[]; columnas: Columna[]; clave?: string; nuevoTexto?: string; ordenable?: boolean; vacio?: string;
  valoresFijos?: Record<string, string>; grupoOrden?: string; renderExtra?: (f: Fila) => React.ReactNode;
}) {
  const router = useRouter();
  const [editando, setEditando] = useState<Fila | null>(null);
  const dialogo = useRef<HTMLDialogElement>(null);
  const [pendiente, iniciar] = useTransition();
  const [aviso, setAviso] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);

  useEffect(() => {
    if (editando && !dialogo.current?.open) dialogo.current?.showModal();
    if (!editando && dialogo.current?.open) dialogo.current.close();
  }, [editando]);

  const borrar = (f: Fila) => {
    if (!confirm("¿Borrar este elemento? No se puede deshacer.")) return;
    iniciar(async () => {
      const r = await borrarRegistro(tabla, String(f[clave]));
      setAviso(r.ok ? { tipo: "ok", texto: "Eliminado." } : { tipo: "error", texto: r.error ?? "No se pudo borrar." });
      router.refresh();
    });
  };
  // Con grupoOrden (ej. padre_id), se ordena solo entre hermanos del mismo grupo
  const hermanos = (f: Fila) => (grupoOrden ? filas.filter((x) => (x[grupoOrden] ?? null) === (f[grupoOrden] ?? null)) : filas);
  const mover = (f: Fila, d: -1 | 1) => iniciar(async () => {
    const filtro = grupoOrden ? { columna: grupoOrden, valor: (f[grupoOrden] as string | null) ?? null } : undefined;
    const r = await moverRegistro(tabla, String(f[clave]), d, filtro);
    if (r.error) setAviso({ tipo: "error", texto: r.error });
    router.refresh();
  });

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-3">
        {aviso ? <p role={aviso.tipo === "error" ? "alert" : "status"} className={`text-sm ${aviso.tipo === "error" ? "text-peligro" : "text-exito"}`}>{aviso.texto}</p> : <span />}
        <button type="button" className="btn btn-primario btn-chico" onClick={() => { setAviso(null); setEditando({}); }}>
          <Icono nombre="mas" tamano={16} /> {nuevoTexto}
        </button>
      </div>
      {filas.length === 0 ? (
        <div className="rounded-xl border border-dashed border-linea bg-superficie px-6 py-10 text-center text-sm text-tinta-suave">{vacio}</div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-linea bg-superficie shadow-suave">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead className="border-b border-linea bg-superficie-2/60 text-xs tracking-wide text-tinta-suave uppercase">
              <tr>
                {ordenable && <th className="w-16 px-3 py-2.5 font-medium">Orden</th>}
                {columnas.map((c) => <th key={c.campo} className={`px-3 py-2.5 font-medium ${c.alinear === "derecha" ? "text-right" : ""}`}>{c.etiqueta}</th>)}
                <th className="px-3 py-2.5 text-right font-medium">Acciones</th>
              </tr>
            </thead>
            <tbody aria-busy={pendiente}>
              {filas.map((f) => {
                const grupo = hermanos(f);
                const i = grupo.indexOf(f);
                return (
                <tr key={String(f[clave])} className="border-b border-linea/70 last:border-0 hover:bg-superficie-2/40">
                  {ordenable && (
                    <td className="px-3 py-2">
                      <div className="flex">
                        <button type="button" className="rounded p-1 text-tinta-suave hover:bg-superficie-2 disabled:opacity-30" disabled={i === 0 || pendiente} onClick={() => mover(f, -1)} aria-label="Subir"><Icono nombre="arriba" tamano={15} /></button>
                        <button type="button" className="rounded p-1 text-tinta-suave hover:bg-superficie-2 disabled:opacity-30" disabled={i === grupo.length - 1 || pendiente} onClick={() => mover(f, 1)} aria-label="Bajar"><Icono nombre="bajar" tamano={15} /></button>
                      </div>
                    </td>
                  )}
                  {columnas.map((c) => <td key={c.campo} className={`px-3 py-2.5 ${c.alinear === "derecha" ? "text-right tabular-nums" : ""}`}><Celda valor={f[c.campo]} tipo={c.tipo} /></td>)}
                  <td className="px-3 py-2">
                    <div className="flex justify-end gap-1">
                      {renderExtra?.(f)}
                      <button type="button" className="btn btn-fantasma btn-icono" onClick={() => { setAviso(null); setEditando(f); }} aria-label="Editar"><Icono nombre="editar" tamano={17} /></button>
                      <button type="button" className="btn btn-fantasma btn-icono hover:text-peligro" disabled={pendiente} onClick={() => borrar(f)} aria-label="Borrar"><Icono nombre="borrar" tamano={17} /></button>
                    </div>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <dialog ref={dialogo} onClose={() => setEditando(null)} className="m-auto max-h-[92dvh] w-[min(40rem,94vw)] rounded-2xl border border-linea bg-superficie p-0 text-tinta shadow-fuerte backdrop:bg-black/40" aria-label={editando?.[clave] ? "Editar" : nuevoTexto}>
        {editando && (
          <FormularioRegistro key={String(editando[clave] ?? "nuevo")} tabla={tabla} fila={editando} clave={clave} campos={campos} valoresFijos={valoresFijos}
            alTerminar={(texto) => { setEditando(null); setAviso({ tipo: "ok", texto }); router.refresh(); }} alCancelar={() => setEditando(null)} />
        )}
      </dialog>
    </div>
  );
}

function FormularioRegistro({ tabla, fila, clave, campos, valoresFijos, alTerminar, alCancelar }: {
  tabla: string; fila: Fila; clave: string; campos: Campo[]; valoresFijos?: Record<string, string>; alTerminar: (t: string) => void; alCancelar: () => void;
}) {
  const esNuevo = fila[clave] === undefined;
  const [estado, accion] = useActionState<EstadoAccion, FormData>(async (prev, fd) => {
    const r = await guardarRegistro(tabla, prev, fd);
    if (r.ok) alTerminar(r.mensaje ?? "Guardado.");
    return r;
  }, {});
  const [valores, setValores] = useState<Record<string, unknown>>(fila);
  const err = (c: string) => estado.errores?.[c]?.[0];

  return (
    <Formulario accion={accion} className="flex max-h-[92dvh] flex-col" noValidate>
      <div className="flex items-center justify-between border-b border-linea px-6 py-4">
        <h2 className="font-medium">{esNuevo ? "Nuevo" : "Editar"}</h2>
        <button type="button" className="btn btn-fantasma btn-icono" onClick={alCancelar} aria-label="Cerrar"><Icono nombre="cerrar" /></button>
      </div>
      <div className="grid gap-4 overflow-y-auto px-6 py-5 sm:grid-cols-2">
        {estado.error && <p role="alert" className="rounded-lg bg-peligro-suave px-3 py-2 text-sm text-peligro sm:col-span-2">{estado.error}</p>}
        <input type="hidden" name="__id" value={esNuevo ? "" : String(fila[clave])} />
        {Object.entries(valoresFijos ?? {}).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
        {campos.map((c) => {
          if (c.tipo === "multiple" && c.visibleSi && String(valores[c.visibleSi[0]] ?? "") !== c.visibleSi[1]) return null;
          const ancho = c.ancho === "mitad" ? "" : "sm:col-span-2";
          const id = `crud-${c.nombre}`;
          const valor = fila[c.nombre];
          if (c.tipo === "imagen") return <div key={c.nombre} className={ancho}><CampoImagen nombre={c.nombre} valor={valor as string} carpeta={c.carpeta} etiqueta={c.etiqueta} ayuda={err(c.nombre) ?? c.ayuda} /></div>;
          if (c.tipo === "casilla") {
            return (
              <label key={c.nombre} className={`flex items-center gap-3 text-sm ${ancho}`}>
                <input type="checkbox" name={c.nombre} defaultChecked={valor === undefined ? (c.defecto ?? true) : Boolean(valor)} className="h-4 w-4 accent-[var(--salvia)]" />
                <span>{c.etiqueta}{c.ayuda && <span className="block text-xs text-tinta-suave">{c.ayuda}</span>}</span>
              </label>
            );
          }
          if (c.tipo === "multiple") {
            const elegidos = new Set((valor as string[] | undefined) ?? []);
            return (
              <fieldset key={c.nombre} className={ancho}>
                <legend className="rotulo">{c.etiqueta}</legend>
                <div className="max-h-48 space-y-1 overflow-y-auto rounded-lg border border-linea p-2 text-sm">
                  {c.opciones.map(([v, t]) => (
                    <label key={v} className="flex items-center gap-2"><input type="checkbox" name={`${c.nombre}[]`} value={v} defaultChecked={elegidos.has(v)} className="accent-[var(--salvia)]" />{t}</label>
                  ))}
                </div>
                {err(c.nombre) ? <p className="error-campo">{err(c.nombre)}</p> : c.ayuda && <p className="ayuda">{c.ayuda}</p>}
              </fieldset>
            );
          }
          return (
            <div key={c.nombre} className={ancho}>
              <label htmlFor={id} className="rotulo">{c.etiqueta}{"requerido" in c && c.requerido && <span className="text-peligro"> *</span>}</label>
              {c.tipo === "area" ? (
                <textarea id={id} name={c.nombre} defaultValue={(valor as string) ?? ""} className="campo min-h-28" aria-invalid={!!err(c.nombre)} />
              ) : c.tipo === "select" ? (
                <select id={id} name={c.nombre} defaultValue={(valor as string) ?? c.opciones[0]?.[0]} className="campo" aria-invalid={!!err(c.nombre)}
                  onChange={(e) => setValores((x) => ({ ...x, [c.nombre]: e.target.value }))}>
                  {c.opciones.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                </select>
              ) : c.tipo === "color" ? (
                <input id={id} name={c.nombre} type="color" defaultValue={(valor as string) ?? "#cccccc"} className="h-11 w-20 cursor-pointer rounded-lg border border-linea bg-superficie p-1" />
              ) : (
                <input id={id} name={c.nombre}
                  type={c.tipo === "numero" || c.tipo === "dinero" ? "number" : c.tipo === "fecha" ? "datetime-local" : "text"}
                  step={c.tipo === "dinero" ? "0.01" : undefined}
                  defaultValue={c.tipo === "fecha" ? aFechaLocal(valor) : valor === null || valor === undefined ? "" : String(valor)}
                  readOnly={"soloAlta" in c && c.soloAlta && !esNuevo}
                  className={`campo ${"soloAlta" in c && c.soloAlta && !esNuevo ? "bg-superficie-2 text-tinta-suave" : ""}`} aria-invalid={!!err(c.nombre)} />
              )}
              {err(c.nombre) ? <p className="error-campo">{err(c.nombre)}</p> : c.ayuda && <p className="ayuda">{c.ayuda}</p>}
            </div>
          );
        })}
      </div>
      <div className="flex justify-end gap-2 border-t border-linea px-6 py-4">
        <button type="button" className="btn btn-fantasma" onClick={alCancelar}>Cancelar</button>
        <BotonEnviar>Guardar</BotonEnviar>
      </div>
    </Formulario>
  );
}

function Celda({ valor, tipo }: { valor: unknown; tipo?: Columna["tipo"] }) {
  if (tipo === "imagen") {
    // eslint-disable-next-line @next/next/no-img-element
    return valor ? <img src={String(valor)} alt="" className="h-12 w-12 rounded-md object-cover" /> : <span className="text-tinta-suave">—</span>;
  }
  if (tipo === "casilla") return valor ? <span className="rounded-full bg-exito-suave px-2 py-0.5 text-xs text-exito">Sí</span> : <span className="rounded-full bg-superficie-2 px-2 py-0.5 text-xs text-tinta-suave">No</span>;
  if (tipo === "dinero") return <>{valor === null || valor === undefined ? "—" : new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 2 }).format(Number(valor))}</>;
  if (tipo === "fecha") return <>{valor ? new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Argentina/Buenos_Aires" }).format(new Date(String(valor))) : "—"}</>;
  if (tipo === "insignia") return <span className="rounded-full bg-superficie-2 px-2 py-0.5 text-xs">{String(valor ?? "—")}</span>;
  const texto = valor === null || valor === undefined || valor === "" ? "—" : String(valor);
  return <span className="line-clamp-2 max-w-md">{texto}</span>;
}
