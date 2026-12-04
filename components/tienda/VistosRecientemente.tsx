"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { leerVistos } from "@/lib/vistos";

const FilaVistos = dynamic(() => import("./FilaVistos").then((m) => m.FilaVistos), { ssr: false });

const sinSuscripcion = () => () => {};

/**
 * «Vistos recientemente» liviano: si este navegador no vio productos no carga nada; si vio, la fila (y sus datos)
 * se descargan recién cuando la sección está por entrar en pantalla.
 */
export function VistosRecientemente({ excluir }: { excluir?: string }) {
  const clave = useSyncExternalStore(
    sinSuscripcion,
    () => leerVistos().filter((s) => s !== excluir).slice(0, 8).join(","),
    () => "",
  );
  const marca = useRef<HTMLDivElement>(null);
  const [cerca, setCerca] = useState(false);

  useEffect(() => {
    const el = marca.current;
    if (!el || !clave) return;
    const obs = new IntersectionObserver(([e]) => e.isIntersecting && setCerca(true), { rootMargin: "600px 0px" });
    obs.observe(el);
    return () => obs.disconnect();
  }, [clave]);

  if (!clave) return null;
  return <div ref={marca}>{cerca && <FilaVistos slugs={clave.split(",")} />}</div>;
}
