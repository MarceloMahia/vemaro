import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { obtenerConfiguracion } from "@/lib/repos/publico";

// Imagen por defecto para compartir en redes y WhatsApp (si no se subió una en Configuración).
export const alt = "Tienda Vemaro: regalos, souvenirs y deco para el hogar";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// El logo no depende de la petición: se lee una sola vez
const logo = `data:image/png;base64,${await readFile(join(process.cwd(), "public/marca/logo.png"), "base64")}`;

export default async function ImagenOg() {
  const c = await obtenerConfiguracion();
  const hojas = [[30, 40, -150], [52, 50, 35], [96, 26, -140], [118, 38, 30], [162, 14, -135], [184, 24, 25]];
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", background: c.color_fondo, color: "#23261a", padding: "0 90px", position: "relative" }}>
        {/* Ramita de olivo en la esquina */}
        <svg width="420" height="120" viewBox="0 0 220 70" style={{ position: "absolute", top: 30, right: 20, opacity: 0.35 }}>
          <path d="M4 60 C 60 48, 120 34, 214 10" stroke={c.color_primario} strokeWidth="2.4" fill="none" />
          {hojas.map(([x, y, a], i) => (
            <path key={i} d="M0 0 C 10 -8, 26 -8, 36 0 C 26 8, 10 8, 0 0 Z" fill={c.color_primario} transform={`translate(${x} ${y}) rotate(${a})`} />
          ))}
        </svg>
        <div style={{ display: "flex", width: 330, height: 330, borderRadius: 999, background: "#ffffff", padding: 10, boxShadow: "0 20px 50px rgba(35,38,26,0.25)" }}>
          <img src={logo} width={310} height={310} style={{ borderRadius: 999 }} alt="" />
        </div>
        <div style={{ display: "flex", flexDirection: "column", marginLeft: 70, flex: 1 }}>
          <div style={{ fontSize: 30, letterSpacing: 10, textTransform: "uppercase", color: c.color_primario }}>Tienda</div>
          <div style={{ fontSize: 104, lineHeight: 1, letterSpacing: 6, marginTop: 6 }}>{c.nombre_comercial}</div>
          {c.eslogan && <div style={{ fontSize: 40, marginTop: 26, color: "#3c3f2e" }}>{c.eslogan}</div>}
          <div style={{ display: "flex", marginTop: 36, height: 6, width: 120, borderRadius: 6, background: c.color_secundario }} />
        </div>
      </div>
    ),
    size,
  );
}
