"use client";

import { useSyncExternalStore } from "react";
import { Icono } from "@/components/ui/Icono";

function temaActual(): "noche" | "dia" {
  const forzado = document.documentElement.dataset.tema;
  if (forzado === "noche" || forzado === "dia") return forzado;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "noche" : "dia";
}

function suscribir(avisar: () => void) {
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  const obs = new MutationObserver(avisar);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-tema"] });
  mq.addEventListener("change", avisar);
  return () => {
    obs.disconnect();
    mq.removeEventListener("change", avisar);
  };
}

/** «Modo noche» de la tienda (funcionalidad del sitio anterior, corregida: un solo manejador y sin parpadeo). */
export function SelectorTema() {
  const tema = useSyncExternalStore(suscribir, temaActual, () => "dia" as const);
  const siguiente = tema === "noche" ? "dia" : "noche";
  return (
    <button
      type="button"
      className="btn btn-fantasma btn-icono"
      aria-label={tema === "noche" ? "Usar modo día" : "Usar modo noche"}
      title={tema === "noche" ? "Modo día" : "Modo noche"}
      onClick={() => {
        document.documentElement.dataset.tema = siguiente;
        try {
          localStorage.setItem("tema", siguiente);
        } catch {
          /* almacenamiento bloqueado: el cambio vale para esta visita */
        }
      }}
    >
      <Icono nombre={tema === "noche" ? "sol" : "luna"} />
    </button>
  );
}
