import Image from "next/image";
import { VelaIlustrada } from "@/components/tienda/Adornos";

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
    // Sin foto: una vela que titila sobre un degradé de la marca (si la imagen era decorativa, se oculta)
    return (
      <div
        className={`flex h-full w-full items-center justify-center bg-gradient-to-b from-salvia-suave to-superficie-2 text-salvia ${className}`}
        {...(alt ? { role: "img", "aria-label": alt } : { "aria-hidden": true })}
      >
        <VelaIlustrada className="h-16 w-12 opacity-70" />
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
