import type { MetadataRoute } from "next";
import { urlAbsoluta } from "@/lib/entorno";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/cuenta", "/carrito", "/checkout", "/pedido/", "/api/", "/auth/", "/ingresar", "/registro", "/recuperar", "/restablecer", "/*?*orden=", "/*?*pagina="],
      },
    ],
    sitemap: urlAbsoluta("/sitemap.xml"),
  };
}
