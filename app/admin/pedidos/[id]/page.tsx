import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CambiarEstado, DatosEnvio, NotasInternas } from "@/components/admin/pedido/FormulariosPedido";
import { EncabezadoPagina, Tarjeta } from "@/components/admin/Ui";
import { Foto } from "@/components/ui/Foto";
import { Icono } from "@/components/ui/Icono";
import { Insignia } from "@/components/ui/Insignia";
import { requierePermiso } from "@/lib/auth/sesion";
import { urlAbsoluta } from "@/lib/entorno";
import { ESTADOS_PAGO, ESTADOS_PEDIDO, fechaHora, moneda, nombreCompleto, type EstadoPedido } from "@/lib/formato";
import { clienteServidor } from "@/lib/supabase/servidor";
import type { Direccion } from "@/lib/tipos";
import { uuid } from "@/lib/validaciones/comunes";
import { enlaceWhatsapp } from "@/lib/whatsapp";

export const metadata: Metadata = { title: "Pedido" };

export default function PaginaPedido(props: PageProps<"/admin/pedidos/[id]">) {
  return (
    <Suspense fallback={<div className="esqueleto h-[36rem]" />}>
      <Detalle params={props.params} />
    </Suspense>
  );
}

async function Detalle({ params }: { params: Promise<{ id: string }> }) {
  await requierePermiso("pedidos.gestionar");
  const { id } = await params;
  if (!uuid.safeParse(id).success) notFound();
  const supabase = await clienteServidor();
  const { data: p } = await supabase
    .from("pedidos")
    .select("*, pedido_items(*), pedido_historial(*), pagos(*), envios(*)")
    .eq("id", id)
    .maybeSingle();
  if (!p) notFound();
  const { data: siguientes } = await supabase.rpc("transiciones_pedido", { p_estado: p.estado, p_tipo_entrega: p.tipo_entrega });
  const estado = p.estado as EstadoPedido;
  const envio = p.envios?.[0] ?? (Array.isArray(p.envios) ? null : p.envios);
  const dir = p.direccion as Direccion | null;
  const historial = [...(p.pedido_historial ?? [])].sort((a, b) => Date.parse(b.creado) - Date.parse(a.creado));
  const mensajeWa = {
    esperando_pago: `¡Hola ${p.nombre}! Recibimos tu pedido #${p.numero} en Vemaro. Cuando hagas el pago, mandanos el comprobante por acá.`,
    pago_confirmado: `¡Hola ${p.nombre}! Confirmamos el pago de tu pedido #${p.numero}. ¡Ya lo empezamos a preparar!`,
    en_preparacion: `¡Hola ${p.nombre}! Tu pedido #${p.numero} está en preparación.`,
    listo_para_retirar: `¡Hola ${p.nombre}! Tu pedido #${p.numero} está listo para retirar. ¿Qué día y horario te queda bien?`,
    enviado: `¡Hola ${p.nombre}! Tu pedido #${p.numero} ya salió.${envio?.codigo_seguimiento ? ` Código de seguimiento: ${envio.codigo_seguimiento}.` : ""}`,
  }[estado as string] ?? `¡Hola ${p.nombre}! Te escribimos por tu pedido #${p.numero}.`;
  const wa = enlaceWhatsapp(p.telefono.replace(/\D/g, "").length <= 10 ? `549${p.telefono.replace(/\D/g, "")}` : p.telefono, `${mensajeWa}\nSeguimiento: ${urlAbsoluta(`/pedido/${p.token_seguimiento}`)}`);

  return (
    <>
      <EncabezadoPagina
        titulo={`Pedido #${p.numero}`}
        volver={{ href: "/admin/pedidos", texto: "Pedidos" }}
        bajada={<>Realizado el {fechaHora(p.creado)}</>}
        acciones={
          <>
            <Insignia tono={ESTADOS_PEDIDO[estado].tono} className="text-sm">{ESTADOS_PEDIDO[estado].nombre}</Insignia>
            <Insignia tono={ESTADOS_PAGO[p.estado_pago]?.tono} className="text-sm">{ESTADOS_PAGO[p.estado_pago]?.nombre}</Insignia>
          </>
        }
      />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-6">
          <Tarjeta titulo="Productos">
            <ul className="-my-3 divide-y divide-linea">
              {p.pedido_items.map((it: { id: string; producto_id: string | null; producto_nombre: string; variante_nombre: string | null; sku: string | null; imagen_url: string | null; cantidad: number; cantidad_a_fabricar: number; precio_unitario: number; precio_lista: number; subtotal: number; personalizacion: string | null; promocion_nombre: string | null }) => (
                <li key={it.id} className="flex gap-4 py-3 text-sm">
                  <span className="relative h-16 w-14 shrink-0 overflow-hidden rounded-md bg-superficie-2"><Foto src={it.imagen_url} alt="" sizes="56px" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{it.producto_id ? <Link href={`/admin/productos/${it.producto_id}`} className="hover:text-salvia">{it.producto_nombre}</Link> : it.producto_nombre}</p>
                    <p className="text-tinta-suave">{[it.variante_nombre, it.sku && `SKU ${it.sku}`].filter(Boolean).join(" · ")}</p>
                    {it.personalizacion && <p className="mt-1 rounded-md bg-aviso-suave px-2 py-1 text-aviso">Personalización: {it.personalizacion}</p>}
                    {it.cantidad_a_fabricar > 0 && <p className="mt-1 text-xs text-info">{it.cantidad_a_fabricar} {it.cantidad_a_fabricar === 1 ? "unidad" : "unidades"} a fabricar</p>}
                    {it.promocion_nombre && <p className="text-xs text-arcilla-texto">Promoción: {it.promocion_nombre}</p>}
                  </div>
                  <div className="text-right tabular-nums">
                    <p>{it.cantidad} × {moneda(it.precio_unitario)}</p>
                    {Number(it.precio_lista) > Number(it.precio_unitario) && <s className="text-xs text-tinta-suave">{moneda(it.precio_lista)}</s>}
                    <p className="font-medium">{moneda(it.subtotal)}</p>
                  </div>
                </li>
              ))}
            </ul>
            <dl className="mt-4 ml-auto max-w-xs space-y-1 border-t border-linea pt-3 text-sm">
              <div className="flex justify-between"><dt className="text-tinta-suave">Subtotal</dt><dd className="tabular-nums">{moneda(p.subtotal)}</dd></div>
              {Number(p.descuento) > 0 && <div className="flex justify-between text-exito"><dt>Cupón {p.cupon_codigo}</dt><dd className="tabular-nums">−{moneda(p.descuento)}</dd></div>}
              {Number(p.recargo) !== 0 && <div className="flex justify-between"><dt className="text-tinta-suave">{Number(p.recargo) < 0 ? "Descuento medio de pago" : "Recargo medio de pago"}</dt><dd className="tabular-nums">{moneda(p.recargo)}</dd></div>}
              <div className="flex justify-between"><dt className="text-tinta-suave">Envío</dt><dd className="tabular-nums">{moneda(p.costo_envio)}</dd></div>
              <div className="flex justify-between border-t border-linea pt-2 text-base font-medium"><dt>Total</dt><dd className="tabular-nums">{moneda(p.total)}</dd></div>
            </dl>
          </Tarjeta>

          <div className="grid gap-6 md:grid-cols-2">
            <Tarjeta titulo="Cliente">
              <div className="space-y-1 text-sm">
                <p className="font-medium">{nombreCompleto(p.nombre, p.apellido)}</p>
                <p><a href={`mailto:${p.email}`} className="hover:text-salvia">{p.email}</a></p>
                <p>{p.telefono}</p>
                {p.documento && <p className="text-tinta-suave">DNI {p.documento}</p>}
                <Link href={`/admin/clientes/${p.cliente_id}`} className="mt-2 inline-block text-salvia hover:underline">Ver ficha e historial</Link>
              </div>
              {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp btn-chico mt-4"><Icono nombre="whatsapp" tamano={16} /> Escribirle por WhatsApp</a>}
            </Tarjeta>
            <Tarjeta titulo="Entrega y pago">
              <div className="space-y-1 text-sm">
                <p><span className="text-tinta-suave">Entrega:</span> {p.metodo_entrega_nombre}</p>
                {dir && (
                  <p>{dir.calle} {dir.numero}{dir.piso_depto ? ` ${dir.piso_depto}` : ""}, {dir.ciudad}, {dir.provincia} ({dir.codigo_postal}){dir.referencias && <span className="block text-tinta-suave">{dir.referencias}</span>}{dir.destinatario && <span className="block text-tinta-suave">Recibe: {dir.destinatario}</span>}</p>
                )}
                <p className="pt-2"><span className="text-tinta-suave">Pago:</span> {p.metodo_pago_nombre}</p>
                {p.pagos?.map((pg: { id: string; estado: string; monto: number; confirmado_en: string | null }) => (
                  <p key={pg.id} className="text-tinta-suave">{moneda(pg.monto)} · {pg.estado}{pg.confirmado_en ? ` · ${fechaHora(pg.confirmado_en)}` : ""}</p>
                ))}
                {p.notas_cliente && <p className="mt-2 rounded-md bg-superficie-2 px-2 py-1.5"><span className="text-tinta-suave">Nota del cliente:</span> {p.notas_cliente}</p>}
              </div>
            </Tarjeta>
          </div>

          <Tarjeta titulo="Historial">
            <ol className="space-y-3 text-sm">
              {historial.map((h: { id: number; estado_anterior: string | null; estado_nuevo: EstadoPedido; nota: string | null; usuario_id: string | null; creado: string }) => (
                <li key={h.id} className="flex gap-3">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-salvia" />
                  <div>
                    <p><span className="font-medium">{ESTADOS_PEDIDO[h.estado_nuevo]?.nombre ?? h.estado_nuevo}</span>{h.estado_anterior && <span className="text-tinta-suave"> (antes: {ESTADOS_PEDIDO[h.estado_anterior as EstadoPedido]?.nombre})</span>}</p>
                    <p className="text-xs text-tinta-suave">{fechaHora(h.creado)} · {!h.usuario_id ? "Tienda online" : h.usuario_id === p.usuario_id ? "Cliente" : "Equipo"}</p>
                    {h.nota && <p className="mt-0.5">{h.nota}</p>}
                  </div>
                </li>
              ))}
            </ol>
          </Tarjeta>
        </div>

        <aside className="space-y-6">
          <Tarjeta titulo="Cambiar estado"><CambiarEstado id={p.id} siguientes={(siguientes as EstadoPedido[]) ?? []} /></Tarjeta>
          {p.tipo_entrega === "envio" && envio && (
            <Tarjeta titulo="Seguimiento del envío"><DatosEnvio id={p.id} envio={envio} /></Tarjeta>
          )}
          <Tarjeta titulo="Notas internas"><NotasInternas id={p.id} notas={p.notas_internas} /></Tarjeta>
          <Tarjeta titulo="Enlace para el cliente">
            <p className="break-all text-xs text-tinta-suave">{urlAbsoluta(`/pedido/${p.token_seguimiento}`)}</p>
            <a href={`/pedido/${p.token_seguimiento}`} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-sm text-salvia hover:underline">Abrir seguimiento <Icono nombre="externo" tamano={14} /></a>
          </Tarjeta>
        </aside>
      </div>
    </>
  );
}
