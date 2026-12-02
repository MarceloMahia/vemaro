import type { Metadata } from "next";
import { Suspense } from "react";
import { FormContacto } from "@/components/tienda/FormContacto";
import { Migas } from "@/components/tienda/Migas";
import { Icono } from "@/components/ui/Icono";
import { obtenerConfiguracion } from "@/lib/repos/publico";
import { enlaceWhatsapp } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Contacto",
  description: "Escribinos por WhatsApp o con el formulario: consultas, pedidos personalizados, souvenirs y ventas por mayor.",
  alternates: { canonical: "/contacto" },
};

export default async function PaginaContacto(props: PageProps<"/contacto">) {
  const c = await obtenerConfiguracion();
  const wa = enlaceWhatsapp(c.whatsapp, c.whatsapp_mensaje ?? "¡Hola! Quería hacer una consulta.");
  const ubicacion = [c.direccion, c.ciudad, c.provincia].filter(Boolean).join(", ");
  return (
    <div className="contenedor py-10 sm:py-14">
      <Migas items={[{ nombre: "Contacto", href: "/contacto" }]} />
      <div className="mt-8 grid gap-12 lg:grid-cols-[1fr_1.3fr] lg:gap-20">
        <div>
          <h1 className="titulo-display text-5xl sm:text-6xl">Hablemos</h1>
          <p className="mt-4 text-lg text-tinta-suave">Consultas, regalos, pedidos especiales o souvenirs: contanos qué necesitás y te respondemos a la brevedad.</p>
          <ul className="mt-8 space-y-4">
            {wa && (
              <li>
                <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp"><Icono nombre="whatsapp" tamano={20} /> Escribinos por WhatsApp</a>
              </li>
            )}
            {c.email && <li className="flex items-center gap-3"><Icono nombre="email" className="text-tinta-suave" /><a href={`mailto:${c.email}`} className="hover:text-salvia">{c.email}</a></li>}
            {c.telefono && <li className="flex items-center gap-3"><Icono nombre="telefono" className="text-tinta-suave" />{c.telefono}</li>}
            {c.instagram && <li className="flex items-center gap-3"><Icono nombre="instagram" className="text-tinta-suave" /><a href={`https://www.instagram.com/${c.instagram}/`} target="_blank" rel="noopener noreferrer" className="hover:text-salvia">@{c.instagram}</a></li>}
            {c.tiktok && <li className="flex items-center gap-3"><Icono nombre="tiktok" className="text-tinta-suave" /><a href={`https://www.tiktok.com/@${c.tiktok}`} target="_blank" rel="noopener noreferrer" className="hover:text-salvia">@{c.tiktok}</a></li>}
            {ubicacion && <li className="flex items-center gap-3"><Icono nombre="ubicacion" className="text-tinta-suave" />{ubicacion}</li>}
            {c.horarios && <li className="flex items-center gap-3"><Icono nombre="reloj" className="text-tinta-suave" />{c.horarios}</li>}
          </ul>
          {c.mapa_url && (
            <iframe src={c.mapa_url} title="Mapa de ubicación" loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="mt-8 aspect-video w-full rounded-2xl border border-linea" />
          )}
        </div>
        <div className="tarjeta p-6 sm:p-8">
          <h2 className="mb-6 font-display text-3xl">Envianos un mensaje</h2>
          <Suspense fallback={<div className="esqueleto h-96" aria-label="Cargando" />}>
            <ConAsunto searchParams={props.searchParams} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}

async function ConAsunto({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  return <FormContacto asunto={typeof sp.asunto === "string" ? sp.asunto : undefined} />;
}
