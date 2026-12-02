"use client";

import "./globals.css";
import { PantallaError } from "@/components/ui/PantallaError";

// Último recurso: reemplaza al layout raíz si falla, así que trae su propio documento y estilos
export default function ErrorGeneral({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="es-AR">
      <body className="min-h-dvh">
        <title>Algo se apagó por un momento</title>
        <main>
          <PantallaError error={error} retry={retry} />
        </main>
      </body>
    </html>
  );
}
