"use client";

import Form from "next/form";
import { useRef, useState } from "react";
import { Icono } from "@/components/ui/Icono";
import type { ParametrosCatalogo } from "@/lib/repos/publico";
import type { FiltroAtributo } from "@/lib/tipos";

/**
 * Filtros del catálogo como formulario GET (funciona sin JavaScript y la URL se puede compartir).
 * Con JavaScript: se aplican solos al cambiar y, en celulares, se abren en un panel.
 */
export function PanelFiltros({
  base,
  p,
  filtros,
  rango,
  categorias,
}: {
  base: string;
  p: ParametrosCatalogo;
  filtros: FiltroAtributo[];
  rango: { min: number | null; max: number | null };
  categorias?: { slug: string; nombre: string; nivel: number; cantidad: number }[];
}) {
  const [abierto, setAbierto] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const enviar = () => form.current?.requestSubmit();
  const activos =
    (p.disponibilidad ? 1 : 0) + (p.precio_min !== undefined || p.precio_max !== undefined ? 1 : 0) +
    (p.personalizable ? 1 : 0) + (p.solo_ofertas ? 1 : 0) +
    Object.values(p.atributos ?? {}).reduce((n, v) => n + v.length, 0) + (categorias && p.categoria ? 1 : 0);

  return (
    <>
      <button type="button" className="btn btn-secundario btn-chico lg:hidden" onClick={() => setAbierto(true)} aria-expanded={abierto} aria-controls="panel-filtros">
        <Icono nombre="filtros" tamano={18} /> Filtros{activos > 0 && ` (${activos})`}
      </button>
      {abierto && <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setAbierto(false)} aria-hidden="true" />}
      <div
        id="panel-filtros"
        className={`${abierto ? "fixed inset-y-0 left-0 z-50 flex w-[min(22rem,90vw)] flex-col bg-fondo shadow-fuerte" : "hidden"} lg:static lg:z-auto lg:block lg:w-auto lg:bg-transparent lg:shadow-none`}
        role={abierto ? "dialog" : undefined}
        aria-modal={abierto || undefined}
        aria-label="Filtros"
      >
        <div className="flex items-center justify-between border-b border-linea px-5 py-4 lg:hidden">
          <span className="font-display text-2xl">Filtros</span>
          <button type="button" className="btn btn-fantasma btn-icono" aria-label="Cerrar filtros" onClick={() => setAbierto(false)}>
            <Icono nombre="cerrar" />
          </button>
        </div>
        <Form ref={form} action={base} className="flex-1 overflow-y-auto px-5 py-4 lg:overflow-visible lg:p-0" onChange={(e) => {
          if ((e.target as unknown as HTMLInputElement).type !== "number") enviar();
        }}>
          {p.texto && <input type="hidden" name="q" value={p.texto} />}
          {p.orden && <input type="hidden" name="orden" value={p.orden} />}

          {categorias && categorias.length > 0 && (
            <Grupo titulo="Categoría">
              <ul className="space-y-1.5">
                <li>
                  <label className="flex items-center gap-2.5">
                    <input type="radio" name="categoria" value="" defaultChecked={!p.categoria} className="accent-[var(--salvia)]" />
                    Todas
                  </label>
                </li>
                {categorias.map((c) => (
                  <li key={c.slug} style={{ paddingLeft: `${c.nivel * 0.9}rem` }}>
                    <label className="flex items-center gap-2.5">
                      <input type="radio" name="categoria" value={c.slug} defaultChecked={p.categoria === c.slug} className="accent-[var(--salvia)]" />
                      <span className="flex-1">{c.nombre}</span>
                      <span className="text-xs text-tinta-suave">{c.cantidad}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </Grupo>
          )}

          <Grupo titulo="Disponibilidad">
            <ul className="space-y-1.5">
              {[["", "Todas"], ["disponible", "Entrega inmediata"], ["a_pedido", "Por encargo"]].map(([v, t]) => (
                <li key={v}>
                  <label className="flex items-center gap-2.5">
                    <input type="radio" name="disponibilidad" value={v} defaultChecked={(p.disponibilidad ?? "") === v} className="accent-[var(--salvia)]" />
                    {t}
                  </label>
                </li>
              ))}
            </ul>
          </Grupo>

          <Grupo titulo="Precio">
            <div className="flex items-center gap-2">
              <label className="sr-only" htmlFor="precio_min">Precio mínimo</label>
              <input id="precio_min" name="precio_min" type="number" min={0} inputMode="numeric" placeholder={rango.min ? `Desde ${rango.min}` : "Mínimo"} defaultValue={p.precio_min} className="campo min-h-10 py-2 text-sm" />
              <span className="text-tinta-suave">–</span>
              <label className="sr-only" htmlFor="precio_max">Precio máximo</label>
              <input id="precio_max" name="precio_max" type="number" min={0} inputMode="numeric" placeholder={rango.max ? `Hasta ${rango.max}` : "Máximo"} defaultValue={p.precio_max} className="campo min-h-10 py-2 text-sm" />
              <button type="submit" className="btn btn-secundario btn-icono shrink-0" aria-label="Aplicar precio">
                <Icono nombre="derecha" tamano={18} />
              </button>
            </div>
          </Grupo>

          <Grupo titulo="Más filtros">
            <label className="flex items-center gap-2.5 py-0.5">
              <input type="checkbox" name="solo_ofertas" value="1" defaultChecked={!!p.solo_ofertas} className="accent-[var(--salvia)]" />
              En oferta
            </label>
            <label className="flex items-center gap-2.5 py-0.5">
              <input type="checkbox" name="personalizable" value="1" defaultChecked={!!p.personalizable} className="accent-[var(--salvia)]" />
              Personalizables
            </label>
          </Grupo>

          {filtros.map((f) => (
            <Grupo key={f.slug} titulo={f.nombre}>
              <ul className={f.tipo === "color" ? "flex flex-wrap gap-2" : "space-y-1.5"}>
                {f.valores.map((v) => {
                  const marcado = p.atributos?.[f.slug]?.includes(v.slug) ?? false;
                  return f.tipo === "color" ? (
                    <li key={v.slug}>
                      <label className="relative block cursor-pointer" title={`${v.valor} (${v.cantidad})`}>
                        <input type="checkbox" name={f.slug} value={v.slug} defaultChecked={marcado} className="peer sr-only" />
                        <span className="block h-9 w-9 rounded-full border border-linea ring-offset-2 ring-offset-fondo peer-checked:ring-2 peer-checked:ring-salvia peer-focus-visible:ring-2 peer-focus-visible:ring-salvia" style={{ background: v.color_hex ?? "#ccc" }} />
                        <span className="sr-only">{v.valor}</span>
                      </label>
                    </li>
                  ) : (
                    <li key={v.slug}>
                      <label className="flex items-center gap-2.5">
                        <input type="checkbox" name={f.slug} value={v.slug} defaultChecked={marcado} className="accent-[var(--salvia)]" />
                        <span className="flex-1">{v.valor}</span>
                        <span className="text-xs text-tinta-suave">{v.cantidad}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </Grupo>
          ))}

          <noscript>
            <button type="submit" className="btn btn-primario mt-4 w-full">Aplicar filtros</button>
          </noscript>
        </Form>
        <div className="flex gap-2 border-t border-linea px-5 py-4 lg:hidden">
          <a href={base} className="btn btn-secundario flex-1">Limpiar</a>
          <button type="button" className="btn btn-primario flex-1" onClick={() => setAbierto(false)}>Ver resultados</button>
        </div>
      </div>
    </>
  );
}

function Grupo({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-b border-linea py-5 first:pt-0 last:border-0">
      <legend className="etiqueta mb-3 float-left w-full">{titulo}</legend>
      <div className="clear-both text-[0.95rem]">{children}</div>
    </fieldset>
  );
}
