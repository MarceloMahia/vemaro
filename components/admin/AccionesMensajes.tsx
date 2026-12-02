"use client";

import { borrarMensaje, cambiarSuscriptor, marcarMensaje } from "@/app/admin/clientes/acciones";
import { Icono } from "@/components/ui/Icono";
import { BotonAccion } from "./BotonAccion";

export function AccionesMensaje({ id, leido, email, asunto }: { id: string; leido: boolean; email: string; asunto: string | null }) {
  return (
    <div className="flex flex-wrap gap-2">
      <a href={`mailto:${email}?subject=${encodeURIComponent(`Re: ${asunto ?? "Tu consulta"}`)}`} className="btn btn-secundario btn-chico"><Icono nombre="email" tamano={15} /> Responder</a>
      <BotonAccion accion={() => marcarMensaje(id, !leido)}>{leido ? "Marcar sin leer" : "Marcar leído"}</BotonAccion>
      <BotonAccion accion={() => borrarMensaje(id)} confirmar="¿Borrar este mensaje?" textoConfirmar="Borrar" peligroso className="btn btn-fantasma btn-chico text-peligro">Borrar</BotonAccion>
    </div>
  );
}

export function AccionesSuscriptor({ id, activo }: { id: string; activo: boolean }) {
  return (
    <div className="flex justify-end gap-1">
      <BotonAccion accion={() => cambiarSuscriptor(id, !activo)} className="btn btn-fantasma btn-chico">{activo ? "Dar de baja" : "Reactivar"}</BotonAccion>
      <BotonAccion accion={() => cambiarSuscriptor(id, null)} confirmar="¿Eliminar este email de la lista?" textoConfirmar="Eliminar" peligroso className="btn btn-fantasma btn-icono text-tinta-suave hover:text-peligro" titulo="Eliminar"><Icono nombre="borrar" tamano={16} /></BotonAccion>
    </div>
  );
}
