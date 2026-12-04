import Link from "next/link";
import { Foto } from "@/components/ui/Foto";
import { Icono } from "@/components/ui/Icono";
import { ProgresoCompra } from "./ProgresoCompra";
import { Insignia } from "@/components/ui/Insignia";
import { ESTADOS_PAGO, ESTADOS_PEDIDO, fechaHora, moneda, type EstadoPedido } from "@/lib/formato";
import type { PedidoCliente } from "@/lib/tipos";
import { enlaceWhatsapp } from "@/lib/whatsapp";

/** Vista del pedido para quien compró (seguimiento por enlace o desde «Mis pedidos»). Sin datos internos. */
export function DetallePedido({ pedido, whatsapp, nuevo = false }: { pedido: PedidoCliente; whatsapp: string | null; nuevo?: boolean }) {
  const pasos: EstadoPedido[] = [
    pedido.historial[0]?.estado === "pendiente" ? "pendiente" : "esperando_pago",
    "pago_confirmado",
    "en_preparacion",
    pedido.tipo_entrega === "retiro" ? "listo_para_retirar" : "enviado",
    "entregado",
  ];
  const fechas = new Map(pedido.historial.map((h) => [h.estado, h.fecha]));
  const cancelado = pedido.estado === "cancelado";
  const indiceActual = pasos.indexOf(pedido.estado);
  const wa = enlaceWhatsapp(
    whatsapp,
    pedido.estado === "esperando_pago"
      ? `¡Hola! Te envío el comprobante de pago del pedido #${pedido.numero} a nombre de ${pedido.nombre}.`
      : `¡Hola! Te escribo por mi pedido #${pedido.numero}.`,
  );

  return (
    <div className="space-y-10">
      {nuevo && <ProgresoCompra paso={3} />}
      {nuevo && (
        <div className="aparecer rounded-[var(--radius-pieza)] bg-banda p-6 text-sobre-banda sm:p-8" role="status">
          <Icono nombre="ok" tamano={32} />
          <h2 className="titulo-display mt-3 text-4xl">¡Gracias, {pedido.nombre}!</h2>
          <p className="mt-2 opacity-90">
            Recibimos tu pedido <strong>#{pedido.numero}</strong>. Guardá esta página: es tu enlace de seguimiento
            {pedido.email ? ` (también lo vas a ver en ${pedido.email} si creás una cuenta con ese email)` : ""}.
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <h1 className="titulo-display text-4xl sm:text-5xl">Pedido #{pedido.numero}</h1>
        <Insignia tono={ESTADOS_PEDIDO[pedido.estado].tono}>{ESTADOS_PEDIDO[pedido.estado].nombre}</Insignia>
        <Insignia tono={ESTADOS_PAGO[pedido.estado_pago]?.tono ?? "gris"}>{ESTADOS_PAGO[pedido.estado_pago]?.nombre}</Insignia>
      </div>
      <p className="-mt-6 text-sm text-tinta-suave">Realizado el {fechaHora(pedido.creado)}</p>

      {pedido.estado === "esperando_pago" && (
        <section className="tarjeta border-aviso/40 bg-aviso-suave/40 p-6" aria-labelledby="titulo-pago">
          <h2 id="titulo-pago" className="flex items-center gap-2 font-medium"><Icono nombre="efectivo" /> Cómo pagar: {pedido.metodo_pago}</h2>
          <p className="mt-2 text-sm">{pedido.instrucciones_pago ?? "Te contactamos para coordinar el pago."}</p>
          <p className="mt-2 text-sm">Total a pagar: <strong className="tabular-nums">{moneda(pedido.total)}</strong>. Indicá el número de pedido <strong>#{pedido.numero}</strong>.</p>
          {wa && (
            <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp mt-4">
              <Icono nombre="whatsapp" tamano={18} /> Enviar comprobante por WhatsApp
            </a>
          )}
        </section>
      )}

      {cancelado ? (
        <p className="rounded-xl bg-peligro-suave px-4 py-3 text-sm text-peligro">Este pedido fue cancelado. Si tenés dudas, escribinos.</p>
      ) : (
        <ol className="grid gap-4 sm:grid-cols-5" aria-label="Estado del pedido">
          {pasos.map((paso, i) => {
            const hecho = i <= indiceActual || fechas.has(paso);
            return (
              <li key={paso} className="flex gap-3 sm:flex-col sm:gap-2">
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${hecho ? "border-salvia bg-salvia text-sobre-salvia" : "border-linea text-tinta-suave"}`}>
                  {hecho ? <Icono nombre="check" tamano={18} /> : <span className="text-sm">{i + 1}</span>}
                </span>
                <span>
                  <span className={`block text-sm ${hecho ? "font-medium" : "text-tinta-suave"}`}>{ESTADOS_PEDIDO[paso].nombre}</span>
                  {fechas.get(paso) && <span className="block text-xs text-tinta-suave">{fechaHora(fechas.get(paso))}</span>}
                </span>
              </li>
            );
          })}
        </ol>
      )}
      {!cancelado && <p className="text-sm text-tinta-suave">{ESTADOS_PEDIDO[pedido.estado].descripcion}</p>}

      <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <section aria-labelledby="titulo-productos">
          <h2 id="titulo-productos" className="etiqueta mb-3">Productos</h2>
          <ul className="divide-y divide-linea rounded-2xl border border-linea bg-superficie">
            {pedido.items.map((it, i) => (
              <li key={i} className="flex gap-4 p-4">
                <span className="relative h-20 w-16 shrink-0 overflow-hidden rounded-lg bg-superficie-2">
                  <Foto src={it.imagen} alt={it.producto} sizes="64px" />
                </span>
                <div className="min-w-0 flex-1 text-sm">
                  {it.slug ? <Link href={`/producto/${it.slug}`} className="font-medium hover:text-salvia">{it.producto}</Link> : <p className="font-medium">{it.producto}</p>}
                  {it.variante && <p className="text-tinta-suave">{it.variante}</p>}
                  {it.personalizacion && <p className="mt-1">Personalización: {it.personalizacion}</p>}
                  {it.a_fabricar > 0 && <p className="mt-1 text-xs text-info">{it.a_fabricar} por encargo</p>}
                  <p className="mt-1 text-tinta-suave tabular-nums">{it.cantidad} × {moneda(it.precio_unitario)}</p>
                </div>
                <p className="text-sm font-medium tabular-nums">{moneda(it.subtotal)}</p>
              </li>
            ))}
          </ul>
        </section>

        <div className="space-y-6">
          <section className="tarjeta p-5 text-sm" aria-labelledby="titulo-totales">
            <h2 id="titulo-totales" className="etiqueta mb-3">Totales</h2>
            <dl className="space-y-1.5">
              <div className="flex justify-between"><dt className="text-tinta-suave">Subtotal</dt><dd className="tabular-nums">{moneda(pedido.subtotal)}</dd></div>
              {pedido.descuento > 0 && <div className="flex justify-between text-exito"><dt>Cupón {pedido.cupon}</dt><dd className="tabular-nums">−{moneda(pedido.descuento)}</dd></div>}
              {pedido.recargo !== 0 && <div className="flex justify-between"><dt className="text-tinta-suave">{pedido.recargo < 0 ? "Descuento por pago" : "Recargo por pago"}</dt><dd className="tabular-nums">{moneda(pedido.recargo)}</dd></div>}
              <div className="flex justify-between"><dt className="text-tinta-suave">Envío</dt><dd className="tabular-nums">{pedido.costo_envio ? moneda(pedido.costo_envio) : "Sin cargo"}</dd></div>
              <div className="flex justify-between border-t border-linea pt-2 text-base font-medium"><dt>Total</dt><dd className="tabular-nums">{moneda(pedido.total)}</dd></div>
            </dl>
          </section>
          <section className="tarjeta p-5 text-sm" aria-labelledby="titulo-entrega">
            <h2 id="titulo-entrega" className="etiqueta mb-3">Entrega y pago</h2>
            <p><span className="text-tinta-suave">Entrega:</span> {pedido.metodo_entrega}</p>
            {pedido.direccion && (
              <p className="mt-1">{pedido.direccion.calle} {pedido.direccion.numero}{pedido.direccion.piso_depto ? ` ${pedido.direccion.piso_depto}` : ""}, {pedido.direccion.ciudad}, {pedido.direccion.provincia} ({pedido.direccion.codigo_postal})</p>
            )}
            {pedido.tipo_entrega === "retiro" && pedido.direccion_retiro && <p className="mt-1">{pedido.direccion_retiro}</p>}
            {pedido.envio?.codigo && (
              <p className="mt-2">
                Seguimiento: {pedido.envio.transportista} <strong>{pedido.envio.codigo}</strong>
                {pedido.envio.url && <> · <a href={pedido.envio.url} target="_blank" rel="noopener noreferrer" className="text-salvia underline">Ver envío</a></>}
              </p>
            )}
            <p className="mt-3"><span className="text-tinta-suave">Pago:</span> {pedido.metodo_pago}</p>
            {pedido.notas && <p className="mt-3"><span className="text-tinta-suave">Tus notas:</span> {pedido.notas}</p>}
          </section>
          {wa && pedido.estado !== "esperando_pago" && (
            <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-secundario w-full">
              <Icono nombre="whatsapp" tamano={18} /> Consultar por este pedido
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
