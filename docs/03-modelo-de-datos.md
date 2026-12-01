# 03 · Modelo de datos y reglas de negocio

Todo el esquema está en `supabase/migrations/` (numeradas, idempotentes). Montos en `numeric(12,2)`.

## Entidades

| Entidad pedida | Tabla | Notas |
|---|---|---|
| Usuario | `auth.users` (Supabase) | Contraseña con hash bcrypt, verificación de email y recuperación |
| Rol / Permiso | `roles`, `permisos`, `rol_permisos` | `admin` tiene todo siempre; roles personalizados desde el panel (D-04) |
| — | `perfiles` | 1:1 con la cuenta: nombre, teléfono, **rol**, activo |
| Cliente | `clientes` | Comprador, con o sin cuenta (`usuario_id` opcional). Único por email (D-10) |
| Dirección | `direcciones` | N por cliente, una predeterminada |
| Producto | `productos` | Estado borrador/publicado/archivado, modo de stock (D-07), personalización, SEO, `ventas` |
| Categoría | `categorias` | Jerárquica (`padre_id`), sin ciclos (trigger), orden, imagen, ícono, SEO |
| ProductoCategoría | `producto_categorias` | N:M, una principal por producto |
| Variante | `variantes` | Todo producto tiene ≥ 1 (D-05). SKU, precio propio opcional, **stock**, mínimo |
| Atributo / ValorAtributo | `atributos`, `atributo_valores` | Configurables; tipo lista, color o texto; `filtrable` (D-06) |
| — | `variante_valores` | Combinación que define cada variante (aroma × tamaño…) |
| — | `producto_atributos` | Características descriptivas (tipo de cera, dimensiones…) |
| ImagenProducto | `producto_imagenes` | Orden, principal, texto alternativo, ruta en Storage |
| Inventario | `variantes.stock` + `stock_minimo` | Stock por variante; por producto = suma |
| MovimientoStock | `movimientos_stock` | Kardex: ingreso, egreso, ajuste, venta, devolución, con usuario y pedido |
| Carrito / ItemCarrito | `carritos`, `carrito_items` | De la cuenta o del invitado (cookie). Solo por RPC (D-11) |
| Pedido / DetallePedido | `pedidos`, `pedido_items` | Copia de precio, nombre e imagen al momento; `cantidad_a_fabricar` |
| — | `pedido_historial` | Cada cambio de estado con nota y autor |
| Pago | `pagos` | Proveedor, monto, estado, referencia externa (única por proveedor) |
| Envío | `envios` | Tipo, transportista, código y enlace de seguimiento, fechas |
| Cupón | `cupones` | % o monto, mínimo, usos totales y por cliente, vigencia, envío gratis |
| Promoción | `promociones` + `promocion_categorias` / `promocion_productos` | Automáticas, por tienda/categoría/producto, vigencia |
| Configuración | `configuracion` (fila única) | Negocio, marca, colores, moneda, contacto, redes, horarios, pedido mínimo |
| — | `metodos_pago`, `metodos_entrega` | Configurables desde el panel |
| Contenido | `bloques_contenido`, `paginas`, `banners`, `galeria`, `testimonios`, `preguntas_frecuentes` | Todo editable |
| — | `suscriptores`, `mensajes_contacto` | Newsletter y formulario de contacto |
| Auditoría | `auditoria` | Trigger genérico: tabla, registro, acción, quién, antes/después (D-14) |

## Reglas de negocio (dónde viven)

