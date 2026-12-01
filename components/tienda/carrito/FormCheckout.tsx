"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { crearPedido } from "@/app/(tienda)/acciones";
import { BotonEnviar } from "@/components/ui/BotonEnviar";
import { Icono } from "@/components/ui/Icono";
import { moneda } from "@/lib/formato";
import type { Carrito, Direccion, EstadoAccion, MetodoEntrega, MetodoPago } from "@/lib/tipos";
import { Formulario } from "@/components/ui/Formulario";

type Previo = {
  nombre?: string | null;
  apellido?: string | null;
  email?: string | null;
  telefono?: string | null;
  documento?: string | null;
  direcciones?: Direccion[];
};

const PROVINCIAS = [
  "Buenos Aires", "CABA", "Catamarca", "Chaco", "Chubut", "Córdoba", "Corrientes", "Entre Ríos", "Formosa", "Jujuy",
  "La Pampa", "La Rioja", "Mendoza", "Misiones", "Neuquén", "Río Negro", "Salta", "San Juan", "San Luis", "Santa Cruz",
  "Santa Fe", "Santiago del Estero", "Tierra del Fuego", "Tucumán",
];

export function FormCheckout({ carrito, pagos, entregas, previo }: { carrito: Carrito; pagos: MetodoPago[]; entregas: MetodoEntrega[]; previo: Previo }) {
  const [estado, accion] = useActionState<EstadoAccion, FormData>(crearPedido, {});
  const [entrega, setEntrega] = useState(entregas[0]?.codigo ?? "");
  const metodoEntrega = entregas.find((e) => e.codigo === entrega);
  const pagosValidos = pagos.filter((p) => !p.solo_retiro || metodoEntrega?.tipo === "retiro");
  const [pago, setPago] = useState(pagosValidos[0]?.codigo ?? "");
  const pagoElegido = pagosValidos.find((p) => p.codigo === pago) ?? pagosValidos[0];
  const direcciones = previo.direcciones ?? [];
  const [direccionId, setDireccionId] = useState<string>(direcciones.find((d) => d.predeterminada)?.id ?? direcciones[0]?.id ?? "");
  const err = (campo: string) => estado.errores?.[campo]?.[0];

  const totales = (() => {
    const base = carrito.subtotal - carrito.descuento;
    let envio = 0;
    if (metodoEntrega?.tipo === "envio") {
      envio = metodoEntrega.costo;
      if ((metodoEntrega.gratis_desde !== null && base >= metodoEntrega.gratis_desde) || carrito.cupon?.envio_gratis) envio = 0;
    }
    const recargo = Math.round(base * (pagoElegido?.recargo_porcentaje ?? 0)) / 100;
    return { envio, recargo, total: Math.max(base + recargo + envio, 0) };
  })();

  return (
    <Formulario accion={accion} className="grid gap-10 lg:grid-cols-[1fr_24rem] lg:gap-14" noValidate>
      <div className="space-y-10">
        {estado.error && (
          <div role="alert" className="rounded-xl bg-peligro-suave px-4 py-3 text-sm text-peligro">{estado.error}</div>
        )}

        <Paso numero={1} titulo="Tus datos">
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo nombre="nombre" etiqueta="Nombre" error={err("nombre")} defecto={previo.nombre} auto="given-name" requerido />
            <Campo nombre="apellido" etiqueta="Apellido" error={err("apellido")} defecto={previo.apellido} auto="family-name" />
            <Campo nombre="email" etiqueta="Email" tipo="email" error={err("email")} defecto={previo.email} auto="email" requerido ayuda="Te enviamos la confirmación y el seguimiento." />
            <Campo nombre="telefono" etiqueta="Teléfono / WhatsApp" tipo="tel" error={err("telefono")} defecto={previo.telefono} auto="tel" requerido />
            <Campo nombre="documento" etiqueta="DNI (opcional)" error={err("documento")} defecto={previo.documento} ayuda="Lo pide el correo para algunos envíos." />
          </div>
        </Paso>

        <Paso numero={2} titulo="Entrega">
          <fieldset className="space-y-3">
            <legend className="sr-only">Forma de entrega</legend>
            {entregas.map((e) => {
              const gratis = e.tipo === "envio" && e.gratis_desde !== null && carrito.subtotal - carrito.descuento >= e.gratis_desde;
              return (
                <Opcion key={e.codigo} nombre="metodo_entrega" valor={e.codigo} marcado={entrega === e.codigo} alElegir={() => {
                  setEntrega(e.codigo);
                  if (e.tipo !== "retiro") setPago((actual) => (pagos.find((p) => p.codigo === actual)?.solo_retiro ? (pagos.find((p) => !p.solo_retiro)?.codigo ?? "") : actual));
                }}>
                  <div className="flex flex-1 items-start justify-between gap-3">
                    <div>
                      <p className="font-medium">{e.nombre}</p>
                      {e.descripcion && <p className="text-sm text-tinta-suave">{e.descripcion}</p>}
                      {e.tiempo_estimado && <p className="text-sm text-tinta-suave">{e.tiempo_estimado}</p>}
                      {e.tipo === "envio" && e.gratis_desde !== null && !gratis && (
                        <p className="text-sm text-salvia">Gratis desde {moneda(e.gratis_desde)}</p>
                      )}
                    </div>
                    <p className="shrink-0 text-sm font-medium">{e.tipo === "retiro" || e.costo === 0 || gratis ? "Sin cargo" : moneda(e.costo)}</p>
                  </div>
                </Opcion>
              );
            })}
          </fieldset>
          <input type="hidden" name="tipo_entrega" value={metodoEntrega?.tipo ?? "retiro"} />

          {metodoEntrega?.tipo === "retiro" && metodoEntrega.direccion_retiro && (
            <p className="mt-4 flex items-start gap-2 rounded-xl bg-superficie-2 px-4 py-3 text-sm">
              <Icono nombre="ubicacion" tamano={18} className="mt-0.5 shrink-0" /> {metodoEntrega.direccion_retiro}
            </p>
          )}

          {metodoEntrega?.tipo === "envio" && (
            <div className="mt-6 space-y-4">
              {direcciones.length > 0 && (
                <fieldset className="space-y-2">
                  <legend className="rotulo">Dirección de entrega</legend>
                  {direcciones.map((d) => (
                    <Opcion key={d.id} nombre="direccion_id" valor={d.id!} marcado={direccionId === d.id} alElegir={() => setDireccionId(d.id!)}>
                      <p className="text-sm"><span className="font-medium">{d.alias ?? "Dirección"}</span> · {d.calle} {d.numero}{d.piso_depto ? ` ${d.piso_depto}` : ""}, {d.ciudad}, {d.provincia} ({d.codigo_postal})</p>
                    </Opcion>
                  ))}
                  <Opcion nombre="direccion_id" valor="" marcado={direccionId === ""} alElegir={() => setDireccionId("")}>
                    <p className="text-sm font-medium">Usar otra dirección</p>
                  </Opcion>
                </fieldset>
              )}
              {(direcciones.length === 0 || direccionId === "") && (
                <div className="grid gap-4 sm:grid-cols-6">
                  <div className="sm:col-span-4"><Campo nombre="calle" etiqueta="Calle" error={err("calle")} auto="address-line1" requerido /></div>
                  <div className="sm:col-span-2"><Campo nombre="numero" etiqueta="Número" error={err("numero")} requerido /></div>
                  <div className="sm:col-span-2"><Campo nombre="piso_depto" etiqueta="Piso / Depto" error={err("piso_depto")} auto="address-line2" /></div>
                  <div className="sm:col-span-4"><Campo nombre="ciudad" etiqueta="Ciudad / Localidad" error={err("ciudad")} auto="address-level2" requerido /></div>
                  <div className="sm:col-span-3">
                    <label htmlFor="provincia" className="rotulo">Provincia <span className="text-peligro">*</span></label>
                    <select id="provincia" name="provincia" className="campo" defaultValue="" aria-invalid={!!err("provincia")} autoComplete="address-level1">
                      <option value="" disabled>Elegí una provincia</option>
                      {PROVINCIAS.map((p) => <option key={p}>{p}</option>)}
                    </select>
                    {err("provincia") && <p className="error-campo">{err("provincia")}</p>}
                  </div>
                  <div className="sm:col-span-3"><Campo nombre="codigo_postal" etiqueta="Código postal" error={err("codigo_postal")} auto="postal-code" requerido /></div>
                  <div className="sm:col-span-6"><Campo nombre="referencias" etiqueta="Referencias (opcional)" error={err("referencias")} ayuda="Entre calles, timbre, horario en que hay alguien." /></div>
                </div>
              )}
            </div>
          )}
        </Paso>

        <Paso numero={3} titulo="Pago">
          <fieldset className="space-y-3">
            <legend className="sr-only">Medio de pago</legend>
            {pagosValidos.map((p) => (
              <Opcion key={p.codigo} nombre="metodo_pago" valor={p.codigo} marcado={pagoElegido?.codigo === p.codigo} alElegir={() => setPago(p.codigo)}>
                <div className="flex flex-1 items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{p.nombre}</p>
                    {p.descripcion && <p className="text-sm text-tinta-suave">{p.descripcion}</p>}
                  </div>
                  {p.recargo_porcentaje !== 0 && (
                    <p className={`shrink-0 text-sm font-medium ${p.recargo_porcentaje < 0 ? "text-exito" : ""}`}>
                      {p.recargo_porcentaje < 0 ? `${p.recargo_porcentaje}%` : `+${p.recargo_porcentaje}%`}
                    </p>
                  )}
                </div>
              </Opcion>
            ))}
          </fieldset>
          {pagosValidos.length === 0 && <p className="text-sm text-peligro">No hay medios de pago para esta forma de entrega.</p>}
        </Paso>

        <Paso numero={4} titulo="Algo más">
          <label htmlFor="notas" className="rotulo">Notas para el taller (opcional)</label>
          <textarea id="notas" name="notas" maxLength={1000} className="campo" placeholder="Es para regalo, horario de entrega, detalles de la personalización…" />
          <label className="mt-4 flex items-start gap-3 text-sm">
            <input type="checkbox" name="acepta_novedades" className="mt-1 accent-[var(--salvia)]" />
            Quiero recibir novedades y promociones por email.
          </label>
        </Paso>
      </div>

      <aside className="lg:sticky lg:top-28 lg:self-start">
        <div className="tarjeta space-y-4 p-6">
          <h2 className="font-display text-2xl">Tu pedido</h2>
          <ul className="max-h-72 space-y-3 overflow-y-auto pr-1 text-sm">
            {carrito.items.map((i) => (
              <li key={i.id} className="flex justify-between gap-3">
                <span className="min-w-0">
                  <span className="block truncate">{i.cantidad} × {i.producto}</span>
                  {i.variante && <span className="block text-xs text-tinta-suave">{i.variante}</span>}
                </span>
                <span className="shrink-0 tabular-nums">{moneda(i.subtotal)}</span>
              </li>
            ))}
          </ul>
          <dl className="space-y-2 border-t border-linea pt-4 text-sm">
            <Fila etiqueta="Subtotal" valor={moneda(carrito.subtotal)} />
            {carrito.descuento > 0 && <Fila etiqueta={`Cupón ${carrito.cupon?.codigo ?? ""}`} valor={`−${moneda(carrito.descuento)}`} clase="text-exito" />}
            {totales.recargo !== 0 && <Fila etiqueta={totales.recargo < 0 ? "Descuento por medio de pago" : "Recargo por medio de pago"} valor={`${totales.recargo < 0 ? "−" : "+"}${moneda(Math.abs(totales.recargo))}`} clase={totales.recargo < 0 ? "text-exito" : ""} />}
            <Fila etiqueta="Envío" valor={metodoEntrega?.tipo === "envio" ? (totales.envio ? moneda(totales.envio) : "Sin cargo") : "Retiro"} />
            <div className="flex justify-between border-t border-linea pt-3 text-lg font-medium"><dt>Total</dt><dd className="tabular-nums">{moneda(totales.total)}</dd></div>
          </dl>
          <BotonEnviar className="btn btn-primario h-12 w-full text-base" enviando="Confirmando pedido…" disabled={!pagoElegido || !metodoEntrega}>
            Confirmar pedido
          </BotonEnviar>
          <p className="text-xs text-tinta-suave">
            Al confirmar aceptás los <Link href="/terminos" className="underline">términos</Link> y la <Link href="/privacidad" className="underline">política de privacidad</Link>. El total final lo calcula nuestro sistema con los precios vigentes.
          </p>
        </div>
      </aside>
    </Formulario>
  );
}

