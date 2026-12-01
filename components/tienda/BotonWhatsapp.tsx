import { Icono } from "@/components/ui/Icono";
import { obtenerConfiguracion } from "@/lib/repos/publico";
import { enlaceWhatsapp } from "@/lib/whatsapp";

/** Acceso flotante a WhatsApp. Solo aparece si el negocio cargó su número en Configuración. */
export async function BotonWhatsapp() {
  const config = await obtenerConfiguracion();
  const url = enlaceWhatsapp(config.whatsapp, config.whatsapp_mensaje ?? "¡Hola! Quería hacer una consulta.");
  if (!url) return null;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escribinos por WhatsApp"
      className="fixed right-4 bottom-4 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-[#1f7a4d] text-white shadow-fuerte transition hover:scale-105 hover:bg-[#186640] sm:right-6 sm:bottom-6"
    >
      <Icono nombre="whatsapp" tamano={28} trazo={1.8} />
    </a>
  );
}
