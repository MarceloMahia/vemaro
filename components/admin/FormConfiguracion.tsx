"use client";

import { useActionState } from "react";
import { guardarConfiguracion } from "@/app/admin/configuracion/acciones";
import { CampoImagen } from "@/components/admin/SubirImagen";
import { BotonEnviar } from "@/components/ui/BotonEnviar";
import type { Configuracion, EstadoAccion } from "@/lib/tipos";
import { Formulario } from "@/components/ui/Formulario";

function Campo({ n, e, v, ayuda, area, tipo = "text", errores }: { n: keyof Configuracion; e: string; v?: string | number | null; ayuda?: string; area?: boolean; tipo?: string; errores?: Record<string, string[] | undefined> }) {
  const error = errores?.[n]?.[0];
  return (
    <label className="block">
      <span className="rotulo">{e}</span>
      {area ? <textarea name={n} defaultValue={v ?? ""} className="campo min-h-20" aria-invalid={!!error} /> : <input name={n} type={tipo} defaultValue={v ?? ""} step={tipo === "number" ? "0.01" : undefined} className="campo" aria-invalid={!!error} />}
      {error ? <span className="error-campo block">{error}</span> : ayuda && <span className="ayuda block">{ayuda}</span>}
    </label>
  );
}

function Bloque({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return <section className="rounded-xl border border-linea bg-superficie p-5 shadow-suave"><h2 className="mb-4 font-medium">{titulo}</h2><div className="grid gap-4 sm:grid-cols-2">{children}</div></section>;
}

export function FormConfiguracion({ c }: { c: Configuracion }) {
  const [estado, accion] = useActionState<EstadoAccion, FormData>(guardarConfiguracion, {});
  return (
    <Formulario accion={accion} className="space-y-6 pb-24">
      {estado.error && <p role="alert" className="rounded-xl bg-peligro-suave px-4 py-3 text-sm text-peligro">{estado.error}</p>}
      {estado.ok && <p role="status" className="rounded-xl bg-exito-suave px-4 py-3 text-sm text-exito">{estado.mensaje}</p>}
      <Bloque titulo="Negocio">
        <Campo n="nombre_comercial" e="Nombre comercial" v={c.nombre_comercial} errores={estado.errores} />
        <Campo n="eslogan" e="Eslogan" v={c.eslogan} errores={estado.errores} />
        <div className="sm:col-span-2"><Campo n="descripcion" e="Descripción breve" v={c.descripcion} area ayuda="Aparece en el pie y en Google (máx. 300 caracteres)." errores={estado.errores} /></div>
        <div className="sm:col-span-2"><Campo n="palabras_clave" e="Palabras clave" v={c.palabras_clave} ayuda="Separadas por coma: velas artesanales, artesanías de yeso…" errores={estado.errores} /></div>
      </Bloque>
      <Bloque titulo="Marca">
        <CampoImagen nombre="logo_url" valor={c.logo_url} carpeta="marca" etiqueta="Logo" ayuda="PNG o WEBP con fondo transparente. Si no hay, se usa el nombre en letras." />
        <CampoImagen nombre="favicon_url" valor={c.favicon_url} carpeta="marca" etiqueta="Ícono de la pestaña (favicon)" ayuda="Cuadrado, 512 × 512 px." />
        <CampoImagen nombre="imagen_og_url" valor={c.imagen_og_url} carpeta="marca" etiqueta="Imagen para compartir en redes" ayuda="1200 × 630 px. Si no hay, se genera una con el nombre." />
        <div className="grid grid-cols-3 gap-3 sm:col-span-2">
          {(["color_primario", "color_secundario", "color_fondo"] as const).map((k, i) => (
            <label key={k} className="block"><span className="rotulo">{["Color principal", "Color de acento", "Color de fondo"][i]}</span>
              <input type="color" name={k} defaultValue={c[k]} className="h-11 w-full cursor-pointer rounded-lg border border-linea bg-superficie p-1" />
            </label>
          ))}
          <p className="ayuda col-span-3">El principal se usa en botones; el de acento en ofertas y avisos. Elegí tonos con buen contraste sobre el fondo.</p>
        </div>
      </Bloque>
      <Bloque titulo="Contacto y redes">
        <Campo n="whatsapp" e="WhatsApp" v={c.whatsapp} ayuda="Con código de país y área, sin + ni espacios: 5491123456789." errores={estado.errores} />
        <Campo n="whatsapp_mensaje" e="Mensaje inicial de WhatsApp" v={c.whatsapp_mensaje} errores={estado.errores} />
        <Campo n="email" e="Email" v={c.email} tipo="email" errores={estado.errores} />
        <Campo n="telefono" e="Teléfono" v={c.telefono} errores={estado.errores} />
        <Campo n="instagram" e="Instagram" v={c.instagram} ayuda="Usuario o enlace del perfil." errores={estado.errores} />
        <Campo n="tiktok" e="TikTok" v={c.tiktok} ayuda="Usuario o enlace del perfil." errores={estado.errores} />
        <Campo n="facebook" e="Facebook" v={c.facebook} ayuda="Usuario o enlace de la página." errores={estado.errores} />
      </Bloque>
      <Bloque titulo="Ubicación y horarios">
        <Campo n="direccion" e="Dirección" v={c.direccion} ayuda="Dejala vacía si no tenés local a la calle." errores={estado.errores} />
        <Campo n="ciudad" e="Ciudad" v={c.ciudad} errores={estado.errores} />
        <Campo n="provincia" e="Provincia" v={c.provincia} errores={estado.errores} />
        <Campo n="codigo_postal" e="Código postal" v={c.codigo_postal} errores={estado.errores} />
        <div className="sm:col-span-2"><Campo n="horarios" e="Horarios de atención" v={c.horarios} errores={estado.errores} /></div>
        <div className="sm:col-span-2"><Campo n="mapa_url" e="Mapa de Google (opcional)" v={c.mapa_url} ayuda="En Google Maps: Compartir → Insertar un mapa → copiá solo el enlace que está dentro de src=&quot;…&quot;." errores={estado.errores} /></div>
      </Bloque>
      <Bloque titulo="Ventas">
        <Campo n="moneda" e="Moneda" v={c.moneda} ayuda="Código de 3 letras: ARS, USD, UYU…" errores={estado.errores} />
        <Campo n="pedido_minimo" e="Pedido mínimo" v={c.pedido_minimo} tipo="number" ayuda="0 = sin mínimo." errores={estado.errores} />
        <label className="flex items-center gap-3 text-sm sm:col-span-2"><input type="checkbox" name="mostrar_stock" defaultChecked={c.mostrar_stock} className="accent-[var(--salvia)]" /> Mostrar la cantidad de stock en la ficha del producto</label>
      </Bloque>
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-linea bg-superficie/95 px-4 py-3 lg:left-64">
        <div className="mx-auto flex max-w-7xl justify-end"><BotonEnviar>Guardar configuración</BotonEnviar></div>
      </div>
    </Formulario>
  );
}
