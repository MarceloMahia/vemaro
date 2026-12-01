// Traduce errores de Supabase/Postgres a mensajes claros en castellano (patrón de Abogados: un solo lugar).

type ErrorSupabase = { code?: string; message?: string; details?: string | null; hint?: string | null } | null | undefined;

const POR_CODIGO: Record<string, string> = {
  "42501": "No tenés permiso para hacer esto.",
  "23505": "Ya existe un registro con esos datos.",
  "23503": "No se puede borrar porque otros datos dependen de este registro.",
  "23514": "Los datos no cumplen una regla del sistema.",
  "22023": "Revisá los datos ingresados.",
  "22P02": "Hay un dato con formato inválido.",
  "P0002": "No se encontró el registro.",
  "54000": "Demasiados intentos seguidos. Probá en unos minutos.",
  PGRST116: "No se encontró el registro.",
  PGRST301: "Tu sesión venció. Volvé a ingresar.",
};

const AUTH: Array<[RegExp, string]> = [
  [/invalid login credentials/i, "Email o contraseña incorrectos."],
  [/email not confirmed/i, "Todavía no verificaste tu email. Revisá tu casilla (y la carpeta de spam)."],
  [/user already registered/i, "Ya existe una cuenta con ese email. Probá ingresar o recuperar tu contraseña."],
  [/password should be at least/i, "La contraseña es demasiado corta."],
  [/weak.?password|password is known to be weak/i, "Elegí una contraseña más segura."],
  [/rate limit|too many requests|security purposes/i, "Hiciste muchos intentos seguidos. Esperá un minuto y probá de nuevo."],
  [/token has expired|otp.*expired|invalid.*(token|otp)|link is invalid/i, "El enlace venció o ya se usó. Pedí uno nuevo."],
  [/new password should be different/i, "La nueva contraseña tiene que ser distinta de la anterior."],
  [/same_password/i, "La nueva contraseña tiene que ser distinta de la anterior."],
];

/** Mensajes que escriben nuestras funciones SQL (raise exception) ya están en castellano y se muestran tal cual. */
function esMensajePropio(mensaje: string) {
  return /[áéíóúñ¿¡«»]|^(El|La|Los|Las|No|Ya|Solo|Tu|Ingresá|Elegí|Indicá|Completá|Revisá|Falta|Hay|Para|Este|Esta|Una|Un|Cupón|Cantidad|Demasiad|Tiene|Hiciste|Verificá|Iniciá|Máximo|Carrito)/.test(
    mensaje,
  );
}

export function traducirError(error: ErrorSupabase | Error | unknown): string {
  if (!error) return "Ocurrió un error inesperado.";
  const e = error as ErrorSupabase & { name?: string; status?: number };
  const mensaje = e?.message ?? String(error);

  for (const [patron, texto] of AUTH) {
    if (patron.test(mensaje) || (e?.code && patron.test(e.code))) return texto;
  }
  if (e?.code === "P0001" || (mensaje && esMensajePropio(mensaje))) return mensaje;
  if (e?.code === "23505" && /slug/i.test(mensaje + (e.details ?? ""))) return "Ya existe otro elemento con esa dirección web (slug).";
  if (e?.code === "23505" && /sku/i.test(mensaje + (e.details ?? ""))) return "Ese SKU ya lo usa otra variante.";
  if (e?.code === "23505" && /codigo/i.test(mensaje + (e.details ?? ""))) return "Ya existe uno con ese código.";
  if (e?.code && POR_CODIGO[e.code]) return POR_CODIGO[e.code];
  if (/fetch failed|network|ECONNREFUSED/i.test(mensaje)) return "No pudimos conectarnos con el servidor. Probá de nuevo.";
  return "Ocurrió un error inesperado. Probá de nuevo.";
}

/** Log estructurado del lado del servidor (Netlify/Vercel lo capturan de la salida estándar). */
export function registrarError(contexto: string, error: unknown, extra?: Record<string, unknown>) {
  const e = error as ErrorSupabase & { stack?: string };
  // Next corta las lecturas dinámicas al prerenderizar: no es un error real.
  if (/AbortError|aborted/i.test(String(e?.message ?? error))) return;
  console.error(
    JSON.stringify({
      nivel: "error",
      contexto,
      codigo: e?.code,
      mensaje: e?.message ?? String(error),
      detalle: e?.details ?? undefined,
      ...extra,
    }),
  );
}
