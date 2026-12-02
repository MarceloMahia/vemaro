// Formatos y etiquetas compartidos por la tienda y el panel.

export type EstadoPedido =
  | "pendiente"
  | "esperando_pago"
  | "pago_confirmado"
  | "en_preparacion"
  | "listo_para_retirar"
  | "enviado"
  | "entregado"
  | "cancelado";

export const ESTADOS_PEDIDO: Record<EstadoPedido, { nombre: string; tono: Tono; descripcion: string }> = {
  pendiente: { nombre: "Pendiente", tono: "ambar", descripcion: "Recibimos tu pedido y lo vamos a confirmar." },
  esperando_pago: { nombre: "Esperando pago", tono: "ambar", descripcion: "Cuando se acredite el pago empezamos a prepararlo." },
  pago_confirmado: { nombre: "Pago confirmado", tono: "azul", descripcion: "Pago recibido. Pronto empezamos a prepararlo." },
  en_preparacion: { nombre: "En preparación", tono: "azul", descripcion: "Estamos preparando tu pedido a mano." },
  listo_para_retirar: { nombre: "Listo para retirar", tono: "verde", descripcion: "Tu pedido te espera. Coordinemos el retiro." },
  enviado: { nombre: "Enviado", tono: "verde", descripcion: "Tu pedido está en camino." },
  entregado: { nombre: "Entregado", tono: "gris", descripcion: "¡Gracias por tu compra!" },
  cancelado: { nombre: "Cancelado", tono: "rojo", descripcion: "Este pedido fue cancelado." },
};

export const ESTADOS_PAGO: Record<string, { nombre: string; tono: Tono }> = {
  pendiente: { nombre: "Pago pendiente", tono: "ambar" },
  aprobado: { nombre: "Pagado", tono: "verde" },
  rechazado: { nombre: "Pago rechazado", tono: "rojo" },
  reembolsado: { nombre: "Reembolsado", tono: "gris" },
};

export type Tono = "verde" | "ambar" | "rojo" | "azul" | "gris" | "salvia" | "arcilla";

export const DISPONIBILIDAD: Record<string, { nombre: string; tono: Tono }> = {
  disponible: { nombre: "Disponible", tono: "verde" },
  a_pedido: { nombre: "Por encargo", tono: "azul" },
  agotado: { nombre: "Agotado", tono: "gris" },
};

export const MODOS_STOCK: Record<string, { nombre: string; ayuda: string }> = {
  inmediato: { nombre: "Stock inmediato", ayuda: "Se vende solo lo que hay en stock." },
  bajo_pedido: { nombre: "Bajo pedido", ayuda: "No controla stock: se fabrica cuando entra el pedido." },
  mixto: { nombre: "Mixto", ayuda: "Vende el stock disponible y, si falta, se fabrica." },
};

const formatosMoneda = new Map<string, Intl.NumberFormat>();

export function moneda(valor: number | string | null | undefined, codigo = "ARS", locale = "es-AR"): string {
  const n = typeof valor === "string" ? Number(valor) : (valor ?? 0);
  const clave = `${locale}|${codigo}`;
  let f = formatosMoneda.get(clave);
  if (!f) {
    f = new Intl.NumberFormat(locale, {
      style: "currency",
      currency: codigo,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    });
    formatosMoneda.set(clave, f);
  }
  return f.format(Number.isFinite(n) ? n : 0);
}

export function numero(valor: number | null | undefined, locale = "es-AR"): string {
  return new Intl.NumberFormat(locale).format(valor ?? 0);
}

const ZONA = "America/Argentina/Buenos_Aires";

export function fecha(valor: string | Date | null | undefined, opciones?: Intl.DateTimeFormatOptions): string {
  if (!valor) return "—";
  const d = typeof valor === "string" ? new Date(valor) : valor;
  return new Intl.DateTimeFormat("es-AR", { timeZone: ZONA, day: "2-digit", month: "short", year: "numeric", ...opciones }).format(d);
}

export function fechaHora(valor: string | Date | null | undefined): string {
  return fecha(valor, { hour: "2-digit", minute: "2-digit" });
}

export function porcentajeDescuento(lista: number, final: number): number {
  if (!lista || final >= lista) return 0;
  return Math.round((1 - final / lista) * 100);
}

export function nombreCompleto(nombre?: string | null, apellido?: string | null): string {
  return [nombre, apellido].filter(Boolean).join(" ");
}

export function pluralizar(n: number, singular: string, plural?: string): string {
  return `${numero(n)} ${n === 1 ? singular : (plural ?? `${singular}s`)}`;
}

/** Momento actual (en el servidor solo se usa en rutas dinámicas, después de leer la sesión). */
export function ahoraMs(): number {
  return Date.now();
}
