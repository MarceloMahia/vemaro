-- =====================================================================
-- 06 · Datos iniciales del negocio (se aplican también en producción)
--
-- Solo estructura y textos de partida, todos editables desde el panel.
-- NO incluye productos, precios, testimonios ni pedidos: eso lo carga el
-- negocio (los datos de demostración están en supabase/seed.sql, solo local).
-- Idempotente: no pisa lo que el negocio ya haya editado.
-- =====================================================================

update public.configuracion set
  nombre_comercial = 'Vemaro',
  eslogan = 'Velas de soja y artesanías de yeso, hechas a mano',
  descripcion = 'Velas aromáticas de soja, velas decorativas, figuras y objetos de yeso hechos a mano. Regalos, souvenirs y piezas personalizadas.',
  instagram = 'tiendavemaro',
  tiktok = 'tiendavemaro',
  whatsapp_mensaje = '¡Hola Vemaro! Quería hacer una consulta.',
  palabras_clave = 'velas artesanales, velas aromáticas, velas de soja, artesanías de yeso, decoración artesanal, souvenirs, regalos'
where id = 1 and nombre_comercial = 'Mi tienda';

insert into public.metodos_pago (codigo, nombre, descripcion, instrucciones, proveedor, requiere_pago_previo, recargo_porcentaje, solo_retiro, activo, orden) values
  ('transferencia', 'Transferencia bancaria', 'Pagás desde tu banco o billetera virtual.',
   'Te enviamos el alias y el CBU por email o WhatsApp. Preparamos tu pedido cuando se acredita el pago.',
   'manual', true, 0, false, true, 10),
  ('efectivo', 'Efectivo al retirar', 'Pagás en efectivo cuando retirás tu pedido.',
   'Abonás en efectivo en el momento del retiro.', 'manual', false, 0, true, true, 20),
  ('mercadopago', 'Mercado Pago', 'Tarjetas, dinero en cuenta y cuotas.',
   null, 'mercadopago', true, 0, false, false, 30)
on conflict (codigo) do nothing;

insert into public.metodos_entrega (codigo, nombre, descripcion, tipo, costo, gratis_desde, direccion_retiro, tiempo_estimado, activo, orden) values
  ('retiro', 'Retiro', 'Coordinamos día y horario de retiro.', 'retiro', 0, null, null, 'Te avisamos cuando esté listo', true, 10),
  ('envio_domicilio', 'Envío a domicilio', 'Envío a tu dirección.', 'envio', 0, null, null, '3 a 7 días hábiles', false, 20)
on conflict (codigo) do nothing;

-- ---------------------------------------------------------------------
-- Atributos (D-06). Los filtrables aparecen solos como filtros del catálogo.
-- ---------------------------------------------------------------------
insert into public.atributos (nombre, slug, tipo, unidad, filtrable, orden) values
  ('Tipo de producto', 'tipo', 'seleccion', null, true, 10),
  ('Aroma', 'aroma', 'seleccion', null, true, 20),
  ('Color', 'color', 'color', null, true, 30),
  ('Tamaño', 'tamano', 'seleccion', null, true, 40),
  ('Material', 'material', 'seleccion', null, true, 50),
  ('Tipo de cera', 'cera', 'seleccion', null, false, 60),
  ('Terminación', 'terminacion', 'seleccion', null, false, 70),
  ('Modelo', 'modelo', 'texto', null, false, 80),
  ('Peso', 'peso', 'texto', 'g', false, 90),
  ('Dimensiones', 'dimensiones', 'texto', 'cm', false, 100),
  ('Duración aproximada', 'duracion', 'texto', 'h', false, 110)
on conflict (slug) do nothing;

