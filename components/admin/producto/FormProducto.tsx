"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useTransition } from "react";
import { guardarProducto } from "@/app/admin/productos/acciones";
import { subirArchivo } from "@/components/admin/SubirImagen";
import { Icono } from "@/components/ui/Icono";
import { MODOS_STOCK } from "@/lib/formato";
import type { DatosProducto, DatosVariante } from "@/lib/validaciones/producto";

export type CategoriaOpcion = { id: string; nombre: string; padre_id: string | null };
export type AtributoOpcion = { id: string; nombre: string; slug: string; tipo: "seleccion" | "color" | "texto"; unidad: string | null; valores: { id: string; valor: string; color_hex: string | null }[] };
type Imagen = DatosProducto["imagenes"][number];

const VACIO: DatosProducto = {
  id: null, nombre: "", slug: "", descripcion_corta: "", descripcion: "", precio: 0, precio_promocional: null,
  estado: "borrador", destacado: false, modo_stock: "inmediato", dias_elaboracion: null, personalizable: false,
  personalizacion_instrucciones: "", personalizacion_obligatoria: false, etiquetas: [], seo_titulo: "", seo_descripcion: "",
  categorias: [], categoria_principal: null, atributos: [], imagenes: [],
  variantes: [{ id: null, nombre: "", sku: "", precio: null, precio_promocional: null, stock: 0, stock_minimo: 0, activa: true, valores: [], imagen_indice: null }],
};

const clave = (valores: { atributo_id: string; valor_id: string }[]) => valores.map((v) => v.valor_id).sort().join("|");

