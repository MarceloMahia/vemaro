import Image from "next/image";
import Link from "next/link";
import { LOGO_MARCA } from "./Adornos";

/**
 * Logo de la tienda. Si se subió uno en Configuración se usa ese; si no, el sello circular de la marca
 * (public/marca/logo.png) acompañado del nombre, que se lee bien aunque el sello sea chico.
 */
export function Logo({
  nombre,
  logoUrl,
  className = "",
  tamano = "normal",
}: {
  nombre: string;
  logoUrl: string | null;
  className?: string;
  tamano?: "normal" | "grande";
}) {
  const grande = tamano === "grande";
  return (
    <Link href="/" className={`group inline-flex items-center gap-2.5 ${className}`} aria-label={`${nombre}, ir al inicio`}>
      {logoUrl ? (
        <span className={`relative block ${grande ? "h-14 w-44" : "h-10 w-32"}`}>
          <Image src={logoUrl} alt={nombre} fill sizes={grande ? "176px" : "128px"} className="object-contain object-left" preload={!grande} />
        </span>
      ) : (
        <>
          <Image
            src={LOGO_MARCA}
            alt=""
            width={grande ? 64 : 40}
            height={grande ? 64 : 40}
            sizes={grande ? "64px" : "40px"}
            preload={!grande}
            className={`${grande ? "h-16 w-16" : "h-9 w-9 lg:h-10 lg:w-10"} shrink-0 rounded-full shadow-suave ring-1 ring-linea transition duration-500 group-hover:-rotate-12`}
          />
          <span className={`font-display leading-none font-medium tracking-[0.22em] uppercase ${grande ? "text-[1.7rem]" : "text-[1.3rem] lg:text-[1.45rem]"}`}>
            {nombre}
          </span>
        </>
      )}
    </Link>
  );
}