insert into public.atributo_valores (atributo_id, valor, slug, color_hex, orden)
select a.id, v.valor, v.slug, v.color_hex, v.orden
from (values
  ('tipo', 'Vela en frasco', 'vela-en-frasco', null, 10), ('tipo', 'Vela escultura', 'vela-escultura', null, 20),
  ('tipo', 'Figura', 'figura', null, 30), ('tipo', 'Maceta', 'maceta', null, 40), ('tipo', 'Bandeja', 'bandeja', null, 50),
  ('tipo', 'Portavelas', 'portavelas', null, 60), ('tipo', 'Kit de regalo', 'kit-de-regalo', null, 70),
  ('aroma', 'Flores blancas', 'flores-blancas', null, 10), ('aroma', 'Lavanda', 'lavanda', null, 20),
  ('aroma', 'Vainilla', 'vainilla', null, 30), ('aroma', 'Coco', 'coco', null, 40),
  ('aroma', 'Frutos rojos', 'frutos-rojos', null, 50), ('aroma', 'Canela', 'canela', null, 60),
  ('aroma', 'Sándalo', 'sandalo', null, 70), ('aroma', 'Sin aroma', 'sin-aroma', null, 80),
  ('color', 'Blanco', 'blanco', '#f4f1ea', 10), ('color', 'Crema', 'crema', '#eadcc2', 20),
  ('color', 'Rosa', 'rosa', '#e7bcbc', 30), ('color', 'Verde salvia', 'verde-salvia', '#9cae88', 40),
  ('color', 'Terracota', 'terracota', '#c0714f', 50), ('color', 'Gris', 'gris', '#a3a19b', 60),
  ('color', 'Negro', 'negro', '#2b2a28', 70),
  ('tamano', 'Chico', 'chico', null, 10), ('tamano', 'Mediano', 'mediano', null, 20), ('tamano', 'Grande', 'grande', null, 30),
  ('material', 'Cera de soja', 'cera-de-soja', null, 10), ('material', 'Yeso', 'yeso', null, 20),
  ('material', 'Vidrio', 'vidrio', null, 30), ('material', 'Cerámica', 'ceramica', null, 40),
  ('cera', 'Soja', 'soja', null, 10), ('cera', 'Coco y soja', 'coco-y-soja', null, 20), ('cera', 'Abeja', 'abeja', null, 30),
  ('terminacion', 'Natural', 'natural', null, 10), ('terminacion', 'Pintado a mano', 'pintado-a-mano', null, 20),
  ('terminacion', 'Patinado', 'patinado', null, 30), ('terminacion', 'Laqueado', 'laqueado', null, 40)
) as v(atributo, valor, slug, color_hex, orden)
join public.atributos a on a.slug = v.atributo
on conflict (atributo_id, slug) do nothing;

-- ---------------------------------------------------------------------
-- Categorías pedidas por el negocio (jerarquía de dos niveles)
-- ---------------------------------------------------------------------
insert into public.categorias (nombre, slug, descripcion, icono, orden, seo_titulo, seo_descripcion) values
  ('Velas', 'velas', 'Velas artesanales de cera de soja: aromáticas, decorativas, personalizadas y souvenirs.', 'flame', 10,
   'Velas artesanales de soja', 'Velas artesanales de cera de soja hechas a mano: velas aromáticas, decorativas, personalizadas y souvenirs.'),
  ('Artesanías de yeso', 'artesanias-de-yeso', 'Figuras, macetas, bandejas y portavelas de yeso hechos a mano.', 'shapes', 20,
   'Artesanías de yeso hechas a mano', 'Artesanías de yeso hechas a mano: figuras, macetas, bandejas, portavelas y objetos de decoración artesanal.'),
  ('Kits y regalos', 'kits-y-regalos', 'Combinaciones listas para regalar.', 'gift', 30,
   'Kits y regalos artesanales', 'Kits de velas y artesanías listos para regalar: cumpleaños, aniversarios y fechas especiales.'),
  ('Temporada', 'temporada', 'Ediciones limitadas para cada fecha del año.', 'calendar', 40,
   'Velas y decoración de temporada', 'Ediciones limitadas de velas y decoración artesanal para cada temporada.')
on conflict (slug) do nothing;

