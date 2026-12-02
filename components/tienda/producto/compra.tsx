"use client";

import { useMemo, useState, useTransition } from "react";
import { agregarAlCarrito } from "@/app/(tienda)/acciones";
import { Icono } from "@/components/ui/Icono";
import { abrirCarritoLateral } from "@/lib/carrito-lateral";
import type { ProductoPublico, VariantePublica } from "@/lib/tipos";

/**
 * Lógica de compra de un producto, compartida por la ficha y la vista rápida del catálogo:
 * elegir variante (por opciones o directa), cantidad, personalización y agregar al carrito.
 * Al agregar abre el mini carrito lateral con lo que devolvió la base.
 */
export function useCompra(p: ProductoPublico, { alAgregar }: { alAgregar?: () => void } = {}) {
  const inicial =
    p.variantes.find((v) => v.predeterminada && v.disponibilidad !== "agotado") ??
    p.variantes.find((v) => v.disponibilidad !== "agotado") ??
    p.variantes[0];
  const [seleccion, setSeleccion] = useState<Record<string, string>>(inicial?.valores ?? {});
  const [varianteSinOpciones, setVarianteSinOpciones] = useState<string | undefined>(inicial?.id);
  const [cantidad, setCantidad] = useState(1);
  const [personalizacion, setPersonalizacion] = useState("");
  const [mensaje, setMensaje] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);
  const [pendiente, iniciar] = useTransition();
  const [indiceFoto, setIndiceFoto] = useState(0);

  const usaOpciones = p.opciones.length > 0;
  const variante: VariantePublica | undefined = useMemo(() => {
    if (!usaOpciones) return p.variantes.find((v) => v.id === varianteSinOpciones) ?? p.variantes[0];
    return p.variantes.find((v) => p.opciones.every((o) => v.valores[o.atributo_id] === seleccion[o.atributo_id]));
  }, [p, seleccion, usaOpciones, varianteSinOpciones]);

  const elegirValor = (atributoId: string, valorId: string) => {
    const nueva = { ...seleccion, [atributoId]: valorId };
    // Si la combinación no existe, se busca la variante más parecida que tenga ese valor
    if (!p.variantes.some((v) => p.opciones.every((o) => v.valores[o.atributo_id] === nueva[o.atributo_id]))) {
      const alternativa =
        p.variantes.find((v) => v.valores[atributoId] === valorId && v.disponibilidad !== "agotado") ??
        p.variantes.find((v) => v.valores[atributoId] === valorId);
      if (alternativa) Object.assign(nueva, alternativa.valores);
    }
    setSeleccion(nueva);
    setMensaje(null);
    const v = p.variantes.find((x) => p.opciones.every((o) => x.valores[o.atributo_id] === nueva[o.atributo_id]));
    if (v?.imagen_id) {
      const i = p.imagenes.findIndex((img) => img.id === v.imagen_id);
      if (i >= 0) setIndiceFoto(i);
    }
  };

  const elegirVariante = (id: string) => {
    setVarianteSinOpciones(id);
    setMensaje(null);
  };

  const disponible = !!variante && variante.disponibilidad !== "agotado";
  const maximo = variante?.disponibilidad === "disponible" && p.modo_stock === "inmediato" ? Math.min(variante.stock ?? 99, 99) : 99;
  const faltaPersonalizacion = p.personalizacion_obligatoria && personalizacion.trim().length === 0;
  const nombreVariante = p.variantes.length > 1 && variante ? ` (${variante.nombre})` : "";

  const agregar = () => {
    if (!variante) return;
    if (faltaPersonalizacion) {
      setMensaje({ tipo: "error", texto: "Completá la personalización para agregarlo." });
      return;
    }
    iniciar(async () => {
      const r = await agregarAlCarrito(variante.id, cantidad, personalizacion);
      setMensaje(r.ok ? { tipo: "ok", texto: "¡Listo! Lo agregamos a tu carrito." } : { tipo: "error", texto: r.error ?? "No pudimos agregarlo." });
      if (r.ok && r.carrito) {
        setPersonalizacion("");
        alAgregar?.();
        abrirCarritoLateral(r.carrito, variante.id);
      }
    });
  };

  return {
    p, seleccion, variante, usaOpciones, elegirValor, elegirVariante,
    cantidad, setCantidad, maximo, personalizacion, setPersonalizacion, faltaPersonalizacion,
    mensaje, pendiente, agregar, disponible, nombreVariante, indiceFoto, setIndiceFoto,
  };
}

