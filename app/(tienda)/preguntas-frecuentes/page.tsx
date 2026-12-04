import type { Metadata } from "next";
import Link from "next/link";
import { FiltroPreguntas } from "@/components/tienda/FiltroPreguntas";
import { JsonLd } from "@/components/tienda/JsonLd";
import { Migas } from "@/components/tienda/Migas";
import { Icono } from "@/components/ui/Icono";
import { Markdown } from "@/components/ui/Markdown";
import { obtenerPreguntas } from "@/lib/repos/publico";
import { sinTildes } from "@/lib/texto";

export const metadata: Metadata = {
  title: "Preguntas frecuentes",
  description: "Cuidados de velas de soja y piezas de yeso, pedidos personalizados, pagos, envíos y seguimiento de pedidos.",
  alternates: { canonical: "/preguntas-frecuentes" },
};

export default async function PaginaPreguntas() {
  const preguntas = await obtenerPreguntas();
  const grupos = [...new Set(preguntas.map((p) => p.grupo ?? "General"))];
  return (
    <div className="contenedor max-w-3xl py-10 sm:py-14">
      <JsonLd
        datos={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: preguntas.map((p) => ({ "@type": "Question", name: p.pregunta, acceptedAnswer: { "@type": "Answer", text: p.respuesta } })),
        }}
      />
      <Migas items={[{ nombre: "Preguntas frecuentes", href: "/preguntas-frecuentes" }]} />
      <h1 className="titulo-display mt-6 text-5xl sm:text-6xl">Preguntas frecuentes</h1>
      {preguntas.length > 4 && <FiltroPreguntas contenedor="lista-preguntas" />}
      <div id="lista-preguntas">
        {grupos.map((g) => (
          <section key={g} className="mt-10" aria-labelledby={`grupo-${g}`} data-grupo>
            <h2 id={`grupo-${g}`} className="etiqueta mb-3">{g}</h2>
            <div className="divide-y divide-linea border-y border-linea">
              {preguntas.filter((p) => (p.grupo ?? "General") === g).map((p) => (
                // Apertura suave solo con CSS (referencia: «FAQ smooth» de 21st.dev), ver .acordeon en globals.css
                <details key={p.id} className="acordeon group" data-pregunta data-buscar={sinTildes(`${p.pregunta} ${p.respuesta}`)}>
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 font-display text-xl hover:text-salvia">
                    {p.pregunta}
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-superficie-2 transition-colors group-open:bg-salvia-suave">
                      <Icono nombre="mas" tamano={16} className="transition-transform duration-500 ease-[cubic-bezier(0.25,1,0.5,1)] group-open:rotate-45" />
                    </span>
                  </summary>
                  <Markdown texto={p.respuesta} className="prosa pb-6 text-tinta-suave" />
                </details>
              ))}
            </div>
          </section>
        ))}
      </div>
      <p className="mt-12 text-tinta-suave">¿No encontraste lo que buscabas? <Link href="/contacto" className="text-salvia underline underline-offset-4">Escribinos</Link>.</p>
    </div>
  );
}