insert into public.categorias (padre_id, nombre, slug, descripcion, orden, seo_titulo, seo_descripcion)
select p.id, v.nombre, v.slug, v.descripcion, v.orden, v.seo_titulo, v.seo_descripcion
from (values
  ('velas', 'Aromáticas', 'velas-aromaticas', 'Velas aromáticas de soja con fragancias suaves y duraderas.', 10,
   'Velas aromáticas de soja', 'Velas aromáticas de cera de soja hechas a mano, con fragancias suaves para cada ambiente.'),
  ('velas', 'Decorativas', 'velas-decorativas', 'Velas escultura y velas decorativas para ambientar.', 20,
   'Velas decorativas artesanales', 'Velas decorativas y velas escultura artesanales para decorar tu casa o regalar.'),
  ('velas', 'Personalizadas', 'velas-personalizadas', 'Velas con tu nombre, frase, color o aroma.', 30,
   'Velas personalizadas', 'Velas personalizadas con nombres, frases y colores: ideales para regalos y eventos.'),
  ('velas', 'Souvenirs', 'velas-souvenirs', 'Souvenirs de velas para casamientos, bautismos y cumpleaños.', 40,
   'Souvenirs de velas', 'Souvenirs de velas artesanales para casamientos, bautismos, comuniones y cumpleaños.'),
  ('artesanias-de-yeso', 'Figuras', 'figuras-de-yeso', 'Figuras decorativas de yeso.', 10,
   'Figuras de yeso artesanales', 'Figuras decorativas de yeso hechas a mano, naturales o pintadas.'),
  ('artesanias-de-yeso', 'Macetas', 'macetas-de-yeso', 'Macetas de yeso para suculentas y plantas pequeñas.', 20,
   'Macetas de yeso', 'Macetas de yeso artesanales para suculentas, cactus y plantas pequeñas.'),
  ('artesanias-de-yeso', 'Bandejas', 'bandejas-de-yeso', 'Bandejas y posavelas de yeso.', 30,
   'Bandejas de yeso', 'Bandejas de yeso decorativas para velas, perfumes, anillos y accesorios.'),
  ('artesanias-de-yeso', 'Portavelas', 'portavelas-de-yeso', 'Portavelas de yeso para velas de té y velas cónicas.', 40,
   'Portavelas de yeso', 'Portavelas de yeso artesanales para velas de té y velas cónicas.'),
  ('artesanias-de-yeso', 'Objetos decorativos', 'objetos-decorativos-de-yeso', 'Objetos de decoración artesanal en yeso.', 50,
   'Objetos decorativos de yeso', 'Objetos de decoración artesanal en yeso: jarrones, inciensarios, sujetalibros y más.')
) as v(padre, nombre, slug, descripcion, orden, seo_titulo, seo_descripcion)
join public.categorias p on p.slug = v.padre
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------
-- Bloques de contenido de la portada (textos de partida, editables)
-- ---------------------------------------------------------------------
insert into public.bloques_contenido (clave, titulo, subtitulo, cuerpo, imagen_url, enlace_texto, enlace_url, datos) values
  ('aviso_superior', 'Hecho a mano en pequeñas tandas · Retiro y envíos', null, null, null, null, null, '{}'),
  ('portada', 'Velas de soja y piezas de yeso, hechas a mano',
   'Aromas suaves, formas que decoran y regalos con intención. Cada pieza se vierte, se moldea y se termina a mano.',
   null, '/img/productos/flores-blancas.webp', 'Ver la tienda', '/productos',
   '{"etiqueta": "Taller artesanal", "enlace_secundario_texto": "Hacé tu pedido personalizado", "enlace_secundario_url": "/#personalizados"}'),
  ('beneficios', 'Por qué elegirnos', null, null, null, null, null,
   '{"items": [
      {"icono": "hand", "titulo": "Hecho a mano", "texto": "Cada pieza se vierte y se termina a mano, en tandas chicas."},
      {"icono": "leaf", "titulo": "Cera de soja", "texto": "Combustión limpia y aromas que se sienten sin invadir."},
      {"icono": "truck", "titulo": "Retiro o envío", "texto": "Elegí cómo recibirlo al finalizar tu compra."},
      {"icono": "lock", "titulo": "Compra segura", "texto": "Tu pedido queda registrado y lo seguís desde tu cuenta."}
   ]}'),
  ('personalizados', 'Tu idea, hecha vela',
   'Nombres, frases, colores y aromas para regalos, eventos y souvenirs.',
   'Contanos qué tenés en mente: un nombre grabado, la paleta de tu evento o un aroma especial. Te asesoramos y te pasamos un presupuesto sin compromiso.',
   '/img/productos/conejos-de-soja.webp', 'Ver personalizables', '/productos?personalizable=1',
   '{"pasos": ["Elegís el modelo o nos contás tu idea", "Definimos colores, aroma y detalles", "Lo hacemos a mano y te avisamos cuando está listo"]}'),
  ('nosotros_resumen', 'Un taller chico, con tiempo para cada pieza',
   null,
   'Vemaro nació del gusto por las cosas hechas con calma. Trabajamos con cera de soja y yeso, en tandas pequeñas, cuidando cada terminación.',
   '/img/productos/flor-margarita.webp', 'Conocé nuestra historia', '/nosotros', '{}'),
  ('galeria', 'Trabajos realizados', 'Piezas que hicimos para regalos, eventos y casas.', null, null, null, null, '{}'),
  ('testimonios', 'Lo que dicen quienes nos eligieron', null, null, null, null, null, '{}'),
  ('newsletter', 'Novedades del taller',
   'Nuevos aromas, ediciones de temporada y promociones, una o dos veces por mes. Sin spam.', null, null, null, null, '{}')
