"use client";

import { useActionState, useState } from "react";
import { cambiarEstadoPedido, guardarEnvio, guardarNotasPedido } from "@/app/admin/pedidos/acciones";
import { BotonEnviar } from "@/components/ui/BotonEnviar";
import { ESTADOS_PEDIDO, type EstadoPedido } from "@/lib/formato";
import type { EstadoAccion } from "@/lib/tipos";
import { Formulario } from "@/components/ui/Formulario";

function Mensaje({ estado }: { estado: EstadoAccion }) {
  if (estado.error) return <p role="alert" className="text-sm text-peligro">{estado.error}</p>;
  if (estado.ok) return <p role="status" className="text-sm text-exito">{estado.mensaje}</p>;
  return null;
}

const AYUDA: Partial<Record<EstadoPedido, string>> = {
  pago_confirmado: "Marca el pago como recibido.",
  en_preparacion: "Avisás que empezaste a prepararlo.",
  listo_para_retirar: "El cliente ya puede retirarlo.",
  enviado: "Cargá el código de seguimiento abajo.",
  entregado: "Si el pago estaba pendiente (contra entrega), se marca como cobrado.",
  cancelado: "Devuelve el stock y libera el cupón. Indicá el motivo.",
};

export function CambiarEstado({ id, siguientes }: { id: string; siguientes: EstadoPedido[] }) {
  const [estado, accion] = useActionState<EstadoAccion, FormData>(cambiarEstadoPedido, {});
  const [elegido, setElegido] = useState<EstadoPedido | "">(siguientes.find((s) => s !== "cancelado") ?? "");
  if (siguientes.length === 0) return <div className="space-y-1"><Mensaje estado={estado} /><p className="text-sm text-tinta-suave">Este pedido ya está cerrado.</p></div>;
  return (
    <Formulario accion={accion} className="space-y-3">
      <input type="hidden" name="id" value={id} />
      <fieldset className="space-y-2">
        <legend className="sr-only">Nuevo estado</legend>
        {siguientes.map((s) => (
          <label key={s} className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm ${elegido === s ? (s === "cancelado" ? "border-peligro bg-peligro-suave/40" : "border-salvia bg-salvia-suave/50") : "border-linea"}`}>
            <input type="radio" name="estado" value={s} checked={elegido === s} onChange={() => setElegido(s)} className="mt-0.5 accent-[var(--salvia)]" />
            <span><span className="font-medium">{ESTADOS_PEDIDO[s].nombre}</span>{AYUDA[s] && <span className="block text-xs text-tinta-suave">{AYUDA[s]}</span>}</span>
          </label>
        ))}
      </fieldset>
      <label className="block">
        <span className="rotulo">Nota {elegido === "cancelado" ? <span className="text-peligro">*</span> : "(opcional, queda en el historial)"}</span>
        <input name="nota" className="campo" maxLength={1000} required={elegido === "cancelado"} />
      </label>
      <BotonEnviar className={`btn w-full ${elegido === "cancelado" ? "btn-peligro" : "btn-primario"}`} enviando="Actualizando…" disabled={!elegido}>
        {elegido ? `Pasar a «${ESTADOS_PEDIDO[elegido].nombre}»` : "Elegí un estado"}
      </BotonEnviar>
      <Mensaje estado={estado} />
    </Formulario>
  );
}

export function NotasInternas({ id, notas }: { id: string; notas: string | null }) {
  const [estado, accion] = useActionState<EstadoAccion, FormData>(guardarNotasPedido, {});
  return (
    <Formulario accion={accion} className="space-y-2">
      <input type="hidden" name="id" value={id} />
      <label htmlFor="notas_internas" className="sr-only">Notas internas</label>
      <textarea id="notas_internas" name="notas_internas" defaultValue={notas ?? ""} maxLength={2000} className="campo min-h-24 text-sm" placeholder="Solo las ve el equipo." />
      <div className="flex items-center justify-between gap-2"><Mensaje estado={estado} /><BotonEnviar className="btn btn-secundario btn-chico ml-auto">Guardar notas</BotonEnviar></div>
    </Formulario>
  );
}

export function DatosEnvio({ id, envio }: { id: string; envio: { transportista: string | null; codigo_seguimiento: string | null; url_seguimiento: string | null } }) {
  const [estado, accion] = useActionState<EstadoAccion, FormData>(guardarEnvio, {});
  const err = (c: string) => estado.errores?.[c]?.[0];
  return (
    <Formulario accion={accion} className="space-y-3 text-sm">
      <input type="hidden" name="id" value={id} />
      <label className="block"><span className="rotulo">Transportista</span><input name="transportista" defaultValue={envio.transportista ?? ""} className="campo" placeholder="Correo Argentino, Andreani, moto…" /></label>
      <label className="block"><span className="rotulo">Código de seguimiento</span><input name="codigo_seguimiento" defaultValue={envio.codigo_seguimiento ?? ""} className="campo" /></label>
      <label className="block"><span className="rotulo">Enlace de seguimiento</span><input name="url_seguimiento" defaultValue={envio.url_seguimiento ?? ""} className="campo" placeholder="https://…" aria-invalid={!!err("url_seguimiento")} />{err("url_seguimiento") && <span className="error-campo block">{err("url_seguimiento")}</span>}</label>
      <div className="flex items-center justify-between gap-2"><Mensaje estado={estado} /><BotonEnviar className="btn btn-secundario btn-chico ml-auto">Guardar envío</BotonEnviar></div>
    </Formulario>
  );
}
