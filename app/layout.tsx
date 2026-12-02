import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Jost } from "next/font/google";
import "./globals.css";
import { SITE_URL } from "@/lib/entorno";
import { obtenerConfiguracion } from "@/lib/repos/publico";

// Títulos: un solo grosor (500) en normal y cursiva. Antes se precargaban 6 variantes que no se usaban.
const display = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500"],
  style: ["normal", "italic"],
  variable: "--fuente-display",
  display: "swap",
});
const texto = Jost({ subsets: ["latin"], variable: "--fuente-texto", display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const c = await obtenerConfiguracion();
  const titulo = c.eslogan ? `${c.nombre_comercial} · ${c.eslogan}` : c.nombre_comercial;
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: titulo, template: `%s · ${c.nombre_comercial}` },
    description: c.descripcion ?? undefined,
    keywords: c.palabras_clave?.split(",").map((s) => s.trim()).filter(Boolean),
    applicationName: c.nombre_comercial,
    // Ícono de la pestaña: el subido en Configuración o el sello de la marca
    icons: {
      icon: c.favicon_url ?? [{ url: "/favicon.ico", sizes: "any" }, { url: "/marca/favicon-48.png", type: "image/png", sizes: "48x48" }],
      apple: "/marca/apple-icon.png",
    },
    openGraph: {
      type: "website",
      locale: "es_AR",
      siteName: c.nombre_comercial,
      title: titulo,
      description: c.descripcion ?? undefined,
      ...(c.imagen_og_url ? { images: [c.imagen_og_url] } : {}),
    },
    twitter: { card: "summary_large_image" },
    formatDetection: { telephone: false, email: false, address: false },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f3e9" },
    { media: "(prefers-color-scheme: dark)", color: "#191b15" },
  ],
};

// Aplica el «modo noche» elegido antes de pintar (sin parpadeo). Corrige el error del sitio anterior.
const scriptTema = `try{var t=localStorage.getItem('tema');if(t==='noche'||t==='dia')document.documentElement.dataset.tema=t}catch(e){}`;

export default async function LayoutRaiz({ children }: LayoutProps<"/">) {
  const c = await obtenerConfiguracion();
  const colores = {
    "--marca-primario": c.color_primario,
    "--marca-secundario": c.color_secundario,
    "--marca-fondo": c.color_fondo,
  } as React.CSSProperties;
  return (
    <html lang="es-AR" className={`${display.variable} ${texto.variable}`} style={colores} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: scriptTema }} />
      </head>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
