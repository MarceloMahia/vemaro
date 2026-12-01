# 05 · Pagos y envíos: qué hay y cómo extenderlo

## Hoy (funciona sin integraciones)

- **Medios manuales** (`metodos_pago.proveedor = 'manual'`): transferencia, efectivo al retirar, o los que se
  creen desde el panel. El pedido queda *esperando pago* o *pendiente*; el equipo confirma el pago desde el
  detalle del pedido (`cambiar_estado_pedido('pago_confirmado')` registra quién y cuándo en `pagos`).
- **Entregas configurables** (`metodos_entrega`): retiro o envío, costo fijo, envío gratis desde un monto,
  tiempo estimado, punto de retiro. El costo lo calcula `crear_pedido()`.
- **Seguimiento**: `envios` guarda transportista, código y enlace; el cliente los ve en `/pedido/<token>`.

## Mercado Pago (preparado, no activado)

El modelo ya lo contempla: `metodos_pago` tiene la fila `mercadopago` (inactiva), `pagos` guarda
`proveedor`, `referencia_externa` (única por proveedor) y `datos` (respuesta cruda). Mientras no esté
integrado, la tienda no ofrece medios ≠ manual y `crear_pedido()` los rechaza.

Pasos para activarlo (patrón de MesaLista, `lib/mercadopago.js`):

1. Credenciales en el servidor: `MP_ACCESS_TOKEN` y `MP_WEBHOOK_SECRET` (nunca con prefijo `NEXT_PUBLIC_`).
2. `lib/pagos/mercadopago.ts` (`server-only`): crear la *preferencia* de Checkout Pro con los renglones y el
   total **leídos del pedido en la base**, `external_reference = pedido.id` y `notification_url` al webhook.
3. En `crearPedido` (Server Action), si el medio es `mercadopago`, crear la preferencia y redirigir al
   `init_point` en lugar del seguimiento.
4. `app/api/pagos/webhook/route.ts`: verificar la firma `x-signature`, consultar el pago a la API de MP
   (no confiar en el cuerpo), y con la clave `service_role` llamar a una función `registrar_pago_online()`
   que, si el monto coincide, inserte/actualice `pagos` (idempotente por `referencia_externa`) y pase el
   pedido a `pago_confirmado`.
5. Quitar la guarda de `crear_pedido()` y el filtro `proveedor = 'manual'` de `obtenerMetodos()`.
6. Activar el medio desde **Configuración → Medios de pago**.

## Operadores logísticos

`metodos_entrega` admite cualquier cantidad de modalidades. Para cotizar en línea (Andreani, Correo
Argentino, etc.): agregar una columna `proveedor` en `metodos_entrega`, una ruta de servidor que cotice
con el código postal del carrito y pasar el costo cotizado a `crear_pedido()` validándolo del lado del
servidor (por ejemplo, re-cotizando o firmando la cotización). La tabla `envios` ya guarda transportista,
código y enlace de seguimiento.
