"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { NOMBRES_ORDEN } from "@/lib/catalogo-params";

export function SelectorOrden({ actual }: { actual?: string }) {
  const router = useRouter();
  const ruta = usePathname();
  const sp = useSearchParams();
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="hidden text-tinta-suave sm:inline">Ordenar por</span>
      <select
        className="campo min-h-10 w-auto py-1.5 text-sm"
        value={actual ?? "destacados"}
        aria-label="Ordenar productos"
        onChange={(e) => {
          const nuevos = new URLSearchParams(sp.toString());
          nuevos.set("orden", e.target.value);
          nuevos.delete("pagina");
          router.push(`${ruta}?${nuevos.toString()}`, { scroll: false });
        }}
      >
        {Object.entries(NOMBRES_ORDEN).map(([v, t]) => (
          <option key={v} value={v}>{t}</option>
        ))}
      </select>
    </label>
  );
}