| Regla | Implementación |
|---|---|
| Precio = lista → promocional cargado → mejor promoción vigente; no se acumulan | `precio_variante()` — la usan catálogo, carrito y pedido |
| El navegador no manda precios ni totales | `crear_pedido()` recalcula todo y copia el precio a cada renglón |
| Stock inmediato: no se vende más de lo que hay | `carrito_agregar()`, `carrito_cambiar()`, `crear_pedido()` con bloqueo de fila |
| Bajo pedido: no controla stock; mixto: vende stock y fabrica el resto | `crear_pedido()` → `cantidad_a_fabricar` |
| El stock se descuenta al crear el pedido y vuelve al cancelarlo | `crear_pedido()` / `cambiar_estado_pedido()` vía `_mover_stock()` |
| El stock solo cambia por el kardex | sin permiso de `update(stock)` para la API; `registrar_movimiento_stock()` |
| Estados del pedido y transiciones válidas | `transiciones_pedido()` + `cambiar_estado_pedido()` (cancelar exige motivo) |
| Pago contra entrega se marca cobrado al entregar | `cambiar_estado_pedido('entregado')` |
| Cupón: vigencia, mínimo, usos totales y por cliente | `_evaluar_cupon()`; el uso se cuenta al crear el pedido y se devuelve al cancelar |
| Envío gratis desde un monto o por cupón | `crear_pedido()` |
| Recargo o descuento por medio de pago | `metodos_pago.recargo_porcentaje` aplicado en `crear_pedido()` |
| Medios de pago online solo con integración | `crear_pedido()` rechaza proveedores ≠ manual (docs/05) |
| Un producto vendido no se borra (se archiva) | `eliminar_producto()`; FK `restrict` desde `pedido_items` |
| Sin ciclos en categorías | trigger `tg_categoria_antes` |
| Siempre al menos un administrador activo; nadie cambia su propio rol | `asignar_rol()` |
| Límites anti-abuso | 5 pedidos por email por hora, 5 mensajes por hora, 50 renglones por carrito |

## Estados del pedido

```
pendiente ──► esperando_pago ──► pago_confirmado ──► en_preparacion ──► listo_para_retirar ──► entregado
    │               │                  │                   │        └─► enviado ───────────────┘
    └──────────┴──────────────────┴───────────────────┴──► cancelado (devuelve stock y cupón)
```
El estado inicial depende del medio de pago: si requiere pago previo (transferencia) → `esperando_pago`;
si no (efectivo al retirar) → `pendiente`.

## Permisos por rol (por defecto, editables)

| Permiso | Admin | Gestor | Cliente |
|---|:-:|:-:|:-:|
| Entrar al panel / resumen operativo | ✓ | ✓ | |
| Ver ventas y reportes (montos) | ✓ | | |
| Productos, variantes, atributos, imágenes | ✓ | ✓ | |
| Categorías | ✓ | ✓ | |
| Inventario | ✓ | ✓ | |
| Pedidos, pagos y envíos | ✓ | ✓ | |
| Ver clientes, mensajes y suscriptores | ✓ | ✓ | |
| Editar clientes | ✓ | | |
| Promociones y cupones | ✓ | | |
| Contenido del sitio | ✓ | | |
| Configuración del negocio | ✓ | | |
| Usuarios y permisos | ✓ | | |
| Auditoría | ✓ | | |

El cliente accede a su perfil, carrito e historial a través de funciones que devuelven solo lo suyo
(`mi_cuenta`, `mis_pedidos`, `mi_pedido`), nunca leyendo las tablas de pedidos directamente.

## Funciones expuestas a la API

| Quién | Funciones |
|---|---|
| Cualquiera | `catalogo_buscar`, `catalogo_filtros`, `categorias_publicas`, `producto_publico`, `carrito_*`, `crear_pedido`, `pedido_por_token`, `suscribir_newsletter`, `enviar_mensaje_contacto` |
| Con sesión (cada una verifica su permiso) | `mis_permisos`, `mi_cuenta`, `actualizar_mi_cuenta`, `guardar_direccion`, `mis_pedidos`, `mi_pedido`, `carrito_fusionar`, `guardar_producto`, `duplicar_producto`, `eliminar_producto`, `registrar_movimiento_stock`, `cambiar_estado_pedido`, `asignar_rol`, `guardar_permisos_rol`, `dashboard_resumen` |
| Nadie (internas) | `_mover_stock`, `_carrito_id`, `_carrito_json`, `_evaluar_cupon`, `_vincular_cliente`, `_precio_producto`, `_tarjeta_producto` |
