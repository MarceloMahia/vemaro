import { z } from "zod";
import { casilla, contrasena, email, telefono, telefonoOpcional, texto, textoOpcional } from "./comunes";

export const esquemaContacto = z.object({
  nombre: texto(2, 80, "tu nombre"),
  email,
  telefono: telefonoOpcional,
  asunto: textoOpcional(120, "el asunto"),
  mensaje: texto(5, 3000, "tu mensaje"),
});

export const esquemaNewsletter = z.object({ email });

export const esquemaDireccion = z.object({
  destinatario: textoOpcional(120, "el destinatario"),
  calle: texto(2, 120, "la calle"),
  numero: texto(1, 10, "el número"),
  piso_depto: textoOpcional(20, "piso o departamento"),
  ciudad: texto(2, 80, "la ciudad"),
  provincia: texto(2, 80, "la provincia"),
  codigo_postal: z
    .string({ error: "Completá el código postal" })
    .trim()
    .regex(/^[A-Za-z0-9 ]{4,10}$/, "Código postal inválido"),
  referencias: textoOpcional(300, "las referencias"),
});

export const esquemaCheckout = z
  .object({
    nombre: texto(2, 80, "tu nombre"),
    apellido: textoOpcional(80, "el apellido"),
    email,
    telefono,
    documento: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v ? v : null))
      .refine((v) => v === null || /^[0-9A-Za-z.-]{6,20}$/.test(v), "Documento inválido"),
    metodo_entrega: z.string({ error: "Elegí cómo recibir tu pedido" }).min(1, "Elegí cómo recibir tu pedido"),
    tipo_entrega: z.enum(["retiro", "envio"]),
    metodo_pago: z.string({ error: "Elegí un medio de pago" }).min(1, "Elegí un medio de pago"),
    direccion_id: z.string().optional().transform((v) => (v ? v : null)),
    notas: textoOpcional(1000, "las notas"),
    acepta_novedades: casilla,
    // dirección (solo si es envío y no eligió una guardada)
    calle: z.string().optional(),
    numero: z.string().optional(),
    piso_depto: z.string().optional(),
    ciudad: z.string().optional(),
    provincia: z.string().optional(),
    codigo_postal: z.string().optional(),
    referencias: z.string().optional(),
  })
  .superRefine((d, ctx) => {
    if (d.tipo_entrega !== "envio" || d.direccion_id) return;
    const r = esquemaDireccion.safeParse(d);
    if (!r.success) for (const i of r.error.issues) ctx.addIssue({ ...i, code: "custom" });
  });

export const esquemaRegistro = z
  .object({
    nombre: texto(2, 80, "tu nombre"),
    apellido: textoOpcional(80, "el apellido"),
    email,
    contrasena,
    confirmar: z.string(),
    acepta: casilla.refine((v) => v, "Tenés que aceptar los términos y la política de privacidad"),
  })
  .refine((d) => d.contrasena === d.confirmar, { path: ["confirmar"], message: "Las contraseñas no coinciden" });

export const esquemaIngreso = z.object({
  email,
  contrasena: z.string().min(1, "Ingresá tu contraseña"),
  siguiente: z.string().optional(),
});

export const esquemaRecuperar = z.object({ email });

export const esquemaRestablecer = z
  .object({ contrasena, confirmar: z.string() })
  .refine((d) => d.contrasena === d.confirmar, { path: ["confirmar"], message: "Las contraseñas no coinciden" });

export const esquemaCuenta = z.object({
  nombre: texto(2, 80, "tu nombre"),
  apellido: textoOpcional(80, "el apellido"),
  telefono: telefonoOpcional,
  documento: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || /^[0-9A-Za-z.-]{6,20}$/.test(v), "Documento inválido"),
  acepta_novedades: casilla,
});

/** Solo rutas internas para redirigir después del login (evita redirecciones abiertas). */
export function rutaSegura(ruta: string | null | undefined, porDefecto = "/cuenta"): string {
  if (!ruta || !ruta.startsWith("/") || ruta.startsWith("//") || ruta.startsWith("/\\")) return porDefecto;
  return ruta;
}
