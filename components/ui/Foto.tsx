import Image from "next/image";
import { Icono } from "./Icono";

/**
 * Imagen optimizada (next/image: tamaños responsivos, AVIF/WebP, carga diferida).
 * Sin imagen muestra un marcador con la identidad de la tienda en lugar de un hueco.
 */
export function Foto({
  src,
  alt,
  sizes,
  className = "",
  prioridad = false,
  ajuste = "cover",
}: {
  src: string | null | undefined;
  alt: string;
  sizes: string;
  className?: string;
  prioridad?: boolean;
  ajuste?: "cover" | "contain";
}) {
  if (!src) {
    return (
      <div
        className={`flex h-full w-full items-center justify-center bg-superficie-2 text-tinta-suave/60 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Icono nombre="vela" tamano={40} trazo={1.2} />
      </div>
    );
  }
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      preload={prioridad}
      loading={prioridad ? "eager" : "lazy"}
      quality={85}
      className={`${ajuste === "cover" ? "object-cover" : "object-contain"} ${className}`}
    />
  );
}
