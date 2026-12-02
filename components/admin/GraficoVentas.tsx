"use client";

import { useState } from "react";
import { moneda } from "@/lib/formato";

type Punto = { fecha: string; total: number; pedidos: number };

// Color de las barras: token --grafico (globals.css), validado con el validador de paleta para modo claro y oscuro.
const COLOR_BARRA = "var(--grafico)";
const ALTO = 220;
const MARGEN = { arriba: 16, abajo: 28, izquierda: 52, derecha: 8 };

function escalaLimpia(max: number): number[] {
  if (max <= 0) return [0, 1000, 2000];
  const crudo = max / 3;
  const potencia = 10 ** Math.floor(Math.log10(crudo));
  const paso = [1, 2, 2.5, 5, 10].map((m) => m * potencia).find((p) => p >= crudo) ?? crudo;
  return [0, paso, paso * 2, paso * 3].filter((v, i) => i === 0 || v - paso < max);
}

function compacto(v: number): string {
  if (v >= 1_000_000) return `${(v / 1_000_000).toLocaleString("es-AR", { maximumFractionDigits: 1 })} M`;
  if (v >= 10_000) return `${Math.round(v / 1000)} K`;
  return v.toLocaleString("es-AR");
}

function dia(fecha: string, opciones: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("es-AR", { timeZone: "UTC", ...opciones }).format(new Date(`${fecha}T00:00:00Z`));
}

/** Ventas confirmadas por día: columnas finas, una sola serie (el título la nombra), tooltip por barra y tabla alternativa. */
export function GraficoVentas({ serie }: { serie: Punto[] }) {
  const [activo, setActivo] = useState<number | null>(null);
  const ancho = 720;
  const max = Math.max(...serie.map((p) => p.total), 0);
  const ticks = escalaLimpia(max);
  const tope = ticks.at(-1) || 1;
  const banda = (ancho - MARGEN.izquierda - MARGEN.derecha) / Math.max(serie.length, 1);
  const grosor = Math.min(24, Math.max(banda - 2, 2));
  const y = (v: number) => MARGEN.arriba + (ALTO - MARGEN.arriba - MARGEN.abajo) * (1 - v / tope);
  const base = y(0);
  const iMax = serie.findIndex((p) => p.total === max && max > 0);
  const p = activo !== null ? serie[activo] : null;

  return (
    <figure className="relative">
      <svg viewBox={`0 0 ${ancho} ${ALTO}`} className="h-auto w-full" role="group" aria-label="Gráfico de ventas confirmadas por día de los últimos 30 días. La tabla de abajo tiene los valores.">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={MARGEN.izquierda} x2={ancho - MARGEN.derecha} y1={y(t)} y2={y(t)} style={{ stroke: "var(--linea)" }} strokeWidth={1} />
            <text x={MARGEN.izquierda - 8} y={y(t) + 4} textAnchor="end" fontSize={11} style={{ fill: "var(--tinta-suave)" }}>{compacto(t)}</text>
          </g>
        ))}
        {serie.map((punto, i) => {
          const x = MARGEN.izquierda + i * banda + (banda - grosor) / 2;
          const alto = Math.max(base - y(punto.total), punto.total > 0 ? 2 : 0);
          const r = Math.min(4, alto, grosor / 2);
          const camino = alto <= 0 ? "" : `M${x},${base} V${base - alto + r} Q${x},${base - alto} ${x + r},${base - alto} H${x + grosor - r} Q${x + grosor},${base - alto} ${x + grosor},${base - alto + r} V${base} Z`;
          return (
            <g key={punto.fecha}>
              {camino && <path d={camino} style={{ fill: COLOR_BARRA }} opacity={activo === null || activo === i ? 1 : 0.55} />}
              {/* Zona de interacción más grande que la barra */}
              <rect
                x={MARGEN.izquierda + i * banda}
                y={MARGEN.arriba}
                width={banda}
                height={base - MARGEN.arriba}
                fill="transparent"
                tabIndex={0}
                role="button"
                aria-label={`${dia(punto.fecha, { day: "numeric", month: "long" })}: ${moneda(punto.total)}, ${punto.pedidos} pedidos`}
                onPointerEnter={() => setActivo(i)}
                onPointerLeave={() => setActivo(null)}
                onFocus={() => setActivo(i)}
                onBlur={() => setActivo(null)}
                className="cursor-pointer outline-none"
              />
            </g>
          );
        })}
        <line x1={MARGEN.izquierda} x2={ancho - MARGEN.derecha} y1={base} y2={base} style={{ stroke: "color-mix(in oklab, var(--tinta-suave) 45%, transparent)" }} strokeWidth={1} />
        {serie.map((punto, i) =>
          (i % 7 === 0 && serie.length - 1 - i >= 4) || i === serie.length - 1 ? (
            <text key={punto.fecha} x={MARGEN.izquierda + i * banda + banda / 2} y={ALTO - 8} textAnchor="middle" fontSize={11} style={{ fill: "var(--tinta-suave)" }}>
              {dia(punto.fecha, { day: "numeric", month: "short" })}
            </text>
          ) : null,
        )}
        {iMax >= 0 && activo === null && (
          <text x={MARGEN.izquierda + iMax * banda + banda / 2} y={y(max) - 6} textAnchor="middle" fontSize={11} fontWeight={600} style={{ fill: "var(--tinta)" }}>
            {compacto(max)}
          </text>
        )}
      </svg>
      {p && activo !== null && (
        <div
          className="pointer-events-none absolute top-2 z-10 rounded-lg border border-linea bg-superficie px-3 py-2 text-xs shadow-fuerte"
          style={{ left: `clamp(0px, calc(${((MARGEN.izquierda + activo * banda + banda / 2) / ancho) * 100}% - 70px), calc(100% - 150px))` }}
          role="status"
        >
          <p className="text-sm font-semibold tabular-nums">{moneda(p.total)}</p>
          <p className="flex items-center gap-1.5 text-tinta-suave">
            <span className="inline-block h-0.5 w-3" style={{ background: COLOR_BARRA }} />
            {dia(p.fecha, { weekday: "short", day: "numeric", month: "short" })} · {p.pedidos} {p.pedidos === 1 ? "pedido" : "pedidos"}
          </p>
        </div>
      )}
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-tinta-suave">Ver como tabla</summary>
        <div className="mt-2 max-h-64 overflow-y-auto rounded-lg border border-linea">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-superficie-2"><tr><th className="px-3 py-2">Día</th><th className="px-3 py-2 text-right">Pedidos</th><th className="px-3 py-2 text-right">Ventas</th></tr></thead>
            <tbody>
              {serie.map((x) => (
                <tr key={x.fecha} className="border-t border-linea/70">
                  <td className="px-3 py-1.5">{dia(x.fecha, { weekday: "short", day: "numeric", month: "short" })}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{x.pedidos}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{moneda(x.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
