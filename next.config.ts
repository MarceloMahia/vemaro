import type { NextConfig } from "next";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
const supabase = new URL(supabaseUrl);
const esDesarrollo = process.env.NODE_ENV !== "production";
// Supabase local corre en 127.0.0.1: solo en ese caso se permite optimizar imágenes desde una IP local.
const supabaseLocal = ["127.0.0.1", "localhost"].includes(supabase.hostname);
// HSTS y upgrade-insecure-requests solo cuando el sitio se sirve por HTTPS (en local, `next start` usa http).
const sitioHttps = (process.env.NEXT_PUBLIC_SITE_URL ?? "").startsWith("https://");

// CSP sin nonces: Cache Components prerenderiza el HTML (ver docs de Next, "Without Nonces").
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${esDesarrollo ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${supabase.origin}`,
  "font-src 'self' data:",
  `connect-src 'self' ${supabase.origin}`,
  "frame-src https://www.google.com https://maps.google.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(sitioHttps ? ["upgrade-insecure-requests"] : []),
].join("; ");

const encabezadosSeguridad = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  ...(sitioHttps ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }] : []),
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  experimental: {
    // La validación de navegación instantánea (solo desarrollo) se pide por segmento con `export const instant`.
    instantInsights: { validationLevel: "manual-warning" },
  },
  cacheLife: {
    // Catálogo y contenido: se invalidan al guardar en el panel (updateTag); esto es el respaldo por tiempo.
    tienda: { stale: 60, revalidate: 300, expire: 86400 },
  },
  images: {
    qualities: [70, 85],
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      {
        protocol: supabase.protocol.replace(":", "") as "http" | "https",
        hostname: supabase.hostname,
        port: supabase.port,
        pathname: "/storage/v1/object/public/**",
      },
    ],
    dangerouslyAllowLocalIP: supabaseLocal,
  },
  async headers() {
    return [
      { source: "/:path*", headers: encabezadosSeguridad },
      {
        source: "/(admin|cuenta|checkout|carrito|pedido|ingresar|registro|recuperar|restablecer)/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        source: "/(admin|cuenta|checkout|carrito|pedido|ingresar|registro|recuperar|restablecer)",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
  async redirects() {
    // URLs del sitio estático anterior → rutas nuevas (no perder enlaces ni posicionamiento)
    return [
      { source: "/index.html", destination: "/", permanent: true },
      { source: "/pages/productos.html", destination: "/productos", permanent: true },
      { source: "/pages/productos-detalle.html", destination: "/productos", permanent: true },
      { source: "/pages/carrito.html", destination: "/carrito", permanent: true },
      { source: "/pages/nosotros.html", destination: "/nosotros", permanent: true },
      { source: "/pages/contacto.html", destination: "/contacto", permanent: true },
      { source: "/vemaro/:path*", destination: "/", permanent: true },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
