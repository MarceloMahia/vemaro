"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";
import { guardarBloque, guardarPagina } from "@/app/admin/contenido/acciones";
import { CampoImagen } from "@/components/admin/SubirImagen";
import { BotonEnviar } from "@/components/ui/BotonEnviar";
import { Markdown } from "@/components/ui/Markdown";
import type { Bloque, EstadoAccion, Pagina } from "@/lib/tipos";
import { Formulario } from "@/components/ui/Formulario";

const ICONOS_BENEFICIOS: [string, string][] = [["hand", "Mano"], ["leaf", "Hoja"], ["truck", "Camión"], ["lock", "Candado"], ["gift", "Regalo"], ["flame", "Llama"], ["corazon", "Corazón"], ["tarjeta", "Tarjeta"], ["reloj", "Reloj"], ["brillo", "Brillo"], ["vela", "Vela"], ["whatsapp", "WhatsApp"], ["caja", "Caja"]];

function Texto({ nombre, etiqueta, valor, area, ayuda }: { nombre: string; etiqueta: string; valor?: string | null; area?: boolean; ayuda?: string }) {
  return (
    <label className="block">
      <span className="rotulo">{etiqueta}</span>
      {area ? <textarea name={nombre} defaultValue={valor ?? ""} className="campo min-h-24" /> : <input name={nombre} defaultValue={valor ?? ""} className="campo" />}
      {ayuda && <span className="ayuda block">{ayuda}</span>}
    </label>
  );
}

/** Editor de un bloque de la portada. Cada bloque muestra solo los campos que usa. */
export function FormBloque({ clave, bloque, campos }: { clave: string; bloque?: Bloque; campos: ("titulo" | "subtitulo" | "cuerpo" | "imagen" | "enlace")[] }) {
  const [estado, accion] = useActionState<EstadoAccion, FormData>(guardarBloque, {});
  const datos = (bloque?.datos ?? {}) as Record<string, unknown>;
  const items = (datos.items as { icono: string; titulo: string; texto: string }[] | undefined) ?? [];
  const pasos = (datos.pasos as string[] | undefined) ?? [];
  return (
    <Formulario accion={accion} className="space-y-4">
      <input type="hidden" name="clave" value={clave} />
      <div className="grid gap-4 sm:grid-cols-2">
        {campos.includes("titulo") && <div className="sm:col-span-2"><Texto nombre="titulo" etiqueta="Título" valor={bloque?.titulo} /></div>}
        {campos.includes("subtitulo") && <div className="sm:col-span-2"><Texto nombre="subtitulo" etiqueta="Subtítulo" valor={bloque?.subtitulo} area /></div>}
        {campos.includes("cuerpo") && <div className="sm:col-span-2"><Texto nombre="cuerpo" etiqueta="Texto" valor={bloque?.cuerpo} area /></div>}
        {campos.includes("imagen") && <div className="sm:col-span-2"><CampoImagen nombre="imagen_url" valor={bloque?.imagen_url} carpeta="contenido" etiqueta="Imagen" ayuda="Foto vertical, idealmente de 1200 × 1500 px o más." /></div>}
        {campos.includes("enlace") && (<><Texto nombre="enlace_texto" etiqueta="Texto del botón" valor={bloque?.enlace_texto} /><Texto nombre="enlace_url" etiqueta="Enlace del botón" valor={bloque?.enlace_url} ayuda="Ej.: /productos o /categoria/velas" /></>)}
        {clave === "portada" && (
          <>
            <Texto nombre="datos.etiqueta" etiqueta="Etiqueta sobre el título" valor={datos.etiqueta as string} />
            <span className="hidden sm:block" />
            <Texto nombre="datos.enlace_secundario_texto" etiqueta="Texto del segundo botón" valor={datos.enlace_secundario_texto as string} />
            <Texto nombre="datos.enlace_secundario_url" etiqueta="Enlace del segundo botón" valor={datos.enlace_secundario_url as string} />
          </>
        )}
      </div>
      {clave === "beneficios" && (
        <div className="grid gap-3 sm:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <fieldset key={i} className="space-y-2 rounded-lg border border-linea p-3">
              <legend className="px-1 text-sm font-medium">Beneficio {i + 1}</legend>
              <select name={`datos.icono.${i}`} defaultValue={items[i]?.icono ?? "hand"} className="campo" aria-label={`Ícono del beneficio ${i + 1}`}>
                {ICONOS_BENEFICIOS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
              </select>
              <input name={`datos.titulo.${i}`} defaultValue={items[i]?.titulo ?? ""} className="campo" placeholder="Título" aria-label={`Título del beneficio ${i + 1}`} />
              <input name={`datos.texto.${i}`} defaultValue={items[i]?.texto ?? ""} className="campo" placeholder="Texto breve" aria-label={`Texto del beneficio ${i + 1}`} />
            </fieldset>
          ))}
        </div>
      )}
      {clave === "personalizados" && (
        <fieldset className="space-y-2">
          <legend className="rotulo">Pasos (opcional)</legend>
          {[0, 1, 2, 3].map((i) => <input key={i} name={`datos.paso.${i}`} defaultValue={pasos[i] ?? ""} className="campo" placeholder={`Paso ${i + 1}`} aria-label={`Paso ${i + 1}`} />)}
        </fieldset>
      )}
      <label className="flex items-center gap-3 text-sm"><input type="checkbox" name="activo" defaultChecked={bloque?.activo ?? true} className="accent-[var(--salvia)]" /> Visible en la tienda</label>
      <div className="flex items-center justify-between gap-3">
        <span role="status" className={`text-sm ${estado.error ? "text-peligro" : "text-exito"}`}>{estado.error ?? estado.mensaje}</span>
        <BotonEnviar className="btn btn-primario btn-chico">Guardar</BotonEnviar>
      </div>
    </Formulario>
  );
}

