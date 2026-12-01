import { moneda, porcentajeDescuento } from "@/lib/formato";

export function Precio({
  lista,
  final,
  desde = false,
  grande = false,
  monedaCodigo = "ARS",
}: {
  lista: number;
  final: number;
  desde?: boolean;
  grande?: boolean;
  monedaCodigo?: string;
}) {
  const descuento = porcentajeDescuento(lista, final);
  return (
    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
      {desde && <span className="text-xs text-tinta-suave">desde</span>}
      <span className={`${grande ? "text-3xl" : "text-base"} font-medium tabular-nums`}>{moneda(final, monedaCodigo)}</span>
      {descuento > 0 && (
        <>
          <s className={`${grande ? "text-lg" : "text-sm"} text-tinta-suave tabular-nums`} aria-label={`Precio anterior ${moneda(lista, monedaCodigo)}`}>
            {moneda(lista, monedaCodigo)}
          </s>
          <span className={`${grande ? "text-sm" : "text-xs"} font-semibold text-arcilla-texto`}>−{descuento}%</span>
        </>
      )}
    </div>
  );
}
