import type { Carrito } from "@/lib/tipos";

/**
 * Aviso entre componentes de cliente: «se agregó algo al carrito». Lo escucha el mini carrito lateral
 * (montado una sola vez en el layout de la tienda) y lo disparan la ficha, la vista rápida y el botón de
 * agregar rápido. Sin contexto ni librerías: un evento del navegador con el carrito que devolvió la base.
 */
export const EVENTO_CARRITO = "vemaro:carrito-agregado";

export type DetalleCarrito = { carrito: Carrito; varianteId: string };

export function abrirCarritoLateral(carrito: Carrito, varianteId: string) {
  window.dispatchEvent(new CustomEvent<DetalleCarrito>(EVENTO_CARRITO, { detail: { carrito, varianteId } }));
}
