# 00 · Diagnóstico del proyecto existente

Fecha: diciembre 2026 · Alcance: repositorio `vemaro` (rama `main`, 5 commits) y los proyectos de
referencia **Almacén** (`almacen`), **MesaLista** (`restaurante`) y **Abogados** (`estudiojuridicoisama`).

## 1. Qué hay hoy

| Aspecto | Estado |
|---|---|
| Tipo de proyecto | Sitio estático de un curso de Front-End, publicado en Netlify (`vemaro.netlify.app`) |
| Tecnologías | HTML + CSS + JavaScript sin framework, sin build, sin dependencias |
| Backend | **No existe.** No hay servidor, API ni base de datos |
| Datos | Tres productos escritos a mano en el HTML (`Producto 1/2/3`, `$10.000`…) |
| Archivos | `index.html`, `pages/{productos,productos-detalle,carrito,nosotros,contacto}.html`, `css/` (4 hojas), `js/` (5 scripts, 2 vacíos), `assets/` (logo, 3 fotos, 1 video) |
| Marca | El HTML dice **Marcell** (plantilla del curso); las fotos reales, el repo y el dominio dicen **Vemaro** (etiqueta «VEMARO · Vela de soja aromática», Instagram `@tiendavemaro`) |

### Funcionalidades existentes (inventario)

| Funcionalidad | Dónde | Estado | Qué pasa con ella |
|---|---|---|---|
| Menú responsive con hamburguesa | `js/menu.js`, `js/script.js`, `css/responsive.css` | Funciona, pero se registra **dos veces** (dos scripts hacen lo mismo: el menú abre y cierra en el mismo clic en algunas páginas) | Se conserva como menú móvil accesible (un solo manejador, `aria-expanded`, cierre con Escape) |
| Modo oscuro con preferencia guardada | `js/main.js` | Con errores: dos listeners de clic (alterna dos veces → no cambia), el ícono no se actualiza, la preferencia se aplica después de pintar (parpadeo) | Se conserva como **«modo noche»** de la tienda, sin parpadeo (se aplica antes de pintar) |
| Grilla de productos destacados | `index.html` | Datos fijos, botón «Comprar» sin acción | Se reemplaza por destacados reales desde la base |
| Franja de beneficios (envíos, cuotas, compra segura) | `index.html` | Texto fijo | Se conserva, editable desde el panel |
| Llamado a la acción al catálogo | `index.html` | OK | Se conserva |
| Formulario de contacto (Formspree) | `pages/contacto.html` | El `_redirect` está **fuera** del `<form>` (no se envía); sin mensajes de éxito/error; mensajes en un servicio externo | Se conserva el formulario; los mensajes se guardan en la base y se leen en el panel |
| Página de carrito | `pages/carrito.html` | Tabla fija, `js/carrito.js` vacío | Se reemplaza por carrito real |
| Página de detalle | `pages/productos-detalle.html` | Un `<video>` apunta a un `.png`; tabla fija | Se reemplaza por ficha de producto real |
| Video `assets/video/video.mp4` | Sin uso (clip genérico de una playa, sin relación con la marca) | — | Se quita; los videos del taller se pueden sumar como contenido |

## 2. Problemas detectados

### Diseño y UX
- Estética genérica de plantilla (rojo `#e63946` sobre negro) que no tiene nada que ver con el producto
  (velas de soja color crema, cintas verde salvia, etiquetas con serif fina).
- El banner apunta a `assets/img/banner.jpg`, que **no existe**.
- Logo de 1536×1024 px y **2,4 MB** mostrado a 50×50 px.
- En móvil la grilla pasa a `display:flex` con cards al 50 % sin `wrap`: se desborda.
- Emojis como íconos (🛒, 🌙), botones sin `aria-label`, sin estados de foco.
- Las páginas internas son plantillas vacías («Bienvenido a la Página de Marcell / Pagina web de demostracion»).

### Navegación
- Rutas absolutas `/vemaro/...` (pensadas para GitHub Pages) que **no funcionan en Netlify**: en producción
  fallan los estilos y los enlaces de todas las páginas internas.
- Enlaces a `/vemaro/pages/inicio.html`, que no existe.
- Header y footer copiados en 6 archivos: cualquier cambio hay que repetirlo 6 veces.

### Rendimiento
- 3,3 MB de imágenes sin optimizar, sin `width/height` (saltos de diseño), sin carga diferida.
- Google Fonts sin `preconnect`; CSS en 4 archivos bloqueantes.

