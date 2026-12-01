import Image from "next/image";
import Link from "next/link";

/** Logo configurable: imagen subida en Configuración o, si no hay, la marca tipográfica (como la etiqueta del frasco). */
export function Logo({ nombre, logoUrl, className = "" }: { nombre: string; logoUrl: string | null; className?: string }) {
  return (
    <Link href="/" className={`inline-flex items-center gap-2 ${className}`} aria-label={`${nombre}, ir al inicio`}>
      {logoUrl ? (
        <span className="relative block h-10 w-32">
          <Image src={logoUrl} alt={nombre} fill sizes="128px" className="object-contain object-left" preload />
        </span>
      ) : (
        <span className="font-display text-[1.6rem] leading-none font-medium tracking-[0.28em] uppercase">{nombre}</span>
      )}
    </Link>
  );
}
