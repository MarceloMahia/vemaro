import { ImageResponse } from "next/og";
import { obtenerConfiguracion } from "@/lib/repos/publico";

// Imagen por defecto para compartir en redes (si no se subió una en Configuración).
export const alt = "Velas artesanales y artesanías de yeso";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function ImagenOg() {
  const c = await obtenerConfiguracion();
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: c.color_fondo, color: "#2b2722", fontFamily: "serif" }}>
        <div style={{ width: 120, height: 120, borderRadius: 999, background: c.color_primario, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 40 }}>
          <div style={{ width: 26, height: 40, borderRadius: "50% 50% 45% 45%", background: "#f2c98a" }} />
        </div>
        <div style={{ fontSize: 96, letterSpacing: 24, textTransform: "uppercase" }}>{c.nombre_comercial}</div>
        {c.eslogan && <div style={{ fontSize: 34, marginTop: 24, color: "#5f574e", fontFamily: "sans-serif" }}>{c.eslogan}</div>}
      </div>
    ),
    size,
  );
}
