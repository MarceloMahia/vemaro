import { Icono } from "@/components/ui/Icono";

const PASOS = ["Carrito", "Datos y pago", "Confirmación"] as const;

/**
 * Progreso de la compra (estructura de los «Stepper» de 21st.dev, hecho con HTML y CSS, sin JavaScript):
 * dónde está la persona y cuánto le falta. Pasos completos con tilde, el actual resaltado.
 */
export function ProgresoCompra({ paso }: { paso: 1 | 2 | 3 }) {
  return (
    <nav aria-label="Progreso de la compra" className="mb-8">
      <ol className="flex items-center gap-2 text-sm sm:gap-3">
        {PASOS.map((nombre, i) => {
          const numero = i + 1;
          const hecho = numero < paso;
          const actual = numero === paso;
          return (
            <li key={nombre} className={`flex items-center gap-2 sm:gap-3 ${i < PASOS.length - 1 ? "flex-1" : ""}`} aria-current={actual ? "step" : undefined}>
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-sm font-medium transition-colors ${
                  hecho ? "border-salvia bg-salvia text-sobre-salvia" : actual ? "border-salvia bg-salvia-suave text-tinta ring-4 ring-salvia-suave/60" : "border-linea bg-superficie text-tinta-suave"
                }`}
              >
                {hecho ? <Icono nombre="check" tamano={16} titulo="Completo" /> : numero}
              </span>
              <span className={`whitespace-nowrap ${actual ? "font-medium text-tinta" : "text-tinta-suave"} ${actual ? "" : "sr-only sm:not-sr-only"}`}>{nombre}</span>
              {i < PASOS.length - 1 && <span className={`h-px flex-1 ${hecho ? "bg-salvia" : "bg-linea"}`} aria-hidden="true" />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