on conflict (clave) do nothing;

-- ---------------------------------------------------------------------
-- Páginas y políticas (borradores razonables; revisarlas antes de publicar la tienda)
-- ---------------------------------------------------------------------
insert into public.paginas (slug, titulo, resumen, cuerpo, en_pie, orden, seo_titulo, seo_descripcion) values
  ('nosotros', 'Nosotros', 'Un taller artesanal de velas de soja y piezas de yeso.',
   E'## Hecho a mano, con tiempo\n\nEn Vemaro hacemos velas de cera de soja y piezas de yeso en tandas pequeñas. Cada vela se vierte a mano, se deja curar el tiempo necesario y se etiqueta una por una.\n\n## Cómo trabajamos\n\n- Usamos **cera de soja**, de combustión limpia.\n- Elegimos fragancias suaves, pensadas para ambientes cerrados.\n- Las piezas de yeso se moldean, se lijan y se terminan a mano: por eso ninguna es exactamente igual a otra.\n\n## Personalizados\n\nHacemos piezas a medida para regalos, eventos y souvenirs. Escribinos y lo pensamos juntos.',
   true, 10, 'Nosotros', 'Conocé el taller de Vemaro: velas de soja y artesanías de yeso hechas a mano en tandas pequeñas.'),
  ('envios', 'Envíos y retiros', 'Cómo recibir tu pedido.',
   E'## Retiro\n\nCuando tu pedido está listo te avisamos para coordinar día y horario de retiro.\n\n## Envíos\n\nEl costo y el tiempo de envío se muestran al finalizar la compra según la modalidad elegida. Te enviamos el código de seguimiento cuando despachamos.\n\n## Productos por encargo\n\nLos productos que se fabrican bajo pedido indican el tiempo de elaboración en su ficha. Ese plazo se suma al de envío.\n\n## Embalaje\n\nEmbalamos cada pieza con protección para que llegue en perfecto estado. Si algo llega dañado, escribinos dentro de las 48 horas con una foto.',
   true, 20, 'Envíos y retiros', 'Información sobre retiros, envíos, plazos de elaboración y embalaje de los productos de Vemaro.'),
  ('cambios-y-devoluciones', 'Cambios y devoluciones', 'Qué hacer si necesitás cambiar un producto.',
   E'## Cambios\n\nPodés solicitar un cambio dentro de los 10 días de recibido el producto, siempre que esté sin uso y en su embalaje original. Escribinos con tu número de pedido.\n\n## Productos personalizados\n\nLos productos personalizados o hechos a pedido no tienen cambio, salvo falla de fabricación.\n\n## Arrepentimiento\n\nPodés revocar la compra dentro de los 10 días corridos desde que recibiste el producto, según la Ley 24.240 de Defensa del Consumidor. Usá el botón de arrepentimiento o escribinos.\n\n## Productos dañados\n\nSi un producto llega dañado, envianos una foto dentro de las 48 horas y lo reponemos.',
   true, 30, 'Cambios y devoluciones', 'Política de cambios, devoluciones y arrepentimiento de compra de Vemaro.'),
  ('privacidad', 'Política de privacidad', 'Cómo usamos tus datos.',
   E'## Qué datos guardamos\n\nNombre, email, teléfono y dirección de entrega, para preparar y enviar tus pedidos y responder tus consultas.\n\n## Para qué los usamos\n\nSolo para gestionar tus compras. Si te suscribís a las novedades, para enviarte información del taller; podés darte de baja cuando quieras.\n\n## Con quién los compartimos\n\nCon el servicio de envío que elijas, únicamente lo necesario para la entrega. No vendemos ni cedemos tus datos.\n\n## Tus derechos\n\nPodés pedir el acceso, la corrección o la eliminación de tus datos escribiéndonos (Ley 25.326 de Protección de Datos Personales).',
   true, 40, 'Política de privacidad', 'Política de privacidad y tratamiento de datos personales de la tienda Vemaro.'),
  ('terminos', 'Términos y condiciones', 'Condiciones de uso y de compra.',
   E'## Precios\n\nLos precios están expresados en pesos argentinos e incluyen impuestos. Pueden cambiar sin previo aviso; vale el precio vigente al momento de confirmar el pedido.\n\n## Stock\n\nLos productos con stock inmediato se reservan al confirmar el pedido. Los productos por encargo se fabrican después de la confirmación.\n\n## Pagos\n\nLos pedidos con pago por transferencia se preparan cuando se acredita el pago. Si el pago no se acredita en 72 horas, el pedido puede cancelarse.\n\n## Piezas artesanales\n\nAl ser productos hechos a mano, pueden presentar pequeñas variaciones de color, textura o forma respecto de las fotos. No son defectos: son parte de su carácter.',
   true, 50, 'Términos y condiciones', 'Términos y condiciones de compra de la tienda Vemaro.')
