import { z } from "zod";

// Reglas compartidas entre el navegador y el servidor (DTO). La base vuelve a validar (D-03).

export const texto = (min: number, max: number, nombre: string) =>
  z
    .string({ error: `Completá ${nombre}` })
    .trim()
    .min(1, `Completá ${nombre}`)
    .min(min, `${capitalizar(nombre)}: mínimo ${min} caracteres`)
    .max(max, `${capitalizar(nombre)}: máximo ${max} caracteres`);

export const textoOpcional = (max: number, nombre = "este campo") =>
  z
    .string()
    .trim()
    .max(max, `${capitalizar(nombre)}: máximo ${max} caracteres`)
    .optional()
    .transform((v) => (v ? v : null));

export const email = z.string({ error: "Ingresá tu email" }).trim().toLowerCase().email("Ingresá un email válido").max(254);

export const telefono = z
  .string({ error: "Ingresá tu teléfono" })
  .trim()
  .regex(/^[0-9 +()-]{6,25}$/, "Ingresá un teléfono válido (solo números, espacios, + y -)");

export const telefonoOpcional = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v : null))
  .refine((v) => v === null || /^[0-9 +()-]{6,25}$/.test(v), "Ingresá un teléfono válido");

export const contrasena = z
  .string({ error: "Ingresá una contraseña" })
  .min(8, "La contraseña debe tener al menos 8 caracteres")
  .max(72, "La contraseña es demasiado larga")
  .regex(/[A-Za-z]/, "Incluí al menos una letra")
  .regex(/[0-9]/, "Incluí al menos un número");

export const precio = (nombre = "el precio") =>
  z.coerce
    .number({ error: `Ingresá ${nombre}` })
    .min(0, `${capitalizar(nombre)} no puede ser negativo`)
    .max(99_999_999, `${capitalizar(nombre)} es demasiado alto`)
    .multipleOf(0.01, "Usá hasta dos decimales");

export const precioOpcional = (nombre = "el precio") =>
  z.preprocess((v) => (v === "" || v === null || v === undefined ? null : v), precio(nombre).nullable());

export const entero = (min: number, max: number, nombre: string) =>
  z.coerce.number({ error: `Ingresá ${nombre}` }).int(`${capitalizar(nombre)} debe ser un número entero`).min(min).max(max);

export const enteroOpcional = (min: number, max: number, nombre: string) =>
  z.preprocess((v) => (v === "" || v === null || v === undefined ? null : v), entero(min, max, nombre).nullable());

export const casilla = z.preprocess((v) => v === "on" || v === "true" || v === true || v === "1", z.boolean());

export const slug = z
  .string()
  .trim()
  .toLowerCase()
  .max(80)
  .regex(/^([a-z0-9]+(-[a-z0-9]+)*)?$/, "Solo minúsculas, números y guiones (sin espacios ni acentos)")
  .optional()
  .transform((v) => (v ? v : null));

export const colorHex = z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, "Color inválido (formato #RRGGBB)");

export const urlOpcional = z
  .string()
  .trim()
  .max(1000)
  .optional()
  .transform((v) => (v ? v : null))
  .refine((v) => v === null || /^(https:\/\/|\/(?!\/))/.test(v), "Usá una dirección https:// o una ruta que empiece con /");

export const fechaOpcional = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? new Date(v).toISOString() : null))
  .refine((v) => v === null || !Number.isNaN(Date.parse(v)), "Fecha inválida");

export const uuid = z.string().uuid("Identificador inválido");

function capitalizar(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Convierte un FormData en objeto (los campos repetidos quedan como arreglo). */
export function formAObjeto(fd: FormData): Record<string, unknown> {
  const o: Record<string, unknown> = {};
  for (const [k, v] of fd.entries()) {
    if (k.startsWith("$ACTION")) continue;
    const valor = typeof v === "string" ? v : v;
    if (k in o) o[k] = ([] as unknown[]).concat(o[k], valor);
    else o[k] = valor;
  }
  return o;
}

/** Errores de zod agrupados por campo, para mostrarlos al lado de cada input. */
export function erroresPorCampo(error: z.ZodError): Record<string, string[]> {
  const salida: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const clave = issue.path.join(".") || "_";
    (salida[clave] ??= []).push(issue.message);
  }
  return salida;
}