export function FormPagina({ pagina }: { pagina?: Pagina }) {
  const router = useRouter();
  const [estado, accion] = useActionState<EstadoAccion & { slug?: string }, FormData>(async (prev, fd) => {
    const r = await guardarPagina(prev, fd);
    if (r.ok && r.slug && r.slug !== pagina?.slug) router.replace(`/admin/contenido/paginas/${r.slug}`);
    return r;
  }, {});
  const [cuerpo, setCuerpo] = useState(pagina?.cuerpo ?? "");
  const [vista, setVista] = useState(false);
  const err = (k: string) => estado.errores?.[k]?.[0];
  return (
    <Formulario accion={accion} className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="space-y-4 rounded-xl border border-linea bg-superficie p-5 shadow-suave">
        {pagina && <input type="hidden" name="slug_original" value={pagina.slug} />}
        <label className="block"><span className="rotulo">Título</span><input name="titulo" defaultValue={pagina?.titulo} className="campo" aria-invalid={!!err("titulo")} />{err("titulo") && <span className="error-campo block">{err("titulo")}</span>}</label>
        <label className="block"><span className="rotulo">Resumen</span><input name="resumen" defaultValue={pagina?.resumen ?? ""} className="campo" /></label>
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="rotulo !mb-0">Contenido</span>
            <button type="button" className="text-sm text-salvia hover:underline" onClick={() => setVista((v) => !v)}>{vista ? "Editar" : "Vista previa"}</button>
          </div>
          {vista ? <div className="min-h-72 rounded-xl border border-linea p-4"><Markdown texto={cuerpo} /></div> : (
            <textarea name="cuerpo" value={cuerpo} onChange={(e) => setCuerpo(e.target.value)} className="campo min-h-96 font-mono text-sm" />
          )}
          {vista && <input type="hidden" name="cuerpo" value={cuerpo} />}
          <p className="ayuda">Formato: «## Subtítulo», «- elemento de lista», «**negrita**» y «[texto](/enlace)». Dejá una línea en blanco entre párrafos.</p>
        </div>
      </div>
      <aside className="space-y-4 rounded-xl border border-linea bg-superficie p-5 shadow-suave xl:self-start">
        <label className="block"><span className="rotulo">Dirección</span><span className="flex items-center gap-1 text-sm text-tinta-suave">/<input name="slug" defaultValue={pagina?.slug} className="campo" aria-invalid={!!err("slug")} /></span>{err("slug") && <span className="error-campo block">{err("slug")}</span>}</label>
        <label className="flex items-center gap-3 text-sm"><input type="checkbox" name="publicada" defaultChecked={pagina?.publicada ?? true} className="accent-[var(--salvia)]" /> Publicada</label>
        <label className="flex items-center gap-3 text-sm"><input type="checkbox" name="en_pie" defaultChecked={pagina?.en_pie ?? true} className="accent-[var(--salvia)]" /> Enlace en el pie de página</label>
        <label className="block"><span className="rotulo">Orden en el pie</span><input type="number" name="orden" min={0} defaultValue={pagina?.orden ?? 100} className="campo" /></label>
        <label className="block"><span className="rotulo">Título para Google</span><input name="seo_titulo" defaultValue={pagina?.seo_titulo ?? ""} maxLength={70} className="campo" /></label>
        <label className="block"><span className="rotulo">Descripción para Google</span><textarea name="seo_descripcion" defaultValue={pagina?.seo_descripcion ?? ""} maxLength={170} className="campo min-h-20" /></label>
        <span role="status" className={`block text-sm ${estado.error ? "text-peligro" : "text-exito"}`}>{estado.error ?? estado.mensaje}</span>
        <BotonEnviar className="btn btn-primario w-full">Guardar página</BotonEnviar>
      </aside>
    </Formulario>
  );
}
