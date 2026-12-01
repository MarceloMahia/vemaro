/** Enlace a WhatsApp con mensaje prearmado. El número va en formato internacional, solo dígitos. */
export function enlaceWhatsapp(numero: string | null | undefined, mensaje: string): string | null {
  if (!numero) return null;
  const limpio = numero.replace(/\D/g, "");
  if (limpio.length < 8) return null;
  return `https://wa.me/${limpio}?text=${encodeURIComponent(mensaje)}`;
}
