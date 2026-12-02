import { NoEncontrado } from "@/components/tienda/NoEncontrado";

// 404 fuera de la tienda (rutas que no coinciden con ninguna sección): sin layout propio, lleva su <main>.
export default function NoEncontradoRaiz() {
  return <NoEncontrado comoMain />;
}
