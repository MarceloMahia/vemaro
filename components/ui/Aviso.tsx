import { Icono } from "./Icono";

const ESTILOS = {
  info: { clase: "bg-info-suave text-info", icono: "info" },
  exito: { clase: "bg-exito-suave text-exito", icono: "ok" },
  aviso: { clase: "bg-aviso-suave text-aviso", icono: "alerta" },
  error: { clase: "bg-peligro-suave text-peligro", icono: "alerta" },
} as const;

export function Aviso({
  tipo = "info",
  children,
  className = "",
}: {
  tipo?: keyof typeof ESTILOS;
  children: React.ReactNode;
  className?: string;
}) {
  const e = ESTILOS[tipo];
  return (
    <div
      role={tipo === "error" ? "alert" : "status"}
      className={`flex items-start gap-2.5 rounded-xl px-4 py-3 text-sm ${e.clase} ${className}`}
    >
      <Icono nombre={e.icono} tamano={18} className="mt-0.5 shrink-0" />
      <div className="min-w-0 [&_a]:underline">{children}</div>
    </div>
  );
}
