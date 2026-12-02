import { obtenerMetodos } from "@/lib/repos/publico";
import { CarritoLateral } from "./CarritoLateral";
import { umbralEnvioGratis } from "./EnvioGratis";

/** Monta el mini carrito lateral una sola vez en la tienda, con el umbral de envío gratis vigente. */
export async function MiniCarrito() {
  const { entrega } = await obtenerMetodos();
  return <CarritoLateral umbral={umbralEnvioGratis(entrega)} />;
}
