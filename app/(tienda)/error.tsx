"use client";

import { PantallaError } from "@/components/ui/PantallaError";

// Error inesperado dentro de la tienda: se muestra con el encabezado y el pie
export default function ErrorTienda({ error, retry }: { error: unknown; retry: () => void }) {
  return <PantallaError error={error} retry={retry} />;
}