export type Compra = ReturnType<typeof useCompra>;

/** Botones para elegir la variante: por opciones (aroma, color, tamaño…) o directa si no hay opciones. */
export function SelectorOpciones({ compra }: { compra: Compra }) {
  const { p, seleccion, variante, usaOpciones, elegirValor, elegirVariante } = compra;
  if (usaOpciones) {
    return (
      <>
        {p.opciones.map((o) => {
          const elegido = o.valores.find((v) => v.id === seleccion[o.atributo_id]);
          return (
            <fieldset key={o.atributo_id}>
              <legend className="mb-2.5 text-sm">
                <span className="font-medium">{o.nombre}:</span> <span className="text-tinta-suave">{elegido?.valor ?? "Elegí una opción"}</span>
              </legend>
              <div className="flex flex-wrap gap-2">
                {[...o.valores].sort((a, b) => a.orden - b.orden).map((val) => {
                  const combinacion = p.variantes.find(
                    (v) =>
                      v.valores[o.atributo_id] === val.id &&
                      p.opciones.every((x) => x.atributo_id === o.atributo_id || v.valores[x.atributo_id] === seleccion[x.atributo_id]),
                  );
                  const agotada = !combinacion || combinacion.disponibilidad === "agotado";
                  const activo = seleccion[o.atributo_id] === val.id;
                  return o.tipo === "color" ? (
                    <button
                      key={val.id}
                      type="button"
                      onClick={() => elegirValor(o.atributo_id, val.id)}
                      aria-pressed={activo}
                      aria-label={`${val.valor}${agotada ? " (agotado)" : ""}`}
                      title={val.valor}
                      className={`relative h-11 w-11 rounded-full border border-linea ring-offset-2 ring-offset-fondo transition ${activo ? "ring-2 ring-tinta" : "hover:ring-2 hover:ring-linea"}`}
                      style={{ background: val.color_hex ?? "#ccc" }}
                    >
                      {agotada && <span className="absolute inset-0 m-auto h-px w-full rotate-45 bg-tinta/60" />}
                    </button>
                  ) : (
                    <button
                      key={val.id}
                      type="button"
                      onClick={() => elegirValor(o.atributo_id, val.id)}
                      aria-pressed={activo}
                      className={`min-h-11 rounded-full border px-4 text-sm transition ${activo ? "border-tinta bg-tinta text-fondo" : "border-linea bg-superficie hover:border-tinta/50"} ${agotada && !activo ? "text-tinta-suave line-through decoration-1" : ""}`}
                    >
                      {val.valor}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          );
        })}
      </>
    );
  }
  if (p.variantes.length <= 1) return null;
  return (
    <fieldset>
      <legend className="mb-2.5 text-sm font-medium">Opción</legend>
      <div className="flex flex-wrap gap-2">
        {p.variantes.map((v) => (
          <button
            key={v.id}
            type="button"
            onClick={() => elegirVariante(v.id)}
            aria-pressed={variante?.id === v.id}
            className={`min-h-11 rounded-full border px-4 text-sm ${variante?.id === v.id ? "border-tinta bg-tinta text-fondo" : "border-linea bg-superficie hover:border-tinta/50"}`}
          >
            {v.nombre}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** Campo de personalización (nombre, frase, colores…), si el producto la admite. */
export function CampoPersonalizacion({ compra, id = "personalizacion" }: { compra: Compra; id?: string }) {
  const { p, personalizacion, setPersonalizacion } = compra;
  if (!p.personalizable) return null;
  return (
    <div>
      <label htmlFor={id} className="rotulo">
        Personalización {p.personalizacion_obligatoria ? <span className="text-peligro">*</span> : <span className="font-normal text-tinta-suave">(opcional)</span>}
      </label>
      <textarea
        id={id}
        value={personalizacion}
        onChange={(e) => setPersonalizacion(e.target.value)}
        maxLength={500}
        rows={3}
        className="campo"
        aria-describedby={`${id}-ayuda`}
        placeholder="Nombre, frase, colores…"
      />
      <p id={`${id}-ayuda`} className="ayuda">{p.personalizacion_instrucciones ?? "Contanos cómo lo querés."} {personalizacion.length}/500</p>
    </div>
  );
}

/** Selector de cantidad (respeta el stock si el producto es de entrega inmediata). */
export function SelectorCantidad({ compra, className = "" }: { compra: Compra; className?: string }) {
  const { cantidad, setCantidad, maximo } = compra;
  return (
    <div className={`flex h-12 items-center justify-between rounded-full border border-linea bg-superficie ${className}`} role="group" aria-label="Cantidad">
      <button type="button" className="flex h-12 w-12 items-center justify-center rounded-full hover:bg-tinta/5 disabled:opacity-30" onClick={() => setCantidad((c) => Math.max(1, c - 1))} disabled={cantidad <= 1} aria-label="Restar uno">
        <Icono nombre="menos" tamano={18} />
      </button>
      <output className="w-8 text-center tabular-nums" aria-live="polite">{cantidad}</output>
      <button type="button" className="flex h-12 w-12 items-center justify-center rounded-full hover:bg-tinta/5 disabled:opacity-30" onClick={() => setCantidad((c) => Math.min(maximo, c + 1))} disabled={cantidad >= maximo} aria-label="Sumar uno">
        <Icono nombre="mas" tamano={18} />
      </button>
    </div>
  );
}

/** Disponibilidad de la variante elegida: en stock, últimas unidades, por encargo o agotada. */
export function Disponibilidad({ compra, mostrarStock }: { compra: Compra; mostrarStock: boolean }) {
  const { p, variante } = compra;
  if (!variante) return <p className="text-sm text-tinta-suave">Esa combinación no está disponible. Elegí otra opción.</p>;
  if (variante.disponibilidad === "agotado") {
    return (
      <p className="flex items-center gap-2 text-sm text-tinta-suave">
        <span className="h-2 w-2 rounded-full bg-tinta-suave" /> Sin stock por el momento. Consultanos si lo podemos hacer.
      </p>
    );
  }
  if (variante.disponibilidad === "a_pedido") {
    return (
      <div className="flex items-start gap-3 rounded-xl bg-info-suave px-4 py-3 text-sm text-info">
        <Icono nombre="reloj" tamano={18} className="mt-0.5 shrink-0" />
        <p>
          <strong className="font-medium">Se hace por encargo.</strong>{" "}
          {p.dias_elaboracion ? `Tiempo estimado de elaboración: ${p.dias_elaboracion} ${p.dias_elaboracion === 1 ? "día" : "días"}.` : "Te confirmamos el tiempo de elaboración."}
        </p>
      </div>
    );
  }
  const pocas = (variante.stock ?? 0) <= 3;
  return (
    <p className="flex items-center gap-2 text-sm">
      <span className={`h-2 w-2 rounded-full ${pocas ? "bg-aviso" : "bg-exito"}`} />
      {mostrarStock && variante.stock !== null
        ? pocas
          ? `¡Últimas ${variante.stock} ${variante.stock === 1 ? "unidad" : "unidades"}!`
          : `En stock (${variante.stock} disponibles)`
        : "En stock, listo para enviar"}
      {p.modo_stock === "mixto" && p.dias_elaboracion ? (
        <span className="text-tinta-suave"> · si pedís más, se hace en {p.dias_elaboracion} días</span>
      ) : null}
    </p>
  );
}