on conflict (slug) do nothing;

insert into public.preguntas_frecuentes (pregunta, respuesta, grupo, orden)
select v.pregunta, v.respuesta, v.grupo, v.orden
from (values
  ('¿De qué están hechas las velas?', 'De cera de soja, una cera vegetal de combustión limpia. Las fragancias son aptas para velas y se dosifican para que el aroma se sienta sin invadir.', 'Productos', 10),
  ('¿Cómo hago que mi vela dure más?', 'En el primer encendido dejala prendida hasta que toda la superficie se derrita (1 a 2 horas): así no hace "túnel". Cortá la mecha a 5 mm antes de cada uso y no la dejes encendida más de 3 horas seguidas.', 'Productos', 20),
  ('¿Las piezas de yeso se pueden mojar?', 'El yeso es poroso: evitá el agua directa. Para limpiarlas usá un paño seco o apenas húmedo. Las macetas llevan sellador, pero conviene usar una maceta interna.', 'Productos', 30),
  ('¿Hacen productos personalizados?', 'Sí. Podés personalizar los productos marcados como personalizables desde su ficha, o escribirnos por WhatsApp para un pedido especial o de souvenirs.', 'Pedidos', 40),
  ('¿Cuánto tarda un pedido por encargo?', 'Cada producto por encargo indica en su ficha el tiempo estimado de elaboración. Te avisamos cuando está listo.', 'Pedidos', 50),
  ('¿Cómo puedo pagar?', 'Los medios de pago disponibles se muestran al finalizar la compra. Con transferencia, preparamos el pedido cuando se acredita el pago.', 'Pagos y envíos', 60),
  ('¿Cómo sigo mi pedido?', 'Al confirmar la compra te mostramos un enlace de seguimiento. Si tenés cuenta, también lo ves en "Mis pedidos".', 'Pagos y envíos', 70)
) as v(pregunta, respuesta, grupo, orden)
where not exists (select 1 from public.preguntas_frecuentes);
