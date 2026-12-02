# 09 · Auditoría 2: SEO, UX/UI, frontend y arquitectura (diciembre 2026)

Segunda ronda, después del cambio de marca (ver [08 · Auditoría 360](08-auditoria.md)). Se revisaron los
códigos de estado, los metadatos y los datos estructurados de cada tipo de página, el sitemap, el recorrido
de compra en el celular, lo que descarga cada página (JavaScript, fuentes, imágenes), el manejo de errores,
la protección de los formularios públicos, las dependencias y el proceso de verificación.

## Resumen

| Área | Hallazgo | Cambio |
|---|---|---|
| SEO | Las categorías no tenían imagen al compartirse (WhatsApp, redes) | Usan la imagen de la categoría o, si no hay, la de la marca; también en la tarjeta de X/Twitter |
| SEO | El título y la descripción de la tienda hablaban solo de velas y yeso | «Tienda: regalos, souvenirs, deco y velas aromáticas», con descripción alineada con la bio |
| SEO | Las búsquedas internas (`/productos?q=…`) podían indexarse | Ahora llevan `noindex, follow` y el título «Resultados para…» |
| SEO | El sitemap no incluía las fotos de los productos | Hasta 5 fotos por producto (Google Imágenes) |
| SEO | La descripción del producto en los datos estructurados podía llevar Markdown | Texto limpio, recortado sin cortar palabras |
| SEO | Los datos del negocio (`Store`) no tenían imagen si no se subía una | Usan la imagen para compartir de la marca |
| SEO | Productos y páginas inexistentes responden 200 con `noindex` | Se mantiene a propósito (decisión D-20) |
| UX/UI | En el celular, el botón de compra queda arriba al leer la descripción y la ficha técnica | Barra fija abajo con el producto, el precio y «Agregar»; después de agregar cambia a «Ver carrito» |
| UX/UI | El carrito no decía cuánto faltaba para el envío gratis | Aviso con barra de avance (solo si hay un envío activo con «gratis desde») |
| UX/UI | Un error inesperado mostraba la pantalla genérica de Next.js, sin marca ni salida | Pantallas de error de la tienda, del panel y general: «Reintentar», volver al inicio y código del error |
| Frontend | Se precargaban 6 variantes de la tipografía de títulos | Un solo grosor en normal y cursiva: fuentes de 104 KB a 75 KB por página |
| Frontend | JavaScript de la portada: ~170 KB comprimido | Sin cambios: el 80 % es React y Next; el código propio es chico |
| Seguridad | El contacto limitaba solo por email (un bot que cambia de email lo esquiva) | Tope general de 30 mensajes cada 10 minutos (migración 08), con prueba |
| Seguridad | El newsletter no tenía trampa para bots | Campo invisible como en el contacto |
| Seguridad | Dependencias | `npm audit`: 0 vulnerabilidades en producción |
| Arquitectura | Las pruebas existían pero nadie las corría automáticamente | Integración continua en GitHub Actions con todas las suites (decisión D-19) |
| Arquitectura | La primera corrida de la integración continua encontró dos problemas que en local no aparecían: el chequeo de tipos dependía de archivos generados por un build previo, y al salir de la cuenta las precargas de «Mis pedidos» y «Direcciones» terminaban en 404 (el proxy las redirigía a ingresar, que no tiene esos segmentos) | `typecheck` genera los tipos de rutas antes de chequear; el proxy ya no intercepta las precargas del router (traen solo el esqueleto estático, sin datos privados) y las navegaciones reales siguen redirigiendo. Prueba nueva que reproduce la precarga exacta |
| Seguridad | Un cliente sin acceso al panel que llegara a `/admin` por una navegación interna podía quedar en un bucle de redirecciones | Va a su cuenta; con panel pero sin el permiso de una sección, al resumen |

## Verificación

- Tipos y lint sin errores.
- Pruebas unitarias: 25 de 25. Base de datos: 20 de 20 (1 omitida a propósito; incluye la nueva prueba
  antispam). Punta a punta: 11 de 11 (incluye la nueva de precargas sin sesión), contra el build de producción.
- axe-core sin problemas en la ficha (con la barra fija visible) y en el carrito (con el aviso de envío gratis).
- La barra de compra aparece aunque se baje de un tirón, agrega al carrito y no tapa el pie (la página
  reserva el espacio).

## Para aplicar en producción

Correr en Supabase → SQL Editor `supabase/migrations/20261202000200_antispam.sql` (además de la migración 07
de la auditoría anterior, si todavía no se corrió).

## Recomendaciones (próximos pasos)

- **Search Console:** dar de alta el dominio, enviar `https://<dominio>/sitemap.xml` y revisar cada tanto las
  páginas indexadas.
- **Dominio propio** (por ejemplo, `tiendavemaro.com.ar`): mejora la confianza y el posicionamiento frente
  a `*.netlify.app`. Después hay que actualizar `NEXT_PUBLIC_SITE_URL` en Netlify y la Site URL de Supabase.
- **Políticas de envío y devoluciones con datos concretos** (plazos, costos): con eso se pueden agregar al
  producto los datos estructurados de envío y devolución que Google muestra en los resultados de compras.
- **Reseñas reales de clientes:** permitirían mostrar estrellas en los resultados de Google (hoy los
  testimonios son generales, no por producto).
- **Mercado Pago:** el checkout ya está preparado; ver [05 · Pagos y envíos](05-pagos-y-envios.md).
