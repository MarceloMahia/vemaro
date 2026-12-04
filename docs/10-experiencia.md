# 10 · Experiencia de compra: mini carrito, buscador, vista rápida y transiciones (diciembre 2026)

Cuatro mejoras de experiencia tomando como referencia componentes de [21st.dev](https://21st.dev), construidas
con lo que la tienda ya usa (paneles `<dialog>` nativos, CSS y las transiciones de React 19.3), sin sumar
librerías (decisión D-21).

## Qué cambia para quien compra

| Mejora | Cómo funciona |
|---|---|
| **Mini carrito lateral** | Al agregar un producto (ficha, vista rápida o tarjeta) se abre un panel con lo agregado, el resto del carrito, el avance hacia el envío gratis, el subtotal y «Finalizar compra». Sube desde abajo en el celular y entra por la derecha en la computadora. Se cierra con Escape, tocando afuera o con «Seguir comprando». |
| **Agregar rápido** | Cada tarjeta del catálogo tiene un botón con una bolsa. Si el producto tiene una sola opción, lo agrega directo y abre el mini carrito; si tiene variantes (aroma, color, tamaño) o pide personalización, abre la **vista rápida** para elegir sin entrar a la ficha. |
| **Buscador con sugerencias** | Mientras se escribe aparecen productos con foto y precio, y las categorías que coinciden, con lo buscado resaltado (sin importar tildes). Flechas para recorrer, Enter para ir, Escape para cerrar, y «Ver los N resultados». En el celular ocupa toda la pantalla. |
| **Transiciones entre páginas** | Al tocar una tarjeta, la foto «viaja» hasta la ficha del producto y el resto se funde. En navegadores sin soporte la navegación funciona igual, sin animación. Con «reducir movimiento» activado no anima. |

## Ajustes de pantalla

- **Portada a pantalla completa en escritorio:** ocupa exactamente la primera pantalla (debajo del aviso y el
  encabezado) y la foto se adapta a la altura disponible. En notebooks de 768 px de alto la foto se cortaba.
- **Encastre suave al desplazarse por la portada:** al soltar el scroll cerca del comienzo de una sección, la
  página se acomoda para mostrarla entera. Es `scroll-snap` en modo «proximity»: no traba el desplazamiento si se
  suelta lejos de un borde. Desde tablet y sin «reducir movimiento».
- **Ficha de producto:** la foto principal nunca pasa el alto de la pantalla.
- **Vistas previas de Netlify:** el recuadro vacío abajo al centro es la barra de comentarios de Netlify («Netlify
  Drawer»), bloqueada por la política de seguridad de la tienda (solo permite marcos de Google Maps). En el sitio
  publicado no aparece; se puede desactivar desde la configuración de Deploy Previews en Netlify.

## Rendimiento (medido, no estimado)

Mismo build de producción de `main` y de esta rama, celular emulado con red lenta (1,6 Mb/s, 150 ms), tres corridas:

| Página | main | con las mejoras |
|---|---|---|
| Portada: contenido principal | ~0,99 s | ~1,01 s |
| Catálogo | ~0,84 s | ~0,88 s |
| Ficha | ~0,87 s | ~0,89 s |
| JavaScript hasta terminar de cargar (portada / ficha) | 172 / 179 KB | 170 / 175 KB |
| Saltos de diseño (CLS) | 0 | 0 |

Las diferencias de tiempo están dentro de la variación normal de la medición. El mini carrito, el panel del
buscador y la vista rápida **no se descargan con la página**: los dos primeros se bajan cuando el navegador queda
libre (o al pasar el mouse por el buscador) y la vista rápida recién la primera vez que se abre.

## Cómo está hecho

- **Lógica de compra compartida** (`components/tienda/producto/compra.tsx`): elegir variante, cantidad,
  personalización y agregar. La usan la ficha y la vista rápida, así se comportan igual.
- **Aviso «se agregó algo»** (`lib/carrito-lateral.ts`): un evento del navegador con el carrito que devuelve la
  base; el mini carrito lo escucha. Sin contexto global ni librerías.
- **Agregar rápido** (`agregarRapido` en `app/(tienda)/acciones.ts`): un solo viaje al servidor decide si agrega
  directo o devuelve el producto para la vista rápida.
- **Sugerencias** (`app/api/buscar`): la misma búsqueda del catálogo (cacheada e invalidada desde el panel), con
  caché de unos minutos en la CDN. No pasa por el proxy de sesión.
- **Transiciones**: `<ViewTransition name="foto-…">` en la tarjeta y en la foto principal de la ficha. En la
  portada, si un producto aparece en dos secciones, solo la primera tarjeta lleva el nombre (un nombre repetido
  anula la animación).

## Verificación

- Pruebas de punta a punta nuevas: agregar rápido con mini carrito y vista rápida, buscador con teclado, y
  navegación de la portada a la ficha sin errores de transición. La de compra completa pasa por el mini carrito.
- Pruebas unitarias del resaltado sin tildes.
- axe-core sin problemas con cada panel abierto (mini carrito y buscador en celular y escritorio, vista rápida
  en claro y oscuro).

## Tanda 2: galería, vistos recientemente, preguntas y progreso de compra

Referencias de 21st.dev tomadas como estructura y comportamiento, adaptadas a los tokens de la marca y sin
librerías (D-21):
[Carousel Cards](https://21st.dev/@kokonutd/components/carousel-cards) (fila de vistos),
[FAQ smooth](https://21st.dev/@hari7261/components/faq-smooth) (apertura suave de las preguntas) y los steppers
[Stepper](https://21st.dev/@kevingirelli/components/stepper) / [Steps](https://21st.dev/@adit-firdaus/components/steps)
(progreso de compra).

| Mejora | Cómo funciona |
| --- | --- |
| **Galería deslizable** | En el celular la foto se desliza con el dedo (scroll-snap nativo) y unos puntos muestran en cuál estás. En escritorio siguen las miniaturas y, al pasar el mouse, una lupa acerca la zona que señalás. Elegir una variante con foto propia sigue llevando a esa foto. |
| **Vistos recientemente** | La ficha, el carrito y la portada muestran los últimos productos que miraste en ese navegador («Seguí donde lo dejaste»). Solo se guardan los nombres de los productos en el navegador (nada en el servidor); precios y stock se piden al mostrarlos, así nunca aparecen desactualizados. |
| **Preguntas frecuentes** | Se abren y cierran con una animación suave (solo CSS) y, si hay más de cuatro, aparece un buscador que filtra sin importar tildes, abre las que coinciden y avisa si no hay resultados. |
| **Progreso de la compra** | Carrito → Datos y pago → Confirmación, arriba del carrito, del checkout y del pedido recién hecho. En el celular se lee el paso actual; los otros quedan como número (y completos para lectores de pantalla). |

### Cómo está hecho

- **Galería** (`components/tienda/producto/Galeria.tsx`): una sola pista con `scroll-snap`; al terminar de
  deslizar avisa qué foto quedó, y al elegir una miniatura, un punto o una variante la pista se desplaza sola.
  La lupa es CSS (`.lupa` en `globals.css`) y solo aplica con mouse.
- **Vistos** (`lib/vistos.ts`, `app/api/vistos`, `VistosRecientemente` + `FilaVistos`): la fila se descarga
  recién cuando está por entrar en pantalla y no suma a la carga inicial. La API es pública y cacheada en la CDN
  (no pasa por el proxy de sesión).
- **Preguntas** (`FiltroPreguntas`): filtra sobre el HTML ya renderizado (las respuestas siguen en la página para
  buscadores y para el JSON-LD de FAQ). La apertura suave usa `::details-content` + `interpolate-size`; en
  navegadores que no lo soportan simplemente se abre sin animación.
- **Progreso** (`ProgresoCompra`): componente de servidor, sin JavaScript.
- **Datos de demo**: el Kit Margarita tiene tres fotos en `supabase/seed.sql`, así la demo y las pruebas
  muestran el carrusel.

### Medición

JavaScript hasta terminar de cargar: portada 170 KB, catálogo 173 KB, ficha 176 KB (antes 170 / — / 175 KB).
La fila de vistos y el buscador de preguntas no se descargan con la página.

### Verificación

- Pruebas de punta a punta nuevas: carrusel con puntos en el celular, vistos recientemente (sin el producto
  actual en su propia ficha, y en el carrito) y buscador de preguntas sin tildes. La compra completa verifica el
  paso actual del progreso en el checkout y en la confirmación. Total: 17 pruebas.
- axe-core sin problemas en la ficha (celular y escritorio), el carrito, el checkout y las preguntas con el
  buscador en uso, en claro y oscuro.
