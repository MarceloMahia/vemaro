"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { agregarAlCarrito } from "@/app/(tienda)/acciones";
import { Precio } from "@/components/tienda/Precio";
import { Icono } from "@/components/ui/Icono";
import { moneda } from "@/lib/formato";
import type { ProductoPublico, VariantePublica } from "@/lib/tipos";
import { enlaceWhatsapp } from "@/lib/whatsapp";
import { Galeria } from "./Galeria";

type Props = {
  p: ProductoPublico;
  whatsapp: string | null;
  mostrarStock: boolean;
  urlProducto: string;
  migas: React.ReactNode;
};

/** Parte interactiva de la ficha: galería + selección de variante + cantidad + personalización + compra. */
export function FichaProducto({ p, whatsapp, mostrarStock, urlProducto, migas }: Props) {
  const inicial = p.variantes.find((v) => v.predeterminada && v.disponibilidad !== "agotado") ??
    p.variantes.find((v) => v.disponibilidad !== "agotado") ?? p.variantes[0];
  const [seleccion, setSeleccion] = useState<Record<string, string>>(inicial?.valores ?? {});
  const [varianteSinOpciones, setVarianteSinOpciones] = useState<string | undefined>(inicial?.id);
  const [cantidad, setCantidad] = useState(1);
  const [personalizacion, setPersonalizacion] = useState("");
  const [mensaje, setMensaje] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);
  const [pendiente, iniciar] = useTransition();
  const [indiceFoto, setIndiceFoto] = useState(0);
  // Barra de compra fija en celulares: aparece cuando el botón principal quedó arriba, fuera de la pantalla
  const zonaCompra = useRef<HTMLDivElement>(null);
  const [barraVisible, setBarraVisible] = useState(false);
  useEffect(() => {
    const el = zonaCompra.current;
    if (!el) return;
    // El área observada se extiende hacia abajo sin límite: el botón "deja de verse" solo cuando quedó por
    // arriba de la pantalla. Así también funciona con un desplazamiento rápido que lo saltea de un tirón.
    const obs = new IntersectionObserver(([e]) => setBarraVisible(!e.isIntersecting), { rootMargin: "0px 0px 100000px 0px" });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const usaOpciones = p.opciones.length > 0;
  const variante: VariantePublica | undefined = useMemo(() => {
    if (!usaOpciones) return p.variantes.find((v) => v.id === varianteSinOpciones) ?? p.variantes[0];
    return p.variantes.find((v) => p.opciones.every((o) => v.valores[o.atributo_id] === seleccion[o.atributo_id]));
  }, [p, seleccion, usaOpciones, varianteSinOpciones]);

  const elegirValor = (atributoId: string, valorId: string) => {
    const nueva = { ...seleccion, [atributoId]: valorId };
    // Si la combinación no existe, se busca la variante más parecida que tenga ese valor
    if (!p.variantes.some((v) => p.opciones.every((o) => v.valores[o.atributo_id] === nueva[o.atributo_id]))) {
      const alternativa = p.variantes.find((v) => v.valores[atributoId] === valorId && v.disponibilidad !== "agotado") ??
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

  const disponible = variante && variante.disponibilidad !== "agotado";
  const maximo = variante?.disponibilidad === "disponible" && p.modo_stock === "inmediato" ? Math.min(variante.stock ?? 99, 99) : 99;
  const faltaPersonalizacion = p.personalizacion_obligatoria && personalizacion.trim().length === 0;
  const nombreVariante = p.variantes.length > 1 && variante ? ` (${variante.nombre})` : "";
  const wa = enlaceWhatsapp(whatsapp, `¡Hola! Quería consultar por «${p.nombre}${nombreVariante}». ${urlProducto}`);

  const agregar = () => {
    if (!variante) return;
    if (faltaPersonalizacion) {
      setMensaje({ tipo: "error", texto: "Completá la personalización para agregarlo." });
      return;
    }
    iniciar(async () => {
      const r = await agregarAlCarrito(variante.id, cantidad, personalizacion);
      setMensaje(r.ok ? { tipo: "ok", texto: "¡Listo! Lo agregamos a tu carrito." } : { tipo: "error", texto: r.error ?? "No pudimos agregarlo." });
      if (r.ok) setPersonalizacion("");
    });
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
      <Galeria imagenes={p.imagenes} nombre={p.nombre} indice={indiceFoto} alCambiar={setIndiceFoto} />

      <div className="lg:pt-2">
        {migas}
        <h1 className="titulo-display mt-4 text-4xl sm:text-5xl">{p.nombre}</h1>
        {p.descripcion_corta && <p className="mt-3 text-lg text-tinta-suave">{p.descripcion_corta}</p>}

        <div className="mt-6">
          {variante ? (
            <Precio lista={variante.precio_lista} final={variante.precio_final} grande />
          ) : (
            <Precio lista={p.precio_lista} final={p.precio_final} grande desde />
          )}
          {variante?.promocion && variante.precio_final < variante.precio_lista && (
            <p className="mt-1 text-sm text-arcilla-texto">Promoción: {variante.promocion}</p>
          )}
        </div>

        <div className="mt-8 space-y-6">
          {usaOpciones &&
            p.opciones.map((o) => {
              const elegido = o.valores.find((v) => v.id === seleccion[o.atributo_id]);
              return (
                <fieldset key={o.atributo_id}>
                  <legend className="mb-2.5 text-sm">
                    <span className="font-medium">{o.nombre}:</span> <span className="text-tinta-suave">{elegido?.valor ?? "Elegí una opción"}</span>
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {[...o.valores].sort((a, b) => a.orden - b.orden).map((val) => {
                      const combinacion = p.variantes.find((v) => v.valores[o.atributo_id] === val.id &&
                        p.opciones.every((x) => x.atributo_id === o.atributo_id || v.valores[x.atributo_id] === seleccion[x.atributo_id]));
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

          {!usaOpciones && p.variantes.length > 1 && (
            <fieldset>
              <legend className="mb-2.5 text-sm font-medium">Opción</legend>
              <div className="flex flex-wrap gap-2">
                {p.variantes.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setVarianteSinOpciones(v.id)}
                    aria-pressed={variante?.id === v.id}
                    className={`min-h-11 rounded-full border px-4 text-sm ${variante?.id === v.id ? "border-tinta bg-tinta text-fondo" : "border-linea bg-superficie hover:border-tinta/50"}`}
                  >
                    {v.nombre}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          <Disponibilidad variante={variante} p={p} mostrarStock={mostrarStock} />

          {p.personalizable && (
            <div>
              <label htmlFor="personalizacion" className="rotulo">
                Personalización {p.personalizacion_obligatoria ? <span className="text-peligro">*</span> : <span className="font-normal text-tinta-suave">(opcional)</span>}
              </label>
              <textarea
                id="personalizacion"
                value={personalizacion}
                onChange={(e) => setPersonalizacion(e.target.value)}
                maxLength={500}
                rows={3}
                className="campo"
                aria-describedby="personalizacion-ayuda"
                placeholder="Nombre, frase, colores…"
              />
              <p id="personalizacion-ayuda" className="ayuda">{p.personalizacion_instrucciones ?? "Contanos cómo lo querés."} {personalizacion.length}/500</p>
            </div>
          )}

          <div ref={zonaCompra} className="flex flex-col gap-3 sm:flex-row">
            <div className="flex h-12 items-center justify-between rounded-full border border-linea bg-superficie sm:w-36" role="group" aria-label="Cantidad">
              <button type="button" className="flex h-12 w-12 items-center justify-center rounded-full hover:bg-tinta/5 disabled:opacity-30" onClick={() => setCantidad((c) => Math.max(1, c - 1))} disabled={cantidad <= 1} aria-label="Restar uno">
                <Icono nombre="menos" tamano={18} />
              </button>
              <output className="w-8 text-center tabular-nums" aria-live="polite">{cantidad}</output>
              <button type="button" className="flex h-12 w-12 items-center justify-center rounded-full hover:bg-tinta/5 disabled:opacity-30" onClick={() => setCantidad((c) => Math.min(maximo, c + 1))} disabled={cantidad >= maximo} aria-label="Sumar uno">
                <Icono nombre="mas" tamano={18} />
              </button>
            </div>
            <button type="button" onClick={agregar} disabled={!disponible || pendiente} className="btn btn-primario h-12 flex-1 text-base">
              <Icono nombre="bolsa" tamano={20} />
              {!variante ? "Elegí una opción" : !disponible ? "Agotado" : pendiente ? "Agregando…" : "Agregar al carrito"}
            </button>
          </div>

          {mensaje && (
            <div role={mensaje.tipo === "error" ? "alert" : "status"} className={`flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-3 text-sm ${mensaje.tipo === "ok" ? "bg-exito-suave text-exito" : "bg-peligro-suave text-peligro"}`}>
              <span>{mensaje.texto}</span>
              {mensaje.tipo === "ok" && <Link href="/carrito" className="font-medium underline underline-offset-4">Ver carrito</Link>}
            </div>
          )}

          {wa && (
            <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-secundario h-12 w-full" data-con-whatsapp>
              <Icono nombre="whatsapp" tamano={20} /> Consultar por WhatsApp
            </a>
          )}
        </div>
      </div>

      {barraVisible && (
        <div
          role="region"
          aria-label="Compra rápida"
          data-barra-compra
          className="aparecer fixed inset-x-0 bottom-0 z-30 border-t border-linea bg-fondo/95 px-4 py-3 shadow-fuerte backdrop-blur-md lg:hidden"
        >
          <div className="mx-auto flex max-w-xl items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm text-tinta-suave">{p.nombre}{nombreVariante}</p>
              <p className="font-medium tabular-nums">{moneda(variante?.precio_final ?? p.precio_final)}</p>
            </div>
            {mensaje?.tipo === "ok" ? (
              <Link href="/carrito" className="btn btn-primario">
                <Icono nombre="check" tamano={18} /> Ver carrito
              </Link>
            ) : !variante || faltaPersonalizacion ? (
              <button type="button" className="btn btn-primario" onClick={() => zonaCompra.current?.scrollIntoView({ behavior: "smooth", block: "center" })}>
                {!variante ? "Elegí una opción" : "Personalizar"}
              </button>
            ) : (
              <button type="button" onClick={agregar} disabled={!disponible || pendiente} className="btn btn-primario">
                <Icono nombre="bolsa" tamano={18} />
                {!disponible ? "Agotado" : pendiente ? "Agregando…" : "Agregar"}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Disponibilidad({ variante, p, mostrarStock }: { variante?: VariantePublica; p: ProductoPublico; mostrarStock: boolean }) {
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
