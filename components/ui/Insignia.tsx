import type { Tono } from "@/lib/formato";

const TONOS: Record<Tono, string> = {
  verde: "bg-exito-suave text-exito",
  ambar: "bg-aviso-suave text-aviso",
  rojo: "bg-peligro-suave text-peligro",
  azul: "bg-info-suave text-info",
  gris: "bg-superficie-2 text-tinta-suave",
  salvia: "bg-salvia-suave text-salvia-fuerte",
  arcilla: "bg-arcilla-suave text-arcilla-texto",
};

export function Insignia({ tono = "gris", children, className = "" }: { tono?: Tono; children: React.ReactNode; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${TONOS[tono]} ${className}`}
    >
      {children}
    </span>
  );
}
