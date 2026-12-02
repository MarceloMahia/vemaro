# 08 · Auditoría 360 (diciembre 2026)

Revisión completa de la tienda y del panel después de la puesta en producción, junto con el cambio de
identidad: logo de Vemaro, paleta verde oliva y modo oscuro.

## Cómo se revisó

| Qué | Cómo |
|---|---|
| Estética y experiencia | Capturas de 11 páginas de la tienda y 6 del panel, en celular (390 px) y escritorio (1440 px), en modo claro y oscuro. Se revisó también la tienda **vacía**, que es el estado real de producción hoy. |
| Accesibilidad | axe-core (WCAG 2.1 AA y buenas prácticas) sobre las mismas vistas: 56 en total. |
| Rendimiento | Carga en un celular emulado (Pixel 7) con red lenta simulada (1,6 Mb/s, 150 ms). |
| Funcionamiento | Las tres suites del proyecto: unitarias, base de datos (RLS y reglas) y de punta a punta en navegador. |
| Código, SEO, seguridad y operación | Lectura del código, de los encabezados HTTP, de los metadatos y del proceso de build y deploy. |

## Resultado

| Área | Antes | Después |
|---|---|---|
| Accesibilidad (axe) | 12 tipos de problema; contraste insuficiente en 20 vistas | **0 problemas en 56 vistas** |
| Modo oscuro | Solo en la tienda, tonos marrones; el panel siempre claro | Tienda y panel, en verde oliva, con selector en los dos |
| Marca | El nombre en texto; favicon genérico | Sello de Vemaro en el encabezado, el pie, la pestaña, el ícono del celular, la imagen para compartir y los emails |
| Mensaje | «Velas de soja y piezas de yeso» | El de la bio: regalos, souvenirs y decohome; entregas a coordinar; consultas por DM o WhatsApp |
| Carga en celular (portada) | — | Primer contenido y contenido principal en ~1 s, sin saltos de diseño (CLS 0), ~390 KB |
| Pruebas | 22 + 19 + 10 | 22 unitarias, 19 de base de datos y 10 de punta a punta: todas pasan |

## Hallazgos y cambios

### Marca y estética
- **Logo:** el sello circular se usa como logo por defecto, acompañado del nombre porque a 40 px el texto del
  sello no se lee. Se generaron favicon (`/favicon.ico`), ícono para celular, imagen para compartir en redes
  y WhatsApp (1200 × 630) y logo en los emails.
- **Paleta verde oliva** (crema `#f5f3e9`, oliva `#5b6a2e`, caramelo `#a3561f`) con **versión oscura** en
  tonos oliva casi negros. Se define cada color una sola vez para los dos modos, así no quedan diferencias.
- **Detalles que dan vida**, todos sutiles y apagados si el sistema pide «reducir movimiento»:
  ramitas de olivo, brillos (el ✨ de la bio), sello con el logo y un aro de texto que gira lento, vela que
  titila cuando falta una foto, **cinta de frases** editable debajo de la portada, secciones que aparecen al
  hacer scroll (sin JavaScript), tarjetas que se elevan, subrayado animado en el menú y el botón de WhatsApp
  que late tres veces al llegar.
- **Sin huecos:** donde no hay foto se ve el sello rodeado de ramitas o una vela sobre degradé, en vez de un
  rectángulo vacío.

### Experiencia de uso
- **Buscador en el celular:** antes solo estaba dentro del menú; ahora tiene su botón en el encabezado y se
  abre a todo el ancho. El modo noche pasó al menú del celular para hacerle lugar.
- **Categorías vacías:** el menú y el pie ya no muestran categorías sin productos (llevaban a una página vacía).
- **WhatsApp en la ficha de producto:** en el celular el botón flotante tapaba la descripción; ahí se oculta
  porque la ficha ya tiene su botón «Consultar por WhatsApp».
- **Barra de aviso:** en el celular ocupaba dos renglones; ahora entra en uno.
- **Textos:** portada, beneficios, barra de aviso, eslogan y descripción alineados con la bio.

