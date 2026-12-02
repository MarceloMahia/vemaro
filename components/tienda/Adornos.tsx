import Image from "next/image";

/**
 * Adornos de la marca (D-17): ramitas de olivo, brillos, vela que titila y el sello giratorio con el logo.
 * Son decorativos: van ocultos para lectores de pantalla y se quedan quietos con «reducir movimiento».
 */

export const LOGO_MARCA = "/marca/logo.png";

/** Ramita de olivo: hojas alargadas sobre un tallo curvo y dos aceitunas. */
export function Ramita({ className = "" }: { className?: string }) {
  const hojas: [number, number, number, number][] = [
    // x, y, ángulo, escala
    [16, 27, -150, 0.9], [22, 30, 40, 0.85], [38, 22, -140, 1], [45, 27, 35, 0.95],
    [61, 17, -135, 1.05], [69, 21, 30, 1], [85, 12, -130, 0.95], [92, 15, 25, 0.9], [106, 9, -15, 0.85],
  ];
  return (
    <svg viewBox="0 0 124 40" fill="none" className={className} aria-hidden="true" focusable="false">
      <path d="M4 33 C 34 27, 70 20, 118 8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
      {hojas.map(([x, y, a, s], i) => (
        <path
          key={i}
          d="M0 0 C 6 -4.6, 15 -4.6, 21 0 C 15 4.6, 6 4.6, 0 0 Z"
          fill="currentColor"
          opacity={i % 2 ? 0.62 : 0.85}
          transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`}
        />
      ))}
      <circle cx="52" cy="29" r="3.2" fill="currentColor" opacity="0.95" />
      <circle cx="78" cy="23.5" r="2.8" fill="currentColor" opacity="0.75" />
    </svg>
  );
}

/** Brillo de cuatro puntas (el ✨ de la bio). */
export function Brillo({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <path d="M12 0 C 13 7.5, 16.5 11, 24 12 C 16.5 13, 13 16.5, 12 24 C 11 16.5, 7.5 13, 0 12 C 7.5 11, 11 7.5, 12 0 Z" fill="currentColor" />
    </svg>
  );
}

/** Vela con llama que titila: se usa cuando falta una foto y en la página 404. */
export function VelaIlustrada({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 64" className={className} aria-hidden="true" focusable="false">
      <ellipse cx="24" cy="58" rx="15" ry="3" fill="currentColor" opacity="0.12" />
      <path className="llama" d="M24 6 C 28.5 12, 30.5 16, 30.5 20 a 6.5 6.5 0 0 1 -13 0 C 17.5 16, 19.5 12, 24 6 Z" fill="var(--arcilla)" opacity="0.9" />
      <path className="llama" d="M24 13 C 26 16, 27 18, 27 20.5 a 3 3 0 0 1 -6 0 C 21 18, 22 16, 24 13 Z" fill="#f6d79b" />
      <path d="M24 26 v4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <rect x="13" y="30" width="22" height="27" rx="4" fill="currentColor" opacity="0.85" />
      <path d="M13 36 q 5.5 3, 11 0 t 11 0" stroke="var(--fondo)" strokeWidth="1.3" fill="none" opacity="0.5" />
    </svg>
  );
}

/**
 * Sello de la marca: el logo en el centro y un aro con las frases de la bio que gira lento.
 * `frase` se repite a lo largo del aro.
 */
export function SelloMarca({
  frase = "TIENDA VEMARO · REGALOS · SOUVENIRS · DECOHOME · ",
  className = "",
  logo = LOGO_MARCA,
  tamanoLogo = 96,
  id = "sello",
}: {
  frase?: string;
  className?: string;
  logo?: string;
  tamanoLogo?: number;
  id?: string;
}) {
  return (
    <div className={className} aria-hidden="true">
      <div className="relative aspect-square">
      <svg viewBox="0 0 200 200" className="girar absolute inset-0 h-full w-full text-salvia">
        <defs>
          <path id={`aro-${id}`} d="M100,100 m-80,0 a80,80 0 1,1 160,0 a80,80 0 1,1 -160,0" />
        </defs>
        <circle cx="100" cy="100" r="98" fill="var(--superficie)" />
        <circle cx="100" cy="100" r="97" fill="none" stroke="currentColor" strokeOpacity="0.25" />
        <text fontSize="13.5" letterSpacing="3" fill="currentColor" fontFamily="var(--font-sans)" fontWeight="500">
          <textPath href={`#aro-${id}`} textLength="498" lengthAdjust="spacing">{frase}</textPath>
        </text>
      </svg>
      <span className="absolute inset-[24%] overflow-hidden rounded-full shadow-suave ring-2 ring-superficie">
        <Image src={logo} alt="" width={tamanoLogo} height={tamanoLogo} sizes={`${tamanoLogo}px`} className="h-full w-full object-cover" />
      </span>
      </div>
    </div>
  );
}

/** Cinta con las frases de la marca que se desplaza de costado (se pausa al pasar el mouse). */
export function Cinta({ frases }: { frases: string[] }) {
  if (!frases.length) return null;
  // La pista se arma con dos mitades iguales: al llegar a la mitad, el ciclo vuelve a empezar sin salto.
  const mitad = frases.length < 6 ? [...frases, ...frases] : frases;
  const tira = (
    <div className="flex shrink-0 items-center">
      {mitad.map((f, i) => (
        <span key={i} className="flex items-center gap-6 pr-6 whitespace-nowrap">
          <Brillo className="h-3.5 w-3.5 text-arcilla" />
          <span className="font-display text-xl italic sm:text-2xl">{f}</span>
        </span>
      ))}
    </div>
  );
  return (
    <section aria-label="Lo que hacemos" className="cinta encastre overflow-hidden border-y border-linea bg-superficie py-4">
      <p className="sr-only">{frases.join(" · ")}</p>
      <div className="cinta-pista" aria-hidden="true">
        {tira}
        {tira}
      </div>
    </section>
  );
}
