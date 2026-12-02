# 02 · Registro de decisiones

Formato tomado de *almacen*: **Contexto → Decisión → Consecuencias**. Si una decisión cambia, no se borra:
se agrega otra que la reemplaza.

---

### D-01 · Next.js + Supabase, en el mismo repo y en Netlify <a id="d-01"></a>
- **Contexto:** el sitio actual es HTML estático sin backend. Hace falta base de datos, autenticación,
  archivos, panel y SEO. Los tres proyectos de referencia del equipo usan Supabase; MesaLista usa Next.js.
- **Decisión:** Next.js (App Router, TypeScript) como frontend y servidor de páginas; Supabase como backend
  (Postgres + RLS, Auth, Storage). Se sigue publicando en Netlify, que soporta Next.js sin configuración.
- **Consecuencias:** sin backend propio que mantener; plan gratuito de ambos alcanza para empezar. El SEO se
  resuelve con renderizado en servidor. Hay que evitar que el proyecto gratuito de Supabase se pause
  (respaldos y keep-alive como en *almacen*, pendiente de configurar en la cuenta real).

### D-02 · TypeScript
- **Contexto:** MesaLista y Almacén están en JavaScript. Acá hay montos, estados y muchos formularios.
- **Decisión:** TypeScript estricto. Los DTO son esquemas `zod` de los que se deducen los tipos.
- **Consecuencias:** errores de forma detectados al compilar; la validación del navegador y del servidor es la misma.

### D-03 · La seguridad vive en la base (RLS + RPC), el servidor la repite
- **Contexto:** pedido explícito: «no confiar en ocultar botones».
- **Decisión:** tres capas como en MesaLista: `proxy.ts` (sesión), layout/acciones del panel
  (`requierePermiso()`), y RLS en cada tabla con la función `tiene_permiso()`. Las operaciones con reglas
  (carrito, pedido, stock, cupones, estados) son funciones `security definer` que validan todo adentro.
- **Consecuencias:** aunque alguien llame a la API de Supabase directamente con su sesión, la base rechaza lo
  que no le corresponde. Hay pruebas automáticas por rol.

### D-04 · Roles con permisos configurables
- **Contexto:** se piden tres roles (admin, gestor, cliente) y que el sistema sirva para otros rubros.
- **Decisión:** tablas `roles`, `permisos` y `rol_permisos`. Los permisos son fijos (los usa el código); qué
  rol tiene qué permiso se edita desde el panel. El rol `admin` tiene siempre todos.
- **Consecuencias:** se puede crear, por ejemplo, un rol «Ventas» solo con pedidos y clientes sin tocar código.

### D-05 · Cada producto tiene al menos una variante
- **Contexto:** hay productos simples y productos con aroma/tamaño/color. Mezclar dos modelos complica el
  carrito, el stock y los pedidos.
- **Decisión:** como Shopify: todo producto tiene variantes; uno «simple» tiene una sola, predeterminada e
  invisible en la tienda. Stock, SKU y precio opcional viven en la variante.
- **Consecuencias:** carrito, pedido y kardex siempre apuntan a una variante. «Stock por producto» es la suma.

### D-06 · Atributos configurables, no columnas fijas
- **Contexto:** velas (aroma, color, tamaño, peso, cera) y yeso (modelo, dimensiones, terminación) tienen
  atributos distintos, ninguno obligatorio, y el sistema debe adaptarse a otros rubros.
- **Decisión:** `atributos` + `atributo_valores`. Un atributo puede **definir variantes** (aroma, tamaño) o
  ser **descriptivo** del producto (tipo de cera, dimensiones). Los marcados como `filtrable` aparecen solos
  como filtros del catálogo.
- **Consecuencias:** agregar «Material» o «Talle» es un alta en el panel, no una migración.

### D-07 · Tres modos de stock
- **Contexto:** hay productos con stock inmediato y otros que se fabrican bajo pedido.
- **Decisión:** `modo_stock` por producto: `inmediato` (no se vende más de lo que hay), `bajo_pedido` (no
  controla stock; muestra días de elaboración) y `mixto` (vende el stock y, si falta, el resto se fabrica).
- **Consecuencias:** el renglón del pedido guarda `cantidad_a_fabricar`; la ficha muestra el tiempo estimado.

