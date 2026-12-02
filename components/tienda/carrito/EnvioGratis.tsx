import { Icono } from "@/components/ui/Icono";
import { moneda } from "@/lib/formato";

/** Aviso de envío gratis con barra de avance (carrito y mini carrito lateral). */
export function EnvioGratis({ umbral, base }: { umbral: number; base: number }) {
  const falta = Math.max(0, umbral - base);
  const avance = Math.min(100, Math.round((base / umbral) * 100));
  return (
    <div className="rounded-xl bg-salvia-suave px-4 py-3 text-sm">
      <p className="flex items-center gap-2">
        <Icono nombre="truck" tamano={18} className="shrink-0 text-salvia" />
        {falta > 0 ? (
          <span>Te faltan <strong className="tabular-nums">{moneda(falta)}</strong> para el envío gratis.</span>
        ) : (
          <span className="font-medium">¡Tu pedido tiene envío gratis!</span>
        )}
      </p>
      <div
        className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-superficie"
        role="progressbar"
        aria-label="Avance hacia el envío gratis"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={avance}
      >
        <div className="h-full rounded-full bg-salvia transition-[width] duration-500" style={{ width: `${avance}%` }} />
      </div>
    </div>
  );
}

/** El umbral más bajo de envío gratis entre las formas de envío activas (o null si ninguna lo ofrece). */
export function umbralEnvioGratis(entrega: { tipo: string; gratis_desde: number | string | null }[]): number | null {
  const umbrales = entrega.filter((e) => e.tipo === "envio" && e.gratis_desde !== null).map((e) => Number(e.gratis_desde));
  return umbrales.length ? Math.min(...umbrales) : null;
}