function Paso({ numero, titulo, children }: { numero: number; titulo: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={`paso-${numero}`}>
      <h2 id={`paso-${numero}`} className="mb-5 flex items-center gap-3 font-display text-2xl">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-salvia text-sm text-sobre-salvia">{numero}</span>
        {titulo}
      </h2>
      {children}
    </section>
  );
}

function Campo({ nombre, etiqueta, tipo = "text", error, defecto, auto, requerido, ayuda }: {
  nombre: string; etiqueta: string; tipo?: string; error?: string; defecto?: string | null; auto?: string; requerido?: boolean; ayuda?: string;
}) {
  return (
    <div>
      <label htmlFor={nombre} className="rotulo">{etiqueta} {requerido && <span className="text-peligro">*</span>}</label>
      <input id={nombre} name={nombre} type={tipo} defaultValue={defecto ?? undefined} autoComplete={auto} className="campo"
        aria-invalid={!!error} aria-describedby={error ? `${nombre}-error` : ayuda ? `${nombre}-ayuda` : undefined} required={requerido} />
      {error ? <p id={`${nombre}-error`} className="error-campo">{error}</p> : ayuda ? <p id={`${nombre}-ayuda`} className="ayuda">{ayuda}</p> : null}
    </div>
  );
}

function Opcion({ nombre, valor, marcado, alElegir, children }: { nombre: string; valor: string; marcado: boolean; alElegir: () => void; children: React.ReactNode }) {
  return (
    <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${marcado ? "border-salvia bg-salvia-suave/50" : "border-linea bg-superficie hover:border-tinta/30"}`}>
      <input type="radio" name={nombre} value={valor} checked={marcado} onChange={alElegir} className="mt-1 accent-[var(--salvia)]" />
      {children}
    </label>
  );
}

function Fila({ etiqueta, valor, clase = "" }: { etiqueta: string; valor: string; clase?: string }) {
  return (
    <div className={`flex justify-between gap-3 ${clase}`}>
      <dt className={clase ? "" : "text-tinta-suave"}>{etiqueta}</dt>
      <dd className="tabular-nums">{valor}</dd>
    </div>
  );
}
