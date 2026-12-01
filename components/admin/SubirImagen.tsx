"use client";

import { useRef, useState } from "react";
import { Icono } from "@/components/ui/Icono";

export type ImagenSubida = { url: string; ruta: string; ancho: number; alto: number };

/** Sube uno o varios archivos a /api/admin/imagenes y devuelve las URL públicas. */
export async function subirArchivo(archivo: File, carpeta: string): Promise<ImagenSubida> {
  const fd = new FormData();
  fd.append("archivo", archivo);
  fd.append("carpeta", carpeta);
  const r = await fetch("/api/admin/imagenes", { method: "POST", body: fd });
  const json = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(json.error ?? "No pudimos subir la imagen.");
  return json as ImagenSubida;
}

/** Selector de imagen única (categorías, contenido, marca) con vista previa y opción de quitar. */
export function CampoImagen({ nombre, valor, carpeta, etiqueta, ayuda }: { nombre: string; valor?: string | null; carpeta: string; etiqueta: string; ayuda?: string }) {
  const [url, setUrl] = useState(valor ?? "");
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const entrada = useRef<HTMLInputElement>(null);
  return (
    <div>
      <span className="rotulo">{etiqueta}</span>
      <input type="hidden" name={nombre} value={url} />
      <div className="flex items-center gap-4">
        <div className="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-linea bg-superficie-2">
          {url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={url} alt="" className="h-full w-full object-cover" />
          ) : (
            <Icono nombre="foto" className="text-tinta-suave" />
          )}
        </div>
        <div className="flex flex-col gap-2">
          <button type="button" className="btn btn-secundario btn-chico" disabled={subiendo} onClick={() => entrada.current?.click()}>
            <Icono nombre="subir" tamano={16} /> {subiendo ? "Subiendo…" : url ? "Cambiar" : "Subir imagen"}
          </button>
          {url && <button type="button" className="text-left text-sm text-peligro hover:underline" onClick={() => setUrl("")}>Quitar</button>}
        </div>
        <input
          ref={entrada}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          className="sr-only"
          aria-label={etiqueta}
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            setSubiendo(true);
            setError(null);
            try {
              setUrl((await subirArchivo(f, carpeta)).url);
            } catch (err) {
              setError((err as Error).message);
            } finally {
              setSubiendo(false);
            }
          }}
        />
      </div>
      {error ? <p className="error-campo" role="alert">{error}</p> : ayuda ? <p className="ayuda">{ayuda}</p> : null}
    </div>
  );
}
