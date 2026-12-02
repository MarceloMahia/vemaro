import { Icono } from "@/components/ui/Icono";
import { obtenerConfiguracion } from "@/lib/repos/publico";
import { enlaceWhatsapp } from "@/lib/whatsapp";

/** Acceso flotante a WhatsApp. Solo aparece si el negocio cargó su número en Configuración. */
export async function BotonWhatsapp() {
  const config = await obtenerConfiguracion();
  const url = enlaceWhatsapp(config.whatsapp, config.whatsapp_mensaje ?? "¡Hola! Quería hacer una consulta.");
  if (!url) return null;
  return (
    <aside aria-label="Contacto rápido" className="wa-flotante fixed right-4 bottom-4 z-30 sm:right-6 sm:bottom-6">
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Escribinos por WhatsApp"
        className="latido group relative flex h-13 w-13 items-center justify-center rounded-full bg-whatsapp text-white shadow-fuerte transition hover:scale-105 sm:h-14 sm:w-14"
      >
        <Icono nombre="whatsapp" tamano={27} trazo={1.8} />
        {/* Globito con el texto en escritorio, al pasar el mouse */}
        <span className="pointer-events-none absolute right-full mr-3 hidden translate-x-1 rounded-full bg-superficie px-3.5 py-1.5 text-sm whitespace-nowrap text-tinta opacity-0 shadow-suave transition group-hover:translate-x-0 group-hover:opacity-100 sm:block" aria-hidden="true">
          ¿Consultas? Escribinos
        </span>
      </a>
    </aside>
  );
}
