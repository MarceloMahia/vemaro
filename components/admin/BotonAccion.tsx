"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Icono } from "@/components/ui/Icono";

type Resultado = { ok?: boolean; error?: string; id?: string };

/**
 * Ejecuta una Server Action con confirmación opcional (modal accesible), estado de espera y aviso de error.
 * Tras el éxito refresca la página o navega a `irA` (puede usar el id devuelto).
 */
export function BotonAccion({
  accion,
  children,
  className = "btn btn-secundario btn-chico",
  confirmar,
  textoConfirmar = "Confirmar",
  peligroso = false,
  irA,
  titulo,
}: {
  accion: () => Promise<Resultado>;
  children: React.ReactNode;
  className?: string;
  confirmar?: string;
  textoConfirmar?: string;
  peligroso?: boolean;
  irA?: (r: Resultado) => string;
  titulo?: string;
}) {
  const router = useRouter();
  const [pendiente, iniciar] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const dialogo = useRef<HTMLDialogElement>(null);

  const ejecutar = () =>
    iniciar(async () => {
      setError(null);
      const r = await accion();
      dialogo.current?.close();
      if (r.ok === false || r.error) {
        setError(r.error ?? "No se pudo completar la acción.");
        return;
      }
      if (irA) router.push(irA(r));
      else router.refresh();
    });

  return (
    <>
      <button type="button" className={className} disabled={pendiente} aria-busy={pendiente} title={titulo} aria-label={titulo}
        onClick={() => (confirmar ? dialogo.current?.showModal() : ejecutar())}>
        {children}
      </button>
      {confirmar && (
        <dialog ref={dialogo} className="m-auto w-[min(26rem,92vw)] rounded-2xl border border-linea bg-superficie p-0 text-tinta shadow-fuerte backdrop:bg-black/40" aria-label="Confirmación">
          <div className="p-6">
            <div className="flex items-start gap-3">
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${peligroso ? "bg-peligro-suave text-peligro" : "bg-aviso-suave text-aviso"}`}>
                <Icono nombre="alerta" />
              </span>
              <p className="pt-2 text-sm">{confirmar}</p>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" className="btn btn-fantasma btn-chico" onClick={() => dialogo.current?.close()}>Cancelar</button>
              <button type="button" className={`btn btn-chico ${peligroso ? "btn-peligro" : "btn-primario"}`} disabled={pendiente} onClick={ejecutar}>
                {pendiente ? "Procesando…" : textoConfirmar}
              </button>
            </div>
          </div>
        </dialog>
      )}
      {error && (
        <span role="alert" className="fixed right-4 bottom-4 z-50 flex max-w-sm items-start gap-2 rounded-xl bg-peligro px-4 py-3 text-sm text-white shadow-fuerte">
          <Icono nombre="alerta" tamano={18} className="mt-0.5 shrink-0" />
          <span className="flex-1">{error}</span>
          <button type="button" onClick={() => setError(null)} aria-label="Cerrar aviso"><Icono nombre="cerrar" tamano={16} /></button>
        </span>
      )}
    </>
  );
}