### D-08 · El stock se descuenta al crear el pedido y vuelve al cancelarlo
- **Contexto:** pagos manuales (transferencia) tardan; si el stock baja recién al cobrar, se sobrevende.
- **Decisión:** `crear_pedido` descuenta en la misma transacción (movimiento `venta` en el kardex) con bloqueo
  de fila (`for update`). Cancelar devuelve (movimiento `devolucion`).
- **Consecuencias:** nunca hay sobreventa de productos con stock inmediato. Un pedido abandonado retiene stock
  hasta que se cancela desde el panel.

### D-09 · Precio calculado en la base; el navegador no manda precios
- **Contexto:** regla heredada de MesaLista y Almacén.
- **Decisión:** `precio_variante()` es la única fórmula: precio de lista → precio promocional del producto →
  mejor promoción automática vigente (por producto o categoría, incluidas subcategorías). No se acumulan:
  gana la que más conviene al cliente. El cupón se aplica después sobre el subtotal.
- **Consecuencias:** la tienda muestra el mismo precio que cobra el pedido. Cada renglón del pedido guarda el
  precio del momento.

### D-10 · Compra sin cuenta, con historial si te registrás
- **Contexto:** pedir registro antes de comprar baja la conversión.
- **Decisión:** el checkout acepta invitados (nombre, email, teléfono). Se crea o reutiliza un `cliente` por
  email. Cuando alguien **verifica** ese email al registrarse, sus pedidos anteriores pasan a su cuenta.
- **Consecuencias:** el seguimiento del pedido de un invitado es por un enlace con token imposible de adivinar.

### D-11 · Carrito en la base, identificado por cookie
- **Contexto:** se pide carrito persistente y las entidades Carrito/ItemCarrito.
- **Decisión:** el carrito vive en Postgres. Un invitado lo identifica con una cookie `httpOnly` con un UUID
  aleatorio; al ingresar, se fusiona con el de su cuenta. Todas las operaciones son RPC.
- **Consecuencias:** el carrito sobrevive a cerrar el navegador y sigue a la persona entre dispositivos cuando
  inicia sesión; los precios del carrito siempre son los vigentes.

### D-12 · Next 16 con Cache Components
- **Contexto:** la tienda debe ser rápida y estar al día cuando el panel cambia algo.
- **Decisión:** datos públicos con `'use cache'` + `cacheTag` (`catalogo`, `contenido`, `config`); cada acción
  del panel llama a `updateTag`. Sesión y carrito se leen dentro de `<Suspense>`.
- **Consecuencias:** las páginas públicas salen de caché y se actualizan en el momento en que el panel guarda.

### D-13 · Imágenes: validar contenido real y re-codificar en el servidor
- **Contexto:** los dueños suben fotos del celular (4-8 MB, HEIC, con datos GPS).
- **Decisión:** la subida pasa por `/api/admin/imagenes`: verifica permiso, firma de bytes (JPEG, PNG, WEBP,
  AVIF), máximo 8 MB; `sharp` la rota según EXIF, la achica a 1600 px, la pasa a WEBP y borra metadatos.
  El bucket además limita tipo y tamaño.
- **Consecuencias:** imágenes livianas y sin datos personales; un archivo disfrazado se rechaza.

### D-14 · Auditoría por triggers
- **Contexto:** se pide auditar acciones administrativas.
- **Decisión:** un trigger genérico guarda en `auditoria` quién, qué tabla, qué registro y el antes/después
  de cada alta, cambio o baja en las tablas administradas.
- **Consecuencias:** se audita también lo que se haga por fuera del panel (SQL, API).

### D-15 · Identidad visual a partir del producto real
- **Contexto:** la plantilla roja/negra no representa a la marca; las fotos muestran velas de soja crema,
  cintas verde salvia y etiquetas con serif fina.
- **Decisión:** paleta cera (crema), salvia, arcilla (terracota) y tinta; serif editorial (Cormorant) para
  títulos y sans geométrica (Jost) para texto; etiquetas en versalitas espaciadas como la etiqueta del frasco.
  Los colores principales se pueden cambiar desde Configuración.
- **Consecuencias:** la tienda se diferencia de una plantilla; el panel usa la misma familia con una paleta
  neutra y densa para trabajar.

### D-16 · Marca por defecto «Vemaro»
- **Contexto:** el HTML decía «Marcell» (plantilla del curso) pero el producto, el repo y el dominio son Vemaro.
- **Decisión:** los datos iniciales usan Vemaro. Nombre, logo, favicon y colores se cambian desde el panel.
- **Consecuencias:** el logo «Marcell» queda en `public/img/legacy/` por si se quiere recuperar.