### Accesibilidad (todo lo que marcó axe)
- Contraste: los distintivos de descuento (blanco sobre terracota, 4,28:1) y, en modo oscuro, contadores y
  distintivos con texto blanco sobre color claro.
- Estructura: la página 404 tenía dos `<main>`; el catálogo saltaba de `h1` a `h3`; la barra de aviso y el
  botón de WhatsApp quedaban fuera de toda región; en el panel, la barra lateral era una región complementaria
  dentro del encabezado.
- Lectores de pantalla: estrellas de los testimonios con etiqueta sobre un elemento que no la admite;
  miniaturas sin foto anunciadas como imagen sin nombre; menú de usuario del panel sin nombre en el celular;
  gráfico de ventas marcado como imagen pero con barras navegables adentro.
- Teclado: los testimonios, que en el celular se desplazan de costado, no se podían recorrer con el teclado.

### SEO
- Categorías sin productos con `noindex` (vuelven a indexarse solas al cargar productos); el sitemap ya las omitía.
- Imagen para compartir con logo y eslogan; logo de la marca en los datos estructurados (`Store`).
- Palabras clave y descripción del sitio actualizadas con la bio.

### Rendimiento
- El logo se sirve optimizado (29 KB el original; el navegador recibe la versión del tamaño justo).
- Las apariciones al hacer scroll usan animaciones ligadas al scroll del navegador: no suman JavaScript.
- Medición en celular con red lenta: portada ~1 s, catálogo ~0,9 s, ficha ~0,5 s hasta el contenido
  principal; sin saltos de diseño.

### Datos y caché
- **Datos viejos después de un deploy:** Next guardaba cada respuesta de Supabase en una caché de archivos
  que Netlify conserva entre builds. Un deploy nuevo podía mostrar productos o precios de un build anterior
  durante unos minutos. Las lecturas públicas ya no usan esa caché: solo la que el panel invalida al guardar
  (decisión D-18).

### Seguridad
- No se agregaron superficies nuevas: los cambios son visuales, de contenido y de caché. Siguen vigentes los
  encabezados de seguridad (CSP, HSTS en HTTPS, `frame-ancestors 'none'`) y la validación de permisos en el
  servidor. Las 19 pruebas de RLS y reglas de negocio pasan.

### Operación (resuelto hoy)
- Netlify publicaba la carpeta del repositorio en lugar de la app y la portada daba 404: se fijó el
  adaptador oficial de Next.js en `netlify.toml`.
- El escaneo de secretos de Netlify habría frenado el build por las variables públicas de Supabase: se
  excluyeron del escaneo.

## Para aplicar en producción

1. **Base de datos:** correr en Supabase → SQL Editor el archivo
   `supabase/migrations/20261202000100_marca_oliva.sql`. Cambia colores y textos solo si siguen con los valores
   de partida y agrega la cinta de frases.
2. **Emails:** volver a pegar en Supabase → Authentication → Emails las plantillas de `supabase/templates/`
   (ahora tienen el logo y los colores nuevos).

## Recomendaciones para el negocio

- **Cargar el número de WhatsApp, el email y los horarios** en Configuración. Hoy la base de producción no
  tiene número: no aparecen el botón flotante ni los botones de consulta, y la bio invita a escribir por
  WhatsApp.
- **Logo en alta resolución:** el sello disponible mide 150 px. Se ve bien en tamaños chicos, pero conviene
  subir desde Configuración una versión de 512 px o más (ideal PNG con fondo transparente o SVG).
- **Fotos de producto:** las fotos heredadas del sitio anterior son de baja resolución (unos 350 px de ancho).
  Con fotos de 1200 px o más, bien iluminadas y con fondo neutro, la tienda gana mucho; el panel ya las recorta
  y optimiza.
- **Testimonios reales** y fotos para la galería y para la sección «Nuestro taller».
- **SMTP propio** antes de abrir (el correo de Supabase tiene un límite bajo de envíos por hora).
