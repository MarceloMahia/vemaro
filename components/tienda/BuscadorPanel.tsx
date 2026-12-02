"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import type { SugerenciasBusqueda } from "@/app/api/buscar/route";
import { Foto } from "@/components/ui/Foto";
import { Icono } from "@/components/ui/Icono";
import { moneda } from "@/lib/formato";
import { tramosResaltados } from "@/lib/texto";

type Opcion = { href: string; clave: string };

/**
 * Panel del buscador con sugerencias mientras se escribe (patrón «combobox» accesible, inspirado en los
 * autocomplete de 21st.dev, sin librerías): productos con foto y precio, categorías y «ver todos». Flechas para
 * recorrer, Enter para ir, Escape para cerrar. En celulares ocupa toda la pantalla. Se carga aparte (Buscador).
 */
export function BuscadorPanel({ alCerrar }: { alCerrar: () => void }) {
  const [q, setQ] = useState("");
  const [sugerencias, setSugerencias] = useState<SugerenciasBusqueda | null>(null);
  const [cargando, setCargando] = useState(false);
  const [activo, setActivo] = useState(-1);
  const entrada = useRef<HTMLInputElement>(null);
  const temporizador = useRef<number | undefined>(undefined);
  const pedido = useRef<AbortController | null>(null);
  const router = useRouter();
  const id = useId();

  useEffect(() => {
    entrada.current?.focus();
  }, []);

  const cerrar = () => {
    window.clearTimeout(temporizador.current);
    pedido.current?.abort();
    alCerrar();
  };

  const ir = (href: string) => {
    cerrar();
    router.push(href);
  };

  const cambiar = (valor: string) => {
    setQ(valor);
    setActivo(-1);
    window.clearTimeout(temporizador.current);
    pedido.current?.abort();
    const texto = valor.trim();
    if (texto.length < 2) {
      setSugerencias(null);
      setCargando(false);
      return;
    }
    setCargando(true);
    // Espera breve a que termine de escribir; cada pedido nuevo cancela el anterior
    temporizador.current = window.setTimeout(async () => {
      const control = new AbortController();
      pedido.current = control;
      try {
        const r = await fetch(`/api/buscar?q=${encodeURIComponent(texto)}`, { signal: control.signal });
        if (!r.ok) throw new Error(String(r.status));
        setSugerencias((await r.json()) as SugerenciasBusqueda);
      } catch (e) {
        if ((e as Error).name !== "AbortError") setSugerencias({ total: 0, productos: [], categorias: [] });
      } finally {
        if (pedido.current === control) setCargando(false);
      }
    }, 180);
  };

  const texto = q.trim();
  const opciones: Opcion[] = sugerencias
    ? [
        ...sugerencias.categorias.map((c) => ({ href: `/categoria/${c.slug}`, clave: `c-${c.slug}` })),
        ...sugerencias.productos.map((p) => ({ href: `/producto/${p.slug}`, clave: `p-${p.slug}` })),
        ...(sugerencias.total > 0 ? [{ href: `/productos?q=${encodeURIComponent(texto)}`, clave: "todos" }] : []),
      ]
    : [];
  const listaVisible = texto.length >= 2 && (cargando || sugerencias !== null);
  const idOpcion = (i: number) => `${id}-op-${i}`;
  const indice = (clave: string) => opciones.findIndex((o) => o.clave === clave);

  return (
    <>
        <form
          role="search"
          action="/productos"
          className="fixed inset-x-0 top-0 z-50 flex h-16 items-center gap-2 border-b border-linea bg-fondo px-4 shadow-suave lg:absolute lg:inset-x-auto lg:top-1/2 lg:right-0 lg:h-auto lg:-translate-y-1/2 lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none"
          onSubmit={(e) => {
            e.preventDefault();
            if (activo >= 0 && opciones[activo]) return ir(opciones[activo].href);
            ir(texto ? `/productos?q=${encodeURIComponent(texto)}` : "/productos");
          }}
          onBlur={(e) => {
            // En escritorio se cierra al salir del buscador; en el celular, con el botón Cerrar
            if (!e.currentTarget.contains(e.relatedTarget as Node | null) && window.matchMedia("(min-width: 1024px)").matches) cerrar();
          }}
        >
          <label htmlFor={`${id}-q`} className="sr-only">Buscar productos</label>
          <div className="relative flex-1 lg:flex-none">
            <Icono nombre="buscar" tamano={18} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-tinta-suave" />
            <input
              id={`${id}-q`}
              ref={entrada}
              type="search"
              name="q"
              value={q}
              onChange={(e) => cambiar(e.target.value)}
              placeholder="Buscar velas, regalos, deco…"
              enterKeyHint="search"
              autoComplete="off"
              role="combobox"
              aria-expanded={listaVisible}
              aria-controls={`${id}-lista`}
              aria-autocomplete="list"
              aria-activedescendant={activo >= 0 ? idOpcion(activo) : undefined}
              className="campo h-11 min-h-0 w-full rounded-full py-1.5 pl-10 lg:h-10 lg:w-[24rem] lg:shadow-suave"
              onKeyDown={(e) => {
                if (e.key === "Escape") return cerrar();
                if (!opciones.length) return;
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setActivo((a) => Math.min(a + 1, opciones.length - 1));
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setActivo((a) => Math.max(a - 1, -1));
                }
              }}
            />
          </div>
          <button type="button" className="btn btn-fantasma btn-icono lg:hidden" aria-label="Cerrar búsqueda" onClick={cerrar}>
            <Icono nombre="cerrar" />
          </button>

          {listaVisible && (
            <div
              className="fixed inset-x-0 top-16 bottom-0 overflow-y-auto bg-fondo px-4 pb-6 lg:absolute lg:inset-x-auto lg:top-full lg:right-0 lg:bottom-auto lg:mt-2 lg:max-h-[70dvh] lg:w-[28rem] lg:rounded-2xl lg:border lg:border-linea lg:bg-superficie lg:px-2 lg:pb-2 lg:shadow-fuerte"
              // Que el clic en una sugerencia no le saque el foco a la entrada antes de tiempo
              onMouseDown={(e) => e.preventDefault()}
              // Zona con desplazamiento: se puede enfocar para recorrerla con el teclado
              tabIndex={0}
              aria-label="Resultados de la búsqueda"
              role="region"
            >
              <p className="sr-only" aria-live="polite">
                {cargando ? "Buscando…" : sugerencias ? `${sugerencias.total} ${sugerencias.total === 1 ? "producto encontrado" : "productos encontrados"}` : ""}
              </p>
              <ul id={`${id}-lista`} role="listbox" aria-label="Sugerencias" className="py-2">
                {cargando && !sugerencias &&
                  Array.from({ length: 3 }, (_, i) => (
                    <li key={i} className="flex items-center gap-3 px-2 py-2" aria-hidden="true">
                      <span className="esqueleto h-14 w-12 shrink-0" />
                      <span className="flex-1 space-y-2"><span className="esqueleto block h-3 w-3/4" /><span className="esqueleto block h-3 w-1/3" /></span>
                    </li>
                  ))}

                {sugerencias?.categorias.map((c) => {
                  const i = indice(`c-${c.slug}`);
                  return (
                    <li key={c.slug} id={idOpcion(i)} role="option" aria-selected={activo === i} onClick={() => ir(`/categoria/${c.slug}`)} onMouseEnter={() => setActivo(i)}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl px-2 py-2.5 ${activo === i ? "bg-salvia-suave" : ""}`}>
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-superficie-2 text-salvia"><Icono nombre="categorias" tamano={18} /></span>
                      <span className="flex-1 text-sm"><Resaltado texto={c.nombre} q={texto} /> <span className="text-tinta-suave">· categoría</span></span>
                      <span className="text-xs text-tinta-suave">{c.cantidad}</span>
                    </li>
                  );
                })}

                {sugerencias?.productos.map((p) => {
                  const i = indice(`p-${p.slug}`);
                  return (
                    <li key={p.slug} id={idOpcion(i)} role="option" aria-selected={activo === i} onClick={() => ir(`/producto/${p.slug}`)} onMouseEnter={() => setActivo(i)}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl px-2 py-2 ${activo === i ? "bg-salvia-suave" : ""}`}>
                      <span className="relative h-14 w-12 shrink-0 overflow-hidden rounded-lg bg-superficie-2"><Foto src={p.imagen} alt="" sizes="48px" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm"><Resaltado texto={p.nombre} q={texto} /></span>
                        {p.categoria && <span className="block text-xs text-tinta-suave">{p.categoria}</span>}
                      </span>
                      <span className="text-right text-sm tabular-nums">
                        {p.desde && <span className="block text-[0.7rem] text-tinta-suave">desde</span>}
                        {moneda(p.precio_final)}
                      </span>
                    </li>
                  );
                })}

                {sugerencias && sugerencias.total > 0 && (() => {
                  const i = indice("todos");
                  return (
                    <li id={idOpcion(i)} role="option" aria-selected={activo === i} onClick={() => ir(`/productos?q=${encodeURIComponent(texto)}`)} onMouseEnter={() => setActivo(i)}
                      className={`mt-1 flex cursor-pointer items-center justify-between rounded-xl border-t border-linea px-2 py-3 text-sm font-medium text-salvia ${activo === i ? "bg-salvia-suave" : ""}`}>
                      Ver {sugerencias.total === 1 ? "el resultado" : `los ${sugerencias.total} resultados`} de «{texto}»
                      <Icono nombre="flecha_der" tamano={16} />
                    </li>
                  );
                })()}
              </ul>

              {sugerencias && sugerencias.total === 0 && sugerencias.categorias.length === 0 && !cargando && (
                <div className="px-2 py-6 text-center text-sm text-tinta-suave">
                  <p>No encontramos «{texto}».</p>
                  <p className="mt-1">Probá con otra palabra o <Link href="/contacto" onClick={cerrar} className="text-salvia underline underline-offset-4">contanos qué buscás</Link>: muchas piezas se hacen por encargo.</p>
                </div>
              )}
            </div>
          )}
        </form>
    </>
  );
}

/** Texto con las palabras buscadas resaltadas (sin importar tildes). */
function Resaltado({ texto, q }: { texto: string; q: string }) {
  return (
    <>
      {tramosResaltados(texto, q).map((t, i) =>
        t.resaltado ? <strong key={i} className="font-semibold text-tinta">{t.texto}</strong> : <span key={i}>{t.texto}</span>,
      )}
    </>
  );
}
