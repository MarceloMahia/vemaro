import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/tienda/JsonLd";
import { Migas } from "@/components/tienda/Migas";
import { Icono } from "@/components/ui/Icono";
import { Markdown } from "@/components/ui/Markdown";
import { obtenerPreguntas } from "@/lib/repos/publico";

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
      {grupos.map((g) => (
        <section key={g} className="mt-10" aria-labelledby={`grupo-${g}`}>
          <h2 id={`grupo-${g}`} className="etiqueta mb-3">{g}</h2>
          <div className="divide-y divide-linea border-y border-linea">
            {preguntas.filter((p) => (p.grupo ?? "General") === g).map((p) => (
              <details key={p.id} className="group py-1">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-display text-xl">
                  {p.pregunta}
                  <Icono nombre="mas" tamano={18} className="shrink-0 transition group-open:rotate-45" />
                </summary>
                <Markdown texto={p.respuesta} className="prosa pb-5 text-tinta-suave" />
              </details>
            ))}
          </div>
        </section>
      ))}
      <p className="mt-12 text-tinta-suave">¿No encontraste lo que buscabas? <Link href="/contacto" className="text-salvia underline underline-offset-4">Escribinos</Link>.</p>
    </div>
  );
}