### SEO
- Todas las páginas con el mismo `<title>` («Marcell Store»), sin `meta description`, sin Open Graph,
  sin `canonical`, sin `sitemap.xml` ni `robots.txt`, sin datos estructurados, `alt="Producto 1"`.

### Seguridad y escalabilidad
- Sin autenticación, roles ni validaciones; no hay datos que proteger porque no hay datos.
- No hay forma de que una persona no técnica cambie un precio, una foto o un texto: todo es código.
- Sin pruebas ni CI.

### Conclusión
El proyecto actual es una **maqueta**: no tiene backend, datos ni lógica que reutilizar. Lo que sí se
reutiliza es el **contenido real** (fotos de productos, nombre y dominio) y las **funcionalidades de
interfaz** listadas arriba (menú móvil, modo oscuro, beneficios, contacto), ya corregidas.
**Evolucionar** el HTML estático hacia una tienda autoadministrable obligaría a escribir un backend igual,
así que la arquitectura nueva se construye sobre el mismo repositorio y el mismo hosting (Netlify),
manteniendo las URLs públicas que tienen sentido (`/productos`, `/nosotros`, `/contacto`, `/carrito`).

## 3. Proyectos de referencia: qué se toma y qué no

Los tres proyectos del mismo autor usan **Supabase** (Postgres + Auth + Storage + RLS) como backend;
MesaLista además usa **Next.js** (App Router) con sesión en cookies. Es el stack que el equipo ya conoce,
por eso se adopta (ver [D-01](02-decisiones.md#d-01)).

| Proyecto | Patrón que se reutiliza | Dónde queda en Vemaro |
|---|---|---|
| **MesaLista** | Next.js + `@supabase/ssr` (clientes `client`/`server`/`admin` con `server-only`) | `lib/supabase/*` |
| MesaLista | Protección del panel en **tres capas**: proxy → layout del panel → RLS | `proxy.ts`, `app/admin/layout.tsx`, migraciones |
| MesaLista | Roles en **un solo lugar** | Tabla `rol_permisos` + `lib/auth/permisos.ts` |
| MesaLista | Pedido con **total calculado en la base** (`crear_pedido`), cupones validados por RPC | `crear_pedido`, `validar_cupon` |
| MesaLista | Integración de Mercado Pago aislada en `lib/` y webhook en rutas de servidor | `lib/pagos/` (preparado, desactivado por defecto) |
| **Almacén** | «El navegador nunca escribe tablas de negocio con reglas: lee con RLS y llama RPC» | Stock, pedidos, carrito y cupones van por RPC |
| Almacén | **Kardex**: todo movimiento de stock queda registrado | `movimientos_stock` + `registrar_movimiento_stock` |
| Almacén | **Copias al momento** (precio y nombre en cada renglón del pedido) | `pedido_items` |
| Almacén | Montos `numeric(12,2)`, nunca `float` | Todo el esquema |
| Almacén | **Anular en vez de borrar** | Productos se archivan; pedidos se cancelan con historial |
| Almacén | Promociones: «se aplica la que más conviene, no se acumulan»; vigencia por fechas | `precio_variante()` |
| Almacén | Registro de decisiones (Contexto → Decisión → Consecuencias) y permisos explícitos por rol de API | `docs/02-decisiones.md`, migración de permisos |
| **Abogados** | Una **capa de acceso a datos** única que traduce errores al castellano | `lib/repos/*` + `lib/errores.ts` |
| Abogados | Archivos: se valida el **contenido real** (firma de bytes), tamaño máximo, re-codificación | `app/api/admin/imagenes` |
| Abogados | Auditoría en la base | Tabla `auditoria` + triggers |
| Abogados | SEO técnico: un `h1`, canonical, OG, JSON-LD, sitemap, robots, verificador | `app/sitemap.ts`, `app/robots.ts`, `lib/seo.ts` |
| Abogados | Pruebas de RLS en Postgres real y prueba de humo en 3 anchos (375/768/1280) | `tests/` |
| Abogados | Encabezados de seguridad (CSP, `nosniff`, `noindex` en zonas privadas) | `next.config.ts` |

**No se copian** (no corresponden al negocio): reservas y plano de mesas, cocina, puntos y beneficios
(MesaLista); caja offline, balanza, facturación fiscal, cuenta corriente, competencia (Almacén);
trámites y expedientes (Abogados).
