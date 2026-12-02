import type { Metadata } from "next";
import { Suspense } from "react";
import { FormBloque } from "@/components/admin/contenido/Formularios";
import { Tarjeta } from "@/components/admin/Ui";
import { requierePermiso } from "@/lib/auth/sesion";
import { clienteServidor } from "@/lib/supabase/servidor";
import type { Bloque } from "@/lib/tipos";

export const metadata: Metadata = { title: "Contenido" };

const BLOQUES = [
  { clave: "aviso_superior", titulo: "Barra de aviso superior", ayuda: "Texto corto arriba de todo (ej.: «Envío gratis desde $60.000»).", campos: ["titulo"] },
  { clave: "portada", titulo: "Banner principal de la portada", ayuda: "Se muestra si no hay banners activos.", campos: ["titulo", "subtitulo", "imagen", "enlace"] },
  { clave: "cinta", titulo: "Cinta de frases (debajo de la portada)", ayuda: "Una frase corta por línea (ej.: «Velas aromáticas»). Se desplazan de costado entre brillos. Si queda vacía, la cinta no se muestra.", campos: ["cuerpo"] },
  { clave: "beneficios", titulo: "Franja de beneficios", ayuda: "Hasta 4 beneficios con ícono.", campos: ["titulo"] },
  { clave: "personalizados", titulo: "Sección de productos personalizados", campos: ["titulo", "subtitulo", "cuerpo", "imagen", "enlace"] },
  { clave: "nosotros_resumen", titulo: "Resumen «Nuestro taller»", campos: ["titulo", "cuerpo", "imagen", "enlace"] },
  { clave: "galeria", titulo: "Títulos de la galería", campos: ["titulo", "subtitulo"] },
  { clave: "testimonios", titulo: "Título de testimonios", campos: ["titulo"] },
  { clave: "newsletter", titulo: "Newsletter", campos: ["titulo", "subtitulo"] },
] as const;

export default function PaginaContenido() {
  return <Suspense fallback={<div className="esqueleto h-96" />}><Bloques /></Suspense>;
}

async function Bloques() {
  await requierePermiso("contenido.gestionar");
  const supabase = await clienteServidor();
  const { data } = await supabase.from("bloques_contenido").select("*");
  const porClave = Object.fromEntries((data ?? []).map((b) => [b.clave, b as Bloque]));
  return (
    <div className="space-y-6">
      {BLOQUES.map((b) => (
        <Tarjeta key={b.clave} titulo={b.titulo}>
          {"ayuda" in b && <p className="-mt-1 mb-4 text-sm text-tinta-suave">{b.ayuda}</p>}
          <FormBloque clave={b.clave} bloque={porClave[b.clave]} campos={[...b.campos]} />
        </Tarjeta>
      ))}
    </div>
  );
}