### D-17 · Marca Vemaro: logo, verde oliva y modo oscuro en una sola definición
- **Contexto:** la tienda usaba el nombre como logo y una paleta salvia/terracota; la marca tiene su sello
  circular (el de Instagram) y pidió verde oliva con versión oscura. El panel era siempre claro.
- **Decisión:** el sello (`public/marca/logo.png`) es el logo por defecto, acompañado del nombre porque a
  40 px el texto del sello no se lee; favicon, ícono de celular, imagen para compartir y emails lo usan.
  Paleta crema + oliva (`#5b6a2e`) + caramelo (`#a3561f`). Cada token se define una vez con `light-dark()`:
  el sistema elige el modo y la persona puede forzarlo (tienda y panel). Los neutros oscuros se mezclan con
  `color-mix` desde el color primario (no con `oklch` relativo: con colores casi grises el tono se pierde y
  vira al rosa). Detalles: ramitas de olivo, brillos, vela que titila, sello giratorio, cinta de frases
  editable, apariciones al hacer scroll sin JavaScript; todo se apaga con «reducir movimiento».
- **Consecuencias:** los nombres de los tokens se conservan (`salvia` = primario, `arcilla` = acento) para no
  tocar cientos de clases. La migración 07 actualiza colores y textos solo si siguen con los valores de partida.
  Si se sube un logo en alta resolución desde Configuración, reemplaza al sello en toda la tienda.

### D-18 · Sin caché de fetch para las lecturas públicas
- **Contexto:** la auditoría mostró que un build nuevo podía prerenderizar la portada con productos de un
  build anterior: Next guardaba cada respuesta de Supabase en `.next/cache/fetch-cache`, que Netlify conserva
  entre deploys.
- **Decisión:** el cliente público pide con `cache: "no-store"`; la única caché es la de `'use cache'`, con
  etiquetas que el panel invalida al guardar.
- **Consecuencias:** después de un deploy se ve siempre el catálogo real; la prueba de punta a punta del panel
  confirma que los cambios siguen apareciendo al instante.

### D-19 · Integración continua con las mismas pruebas que se corren a mano
- **Contexto:** las suites existían pero dependían de que alguien las corriera; GitHub no verificaba nada.
- **Decisión:** un solo flujo de GitHub Actions que levanta Supabase local en Docker y corre tipos, lint,
  unitarias, base de datos, build y punta a punta.
- **Consecuencias:** cada PR muestra si rompe algo antes de llegar a la tienda; tarda unos minutos por PR
  (dentro de los minutos gratuitos de GitHub para un repositorio de este tamaño).

### D-20 · 404 de productos y páginas: se aceptan con `noindex`
- **Contexto:** con Cache Components la respuesta empieza a transmitirse antes de saber si el producto
  existe; un producto inexistente responde 200 con la página «no encontrado» y `<meta name="robots"
  content="noindex">` (comportamiento documentado de Next.js).
- **Decisión:** se mantiene. La alternativa (consultar la base en el proxy en cada visita a una ficha) suma
  una consulta y latencia a todas las visitas reales para mejorar solo el código de estado de URLs que no existen.
- **Consecuencias:** Google no indexa esas URLs; Search Console puede listarlas como «soft 404», sin efecto
  en el posicionamiento del resto del sitio. Las rutas que no coinciden con ninguna sección sí devuelven 404.

### D-21 · 21st.dev como referencia, no como dependencia
- **Contexto:** se conectó 21st.dev para mejorar la experiencia. Sus componentes suelen depender de `motion`,
  `vaul`, `sonner` o `cmdk` (10 a 40 KB de JavaScript cada una) y de la estructura de shadcn/ui, que la tienda no usa.
- **Decisión:** usarlo como catálogo de patrones (drawer, autocomplete, quick view) y construir cada pieza con
  `<dialog>`, CSS y React 19.3 (`<ViewTransition>`), con los tokens de la marca. Las piezas que se usan con una
  interacción se cargan aparte, en reposo o al primer uso.
- **Consecuencias:** las mejoras no agregan dependencias y el JavaScript hasta terminar de cargar quedó igual o
  por debajo de antes. Si en el futuro se suma un componente de 21st.dev tal cual, medir antes y después.

