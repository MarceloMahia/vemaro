"use client";

import { PantallaError } from "@/components/ui/PantallaError";

// Error inesperado en el panel: reintentar o volver al resumen
export default function ErrorPanel({ error, retry }: { error: unknown; retry: () => void }) {
  return <PantallaError error={error} retry={retry} inicio="/admin" textoInicio="Volver al resumen" />;
}