export function FormProducto({ inicial, categorias, atributos, urlPublica }: { inicial?: DatosProducto; categorias: CategoriaOpcion[]; atributos: AtributoOpcion[]; urlPublica?: string }) {
  const router = useRouter();
  const [p, setP] = useState<DatosProducto>(inicial ?? VACIO);
  const [errores, setErrores] = useState<Record<string, string[]>>({});
  const [error, setError] = useState<string | null>(null);
  const [guardado, setGuardado] = useState(false);
  const [pendiente, iniciar] = useTransition();
  const [subiendo, setSubiendo] = useState(0);
  const [errorFoto, setErrorFoto] = useState<string | null>(null);
  const archivos = useRef<HTMLInputElement>(null);
  const [etiquetaNueva, setEtiquetaNueva] = useState("");

  const atributosVariante = atributos.filter((a) => a.tipo !== "texto");
  const usadosEnVariantes = useMemo(() => [...new Set(p.variantes.flatMap((v) => v.valores.map((x) => x.atributo_id)))], [p.variantes]);
  const [conOpciones, setConOpciones] = useState(usadosEnVariantes.length > 0);
  const [opciones, setOpciones] = useState<Record<string, string[]>>(() => {
    const o: Record<string, string[]> = {};
    for (const v of (inicial ?? VACIO).variantes) for (const x of v.valores) o[x.atributo_id] = [...new Set([...(o[x.atributo_id] ?? []), x.valor_id])];
    return o;
  });

  const cambiar = <K extends keyof DatosProducto>(k: K, v: DatosProducto[K]) => { setP((x) => ({ ...x, [k]: v })); setGuardado(false); };
  const err = (k: string) => errores[k]?.[0];
  const nombreValor = (atributoId: string, valorId: string) => atributos.find((a) => a.id === atributoId)?.valores.find((v) => v.id === valorId)?.valor ?? "";

  // ---- Fotos
  const subir = async (lista: FileList | null) => {
    if (!lista?.length) return;
    setErrorFoto(null);
    const files = Array.from(lista).slice(0, 20 - p.imagenes.length);
    setSubiendo((n) => n + files.length);
    for (const f of files) {
      try {
        const r = await subirArchivo(f, "productos");
        setP((x) => ({ ...x, imagenes: [...x.imagenes, { id: null, url: r.url, ruta: r.ruta, alt: "", ancho: r.ancho, alto: r.alto }] }));
      } catch (e) {
        setErrorFoto(`${f.name}: ${(e as Error).message}`);
      } finally {
        setSubiendo((n) => n - 1);
      }
    }
  };
  const moverFoto = (i: number, d: number) => setP((x) => {
    const lista = [...x.imagenes];
    const j = i + d;
    if (j < 0 || j >= lista.length) return x;
    [lista[i], lista[j]] = [lista[j], lista[i]];
    return { ...x, imagenes: lista, variantes: x.variantes.map((v) => ({ ...v, imagen_indice: v.imagen_indice === i ? j : v.imagen_indice === j ? i : v.imagen_indice })) };
  });
  const quitarFoto = (i: number) => setP((x) => ({
    ...x,
    imagenes: x.imagenes.filter((_, k) => k !== i),
    variantes: x.variantes.map((v) => ({ ...v, imagen_indice: v.imagen_indice == null || v.imagen_indice === i ? null : v.imagen_indice > i ? v.imagen_indice - 1 : v.imagen_indice })),
  }));

  // ---- Variantes
  const generarCombinaciones = () => {
    const ids = Object.keys(opciones).filter((a) => opciones[a]?.length);
    if (!ids.length) return;
    let combos: { atributo_id: string; valor_id: string }[][] = [[]];
    for (const a of ids) combos = combos.flatMap((c) => opciones[a].map((v) => [...c, { atributo_id: a, valor_id: v }]));
    if (combos.length > 100) { setError("Son más de 100 combinaciones. Elegí menos valores."); return; }
    setP((x) => {
      const existentes = new Map(x.variantes.map((v) => [clave(v.valores), v]));
      const base = x.variantes[0];
      return {
        ...x,
        variantes: combos.map((valores) => existentes.get(clave(valores)) ?? {
          id: null, nombre: "", sku: "", precio: null, precio_promocional: null, stock: 0, stock_minimo: base?.stock_minimo ?? 0, activa: true, valores, imagen_indice: null,
        }),
      };
    });
  };
  const cambiarVariante = (i: number, cambios: Partial<DatosVariante>) => setP((x) => ({ ...x, variantes: x.variantes.map((v, k) => (k === i ? { ...v, ...cambios } : v)) }));

  // ---- Atributos descriptivos
  const atributoDescriptivo = (id: string) => p.atributos.find((a) => a.atributo_id === id);
  const setAtributo = (id: string, cambios: { valor_ids?: string[]; valor_texto?: string }) => setP((x) => {
    const otros = x.atributos.filter((a) => a.atributo_id !== id);
    const actual = x.atributos.find((a) => a.atributo_id === id) ?? { atributo_id: id, valor_ids: [], valor_texto: "" };
    const nuevo = { ...actual, ...cambios };
    return { ...x, atributos: nuevo.valor_ids.length || nuevo.valor_texto ? [...otros, nuevo] : otros };
  });

  const guardar = (estado?: DatosProducto["estado"]) => {
    setError(null);
    setErrores({});
    const datos: DatosProducto = { ...p, estado: estado ?? p.estado };
    if (!conOpciones) datos.variantes = [{ ...datos.variantes[0], valores: [], nombre: datos.variantes[0]?.nombre ?? "" }];
    iniciar(async () => {
      const r = await guardarProducto(datos);
      if (!r.ok) {
        setError(r.error ?? "No se pudo guardar.");
        setErrores(r.errores ?? {});
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      if (!p.id) {
        // La página «Nuevo producto» queda guardada en segundo plano: se vacía para que la próxima alta empiece de cero.
        setP(VACIO);
        setOpciones({});
        setConOpciones(false);
        router.replace(`/admin/productos/${r.id}?guardado=1`);
        return;
      }
      setGuardado(true);
      setP((x) => ({ ...x, estado: datos.estado }));
      router.refresh();
    });
  };

  const raices = categorias.filter((c) => !c.padre_id);
  const tituloSeo = p.seo_titulo || p.nombre || "Nombre del producto";
  const descSeo = p.seo_descripcion || p.descripcion_corta || "La descripción corta aparece acá en los resultados de búsqueda.";

  return (
    <div className="space-y-6 pb-28">
      {error && (
        <div role="alert" className="rounded-xl bg-peligro-suave px-4 py-3 text-sm text-peligro">
          <p className="font-medium">{error}</p>
          {Object.entries(errores).length > 0 && (
            <ul className="mt-1 list-disc pl-5">{Object.entries(errores).slice(0, 6).map(([k, v]) => <li key={k}>{v[0]}</li>)}</ul>
          )}
        </div>
      )}
      {guardado && <p role="status" className="rounded-xl bg-exito-suave px-4 py-3 text-sm text-exito">Cambios guardados. {p.estado === "publicado" ? "Ya se ven en la tienda." : "El producto no está publicado."}</p>}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-6">
          <Seccion titulo="1. Información básica">
            <Campo etiqueta="Nombre" error={err("nombre")} requerido>
              <input className="campo" value={p.nombre} onChange={(e) => cambiar("nombre", e.target.value)} maxLength={120} placeholder="Ej.: Vela de soja Flores Blancas" aria-invalid={!!err("nombre")} />
            </Campo>
            <Campo etiqueta="Descripción corta" ayuda={`Se ve en el listado y en Google. ${p.descripcion_corta.length}/300`} error={err("descripcion_corta")}>
              <textarea className="campo min-h-20" value={p.descripcion_corta} onChange={(e) => cambiar("descripcion_corta", e.target.value)} maxLength={300} />
            </Campo>
            <Campo etiqueta="Descripción detallada" ayuda="Podés usar ## para subtítulos, - para listas y **negrita**." error={err("descripcion")}>
              <textarea className="campo min-h-48" value={p.descripcion} onChange={(e) => cambiar("descripcion", e.target.value)} maxLength={10000} />
            </Campo>
          </Seccion>

          <Seccion titulo="2. Fotos" ayuda="La primera es la principal. Se optimizan solas (WEBP, sin datos de ubicación).">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {p.imagenes.map((img: Imagen, i) => (
                <div key={img.url} className={`overflow-hidden rounded-xl border bg-superficie ${i === 0 ? "border-salvia ring-2 ring-salvia-suave" : "border-linea"}`}>
                  <div className="relative aspect-square bg-superficie-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img.url} alt={img.alt || p.nombre} className="h-full w-full object-cover" />
                    {i === 0 && <span className="absolute top-2 left-2 rounded-full bg-salvia px-2 py-0.5 text-xs text-sobre-salvia">Principal</span>}
                  </div>
                  <div className="space-y-2 p-2">
                    <input className="campo min-h-8 py-1 text-xs" placeholder="Texto alternativo" value={img.alt ?? ""} maxLength={200} aria-label={`Texto alternativo de la foto ${i + 1}`}
                      onChange={(e) => setP((x) => ({ ...x, imagenes: x.imagenes.map((m, k) => (k === i ? { ...m, alt: e.target.value } : m)) }))} />
                    <div className="flex justify-between">
                      <span className="flex">
                        <button type="button" className="btn btn-fantasma btn-icono !min-h-8 !min-w-8 !p-1" disabled={i === 0} onClick={() => moverFoto(i, -1)} aria-label="Mover antes"><Icono nombre="izquierda" tamano={16} /></button>
                        <button type="button" className="btn btn-fantasma btn-icono !min-h-8 !min-w-8 !p-1" disabled={i === p.imagenes.length - 1} onClick={() => moverFoto(i, 1)} aria-label="Mover después"><Icono nombre="derecha" tamano={16} /></button>
                      </span>
                      {i > 0 && <button type="button" className="text-xs text-salvia hover:underline" onClick={() => { for (let k = i; k > 0; k--) moverFoto(k, -1); }}>Hacer principal</button>}
                      <button type="button" className="btn btn-fantasma btn-icono !min-h-8 !min-w-8 !p-1 text-peligro" onClick={() => quitarFoto(i)} aria-label={`Quitar foto ${i + 1}`}><Icono nombre="borrar" tamano={16} /></button>
                    </div>
                  </div>
                </div>
              ))}
              {p.imagenes.length < 20 && (
                <button type="button" onClick={() => archivos.current?.click()}
                  onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); subir(e.dataTransfer.files); }}
                  className="flex aspect-square flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-linea text-sm text-tinta-suave hover:border-salvia hover:text-salvia">
                  <Icono nombre="subir" tamano={24} />
                  {subiendo > 0 ? `Subiendo ${subiendo}…` : "Subir fotos"}
                  <span className="text-xs">o arrastralas acá</span>
                </button>
              )}
            </div>
            <input ref={archivos} type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" aria-label="Elegir fotos" onChange={(e) => { subir(e.target.files); e.target.value = ""; }} />
            {errorFoto && <p className="error-campo" role="alert">{errorFoto}</p>}
          </Seccion>

          <Seccion titulo="3. Precio">
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo etiqueta="Precio" error={err("precio")} requerido>
                <EntradaDinero valor={p.precio} alCambiar={(v) => cambiar("precio", v ?? 0)} />
              </Campo>
              <Campo etiqueta="Precio promocional" ayuda="Opcional. Se muestra con el anterior tachado." error={err("precio_promocional")}>
                <EntradaDinero valor={p.precio_promocional} alCambiar={(v) => cambiar("precio_promocional", v)} opcional />
              </Campo>
            </div>
            {p.precio_promocional !== null && p.precio > 0 && p.precio_promocional < p.precio && (
              <p className="text-sm text-exito">Descuento del {Math.round((1 - p.precio_promocional / p.precio) * 100)} %</p>
            )}
          </Seccion>

          <Seccion titulo="4. Stock y variantes">
            <fieldset>
              <legend className="rotulo">¿Cómo se vende?</legend>
              <div className="grid gap-2 sm:grid-cols-3">
                {Object.entries(MODOS_STOCK).map(([k, m]) => (
                  <label key={k} className={`cursor-pointer rounded-xl border p-3 text-sm ${p.modo_stock === k ? "border-salvia bg-salvia-suave/60" : "border-linea"}`}>
                    <input type="radio" name="modo_stock" value={k} checked={p.modo_stock === k} onChange={() => cambiar("modo_stock", k as DatosProducto["modo_stock"])} className="sr-only" />
                    <span className="block font-medium">{m.nombre}</span>
                    <span className="block text-xs text-tinta-suave">{m.ayuda}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            {p.modo_stock !== "inmediato" && (
              <Campo etiqueta="Tiempo de elaboración (días)" ayuda="Se muestra en la ficha del producto.">
                <input type="number" min={0} max={365} className="campo w-40" value={p.dias_elaboracion ?? ""} onChange={(e) => cambiar("dias_elaboracion", e.target.value === "" ? null : Math.max(0, Math.trunc(+e.target.value)))} />
              </Campo>
            )}

            <label className="flex items-center gap-3 text-sm font-medium">
              <input type="checkbox" checked={conOpciones} onChange={(e) => setConOpciones(e.target.checked)} className="h-4 w-4 accent-[var(--salvia)]" />
              Este producto tiene opciones (aroma, color, tamaño…)
            </label>

            {!conOpciones ? (
              <div className="grid gap-4 sm:grid-cols-3">
                <Campo etiqueta="SKU / código" ayuda="Opcional"><input className="campo" value={p.variantes[0]?.sku ?? ""} onChange={(e) => cambiarVariante(0, { sku: e.target.value })} maxLength={40} /></Campo>
                {p.modo_stock !== "bajo_pedido" && (
                  <>
                    <Campo etiqueta={p.id ? "Stock actual" : "Stock inicial"} ayuda={p.id ? "Si lo cambiás, queda registrado como ajuste." : undefined}>
                      <input type="number" min={0} className="campo" value={p.variantes[0]?.stock ?? 0} onChange={(e) => cambiarVariante(0, { stock: Math.max(0, Math.trunc(+e.target.value || 0)) })} />
                    </Campo>
                    <Campo etiqueta="Avisar con stock menor o igual a"><input type="number" min={0} className="campo" value={p.variantes[0]?.stock_minimo ?? 0} onChange={(e) => cambiarVariante(0, { stock_minimo: Math.max(0, Math.trunc(+e.target.value || 0)) })} /></Campo>
                  </>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {atributosVariante.length === 0 && <p className="text-sm text-tinta-suave">Primero creá atributos en <Link href="/admin/atributos" className="text-salvia underline">Atributos</Link>.</p>}
                <div className="grid gap-3 sm:grid-cols-2">
                  {atributosVariante.map((a) => (
                    <fieldset key={a.id} className="rounded-xl border border-linea p-3">
                      <legend className="px-1 text-sm font-medium">{a.nombre}</legend>
                      <div className="flex flex-wrap gap-1.5">
                        {a.valores.map((v) => {
                          const marcado = opciones[a.id]?.includes(v.id) ?? false;
                          return (
                            <button key={v.id} type="button" aria-pressed={marcado}
                              onClick={() => setOpciones((o) => ({ ...o, [a.id]: marcado ? (o[a.id] ?? []).filter((x) => x !== v.id) : [...(o[a.id] ?? []), v.id] }))}
                              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs ${marcado ? "border-salvia bg-salvia text-sobre-salvia" : "border-linea hover:border-tinta/40"}`}>
                              {v.color_hex && <span className="h-3 w-3 rounded-full border border-black/10" style={{ background: v.color_hex }} />}
                              {v.valor}
                            </button>
                          );
                        })}
                      </div>
                    </fieldset>
                  ))}
                </div>
                <button type="button" className="btn btn-secundario btn-chico" onClick={generarCombinaciones}><Icono nombre="actualizar" tamano={16} /> Generar variantes con lo elegido</button>
                <div className="overflow-x-auto rounded-xl border border-linea">
                  <table className="w-full min-w-[44rem] text-sm [&_td]:px-2 [&_td]:py-2 [&_th]:px-2 [&_th]:py-2 [&_th]:text-left [&_th]:text-xs [&_th]:font-medium [&_th]:text-tinta-suave">
                    <thead className="bg-superficie-2/60"><tr><th>Variante</th><th>SKU</th><th>Precio propio</th>{p.modo_stock !== "bajo_pedido" && <><th>Stock</th><th>Mínimo</th></>}<th>Foto</th><th>Activa</th><th /></tr></thead>
                    <tbody>
                      {p.variantes.map((v, i) => (
                        <tr key={clave(v.valores) || i} className="border-t border-linea">
                          <td className="min-w-40 font-medium">{v.valores.map((x) => nombreValor(x.atributo_id, x.valor_id)).join(" / ") || <input className="campo min-h-8 py-1 text-sm" value={v.nombre ?? ""} placeholder="Nombre" onChange={(e) => cambiarVariante(i, { nombre: e.target.value })} />}</td>
                          <td><input className="campo min-h-8 w-28 py-1 text-sm" value={v.sku ?? ""} onChange={(e) => cambiarVariante(i, { sku: e.target.value })} aria-label="SKU" /></td>
                          <td><EntradaDinero chico valor={v.precio ?? null} opcional alCambiar={(x) => cambiarVariante(i, { precio: x })} marcador={p.precio.toLocaleString("es-AR")} /></td>
                          {p.modo_stock !== "bajo_pedido" && (
                            <>
                              <td><input type="number" min={0} className="campo min-h-8 w-20 py-1 text-sm" value={v.stock ?? 0} onChange={(e) => cambiarVariante(i, { stock: Math.max(0, Math.trunc(+e.target.value || 0)) })} aria-label="Stock" /></td>
                              <td><input type="number" min={0} className="campo min-h-8 w-16 py-1 text-sm" value={v.stock_minimo ?? 0} onChange={(e) => cambiarVariante(i, { stock_minimo: Math.max(0, Math.trunc(+e.target.value || 0)) })} aria-label="Stock mínimo" /></td>
                            </>
                          )}
                          <td>
                            <select className="campo min-h-8 w-24 py-1 text-sm" value={v.imagen_indice ?? ""} onChange={(e) => cambiarVariante(i, { imagen_indice: e.target.value === "" ? null : +e.target.value })} aria-label="Foto de la variante">
                              <option value="">—</option>
                              {p.imagenes.map((_, k) => <option key={k} value={k}>Foto {k + 1}</option>)}
                            </select>
                          </td>
                          <td><input type="checkbox" checked={v.activa} onChange={(e) => cambiarVariante(i, { activa: e.target.checked })} className="accent-[var(--salvia)]" aria-label="Activa" /></td>
                          <td><button type="button" className="text-tinta-suave hover:text-peligro" disabled={p.variantes.length === 1} onClick={() => setP((x) => ({ ...x, variantes: x.variantes.filter((_, k) => k !== i) }))} aria-label="Quitar variante"><Icono nombre="borrar" tamano={16} /></button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="ayuda">«Precio propio» vacío = usa el precio del producto. Una variante que ya se vendió no se borra: se desactiva.</p>
              </div>
            )}
          </Seccion>

          <Seccion titulo="5. Características" ayuda="Opcionales. Las marcadas como filtrables aparecen como filtros en la tienda.">
            <div className="grid gap-4 sm:grid-cols-2">
              {atributos.filter((a) => !(conOpciones && opciones[a.id]?.length)).map((a) => (
                <div key={a.id}>
                  <span className="rotulo">{a.nombre}{a.unidad ? ` (${a.unidad})` : ""}</span>
                  {a.tipo === "texto" ? (
                    <input className="campo" value={atributoDescriptivo(a.id)?.valor_texto ?? ""} maxLength={120} onChange={(e) => setAtributo(a.id, { valor_texto: e.target.value })} aria-label={a.nombre} />
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {a.valores.map((v) => {
                        const marcado = atributoDescriptivo(a.id)?.valor_ids.includes(v.id) ?? false;
                        const actuales = atributoDescriptivo(a.id)?.valor_ids ?? [];
                        return (
                          <button key={v.id} type="button" aria-pressed={marcado} onClick={() => setAtributo(a.id, { valor_ids: marcado ? actuales.filter((x) => x !== v.id) : [...actuales, v.id] })}
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs ${marcado ? "border-tinta bg-tinta text-fondo" : "border-linea hover:border-tinta/40"}`}>
                            {v.color_hex && <span className="h-3 w-3 rounded-full border border-black/10" style={{ background: v.color_hex }} />}
                            {v.valor}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Seccion>

          <Seccion titulo="6. Personalización">
            <label className="flex items-center gap-3 text-sm font-medium">
              <input type="checkbox" checked={p.personalizable} onChange={(e) => { cambiar("personalizable", e.target.checked); if (!e.target.checked) cambiar("personalizacion_obligatoria", false); }} className="h-4 w-4 accent-[var(--salvia)]" />
              El cliente puede personalizarlo (nombre, frase, colores…)
            </label>
            {p.personalizable && (
              <>
                <Campo etiqueta="Instrucciones para el cliente" ayuda="Ej.: Escribí el nombre para la etiqueta (máximo 40 caracteres).">
                  <input className="campo" value={p.personalizacion_instrucciones} maxLength={500} onChange={(e) => cambiar("personalizacion_instrucciones", e.target.value)} />
                </Campo>
                <label className="flex items-center gap-3 text-sm">
                  <input type="checkbox" checked={p.personalizacion_obligatoria} onChange={(e) => cambiar("personalizacion_obligatoria", e.target.checked)} className="accent-[var(--salvia)]" />
                  Obligatoria para poder comprarlo
                </label>
              </>
            )}
          </Seccion>

          <Seccion titulo="7. Buscadores (SEO)" ayuda="Si lo dejás vacío se usan el nombre y la descripción corta.">
            <div className="rounded-xl border border-linea bg-superficie-2/40 p-4">
              <p className="truncate text-xs text-exito">{urlPublica ?? "tutienda.com/producto/…"}</p>
              <p className="truncate text-lg text-info">{tituloSeo}</p>
              <p className="line-clamp-2 text-sm text-tinta-suave">{descSeo}</p>
            </div>
            <Campo etiqueta={`Título para Google (${p.seo_titulo.length}/70)`} error={err("seo_titulo")}><input className="campo" value={p.seo_titulo} maxLength={70} onChange={(e) => cambiar("seo_titulo", e.target.value)} /></Campo>
            <Campo etiqueta={`Descripción para Google (${p.seo_descripcion.length}/170)`} error={err("seo_descripcion")}><textarea className="campo min-h-20" value={p.seo_descripcion} maxLength={170} onChange={(e) => cambiar("seo_descripcion", e.target.value)} /></Campo>
            <Campo etiqueta="Dirección web (slug)" ayuda="Se genera sola a partir del nombre. Cambiarla rompe los enlaces viejos." error={err("slug")}><input className="campo" value={p.slug} maxLength={80} onChange={(e) => cambiar("slug", e.target.value)} placeholder="se-genera-sola" /></Campo>
          </Seccion>
        </div>

        <aside className="space-y-6 xl:sticky xl:top-20 xl:self-start">
          <Seccion titulo="Publicación">
            <Campo etiqueta="Estado">
              <select className="campo" value={p.estado} onChange={(e) => cambiar("estado", e.target.value as DatosProducto["estado"])}>
                <option value="borrador">Borrador (no se ve)</option>
                <option value="publicado">Publicado</option>
                <option value="archivado">Archivado</option>
              </select>
            </Campo>
            <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={p.destacado} onChange={(e) => cambiar("destacado", e.target.checked)} className="accent-[var(--salvia)]" /> Destacado en la portada</label>
            {urlPublica && p.estado === "publicado" && <a href={urlPublica} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-salvia hover:underline">Ver en la tienda <Icono nombre="externo" tamano={14} /></a>}
          </Seccion>

          <Seccion titulo="Categorías" ayuda="La marcada con ● es la principal (migas de pan y URL).">
            {err("categorias") && <p className="error-campo">{err("categorias")}</p>}
            <ul className="max-h-80 space-y-1 overflow-y-auto text-sm">
              {raices.map((r) => [r, ...categorias.filter((c) => c.padre_id === r.id)]).flat().map((c) => {
                const marcada = p.categorias.includes(c.id);
                return (
                  <li key={c.id} className={`flex items-center gap-2 ${c.padre_id ? "pl-5" : ""}`}>
                    <input id={`cat-${c.id}`} type="checkbox" checked={marcada} className="accent-[var(--salvia)]"
                      onChange={(e) => {
                        const lista = e.target.checked ? [...p.categorias, c.id] : p.categorias.filter((x) => x !== c.id);
                        setP((x) => ({ ...x, categorias: lista, categoria_principal: lista.includes(x.categoria_principal ?? "") ? x.categoria_principal : (lista[0] ?? null) }));
                      }} />
                    <label htmlFor={`cat-${c.id}`} className="flex-1">{c.nombre}</label>
                    {marcada && (
                      <button type="button" onClick={() => cambiar("categoria_principal", c.id)} className={`text-xs ${p.categoria_principal === c.id ? "text-salvia" : "text-tinta-suave/50 hover:text-tinta"}`} aria-label={`Hacer principal ${c.nombre}`} aria-pressed={p.categoria_principal === c.id}>●</button>
                    )}
                  </li>
                );
              })}
            </ul>
          </Seccion>

          <Seccion titulo="Etiquetas" ayuda="Palabras para la búsqueda: regalo, navidad, souvenir…">
            <div className="flex flex-wrap gap-1.5">
              {p.etiquetas.map((t) => (
                <span key={t} className="inline-flex items-center gap-1 rounded-full bg-superficie-2 px-2.5 py-1 text-xs">
                  {t}<button type="button" onClick={() => cambiar("etiquetas", p.etiquetas.filter((x) => x !== t))} aria-label={`Quitar etiqueta ${t}`}><Icono nombre="cerrar" tamano={12} /></button>
                </span>
              ))}
            </div>
            <input className="campo" value={etiquetaNueva} placeholder="Escribí y apretá Enter" maxLength={40} onChange={(e) => setEtiquetaNueva(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== "Enter" && e.key !== ",") return;
                e.preventDefault();
                const t = etiquetaNueva.trim().toLowerCase();
                if (t && !p.etiquetas.includes(t) && p.etiquetas.length < 20) cambiar("etiquetas", [...p.etiquetas, t]);
                setEtiquetaNueva("");
              }} aria-label="Nueva etiqueta" />
          </Seccion>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-linea bg-superficie/95 px-4 py-3 backdrop-blur lg:left-64">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-end gap-2">
          <Link href="/admin/productos" className="btn btn-fantasma btn-chico mr-auto">Volver al listado</Link>
          {p.estado !== "publicado" && <button type="button" className="btn btn-secundario" disabled={pendiente || subiendo > 0} onClick={() => guardar()}>{pendiente ? "Guardando…" : "Guardar borrador"}</button>}
          <button type="button" className="btn btn-primario" disabled={pendiente || subiendo > 0} onClick={() => guardar(p.estado === "publicado" ? "publicado" : "publicado")}>
            {pendiente ? "Guardando…" : p.estado === "publicado" ? "Guardar cambios" : "Guardar y publicar"}
          </button>
        </div>
      </div>
    </div>
  );
}

function Seccion({ titulo, ayuda, children }: { titulo: string; ayuda?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-linea bg-superficie p-5 shadow-suave">
      <h2 className="font-medium">{titulo}</h2>
      {ayuda && <p className="mt-0.5 text-sm text-tinta-suave">{ayuda}</p>}
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

function Campo({ etiqueta, ayuda, error, requerido, children }: { etiqueta: string; ayuda?: string; error?: string; requerido?: boolean; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="rotulo">{etiqueta}{requerido && <span className="text-peligro"> *</span>}</span>
      {children}
      {error ? <span className="error-campo block">{error}</span> : ayuda ? <span className="ayuda block">{ayuda}</span> : null}
    </label>
  );
}

function EntradaDinero({ valor, alCambiar, opcional, chico, marcador }: { valor: number | null; alCambiar: (v: number | null) => void; opcional?: boolean; chico?: boolean; marcador?: string }) {
  return (
    <span className="relative block">
      <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-tinta-suave">$</span>
      <input type="number" inputMode="decimal" min={0} step="0.01" className={`campo pl-7 ${chico ? "min-h-8 w-32 py-1 text-sm" : ""}`}
        value={valor ?? ""} placeholder={marcador ?? (opcional ? "—" : "0")}
        onChange={(e) => alCambiar(e.target.value === "" ? (opcional ? null : 0) : Math.max(0, Math.round(+e.target.value * 100) / 100))} />
    </span>
  );
}
