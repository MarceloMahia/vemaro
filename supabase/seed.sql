-- =====================================================================
-- Datos de DEMOSTRACIÓN — solo para desarrollo local (supabase db reset).
-- No se aplican en producción. Cuentas de prueba (contraseña: Vemaro2026!):
--   admin@vemaro.test   → Administrador
--   gestor@vemaro.test  → Gestor de tienda
--   cliente@vemaro.test → Cliente
-- Las fotos de los primeros tres productos son de productos reales de Vemaro;
-- precios, stock, testimonios y pedidos son de ejemplo.
-- =====================================================================

-- Cuentas
do $$
declare
  u record;
begin
  for u in select * from (values
    ('00000000-0000-4000-a000-000000000001'::uuid, 'admin@vemaro.test', 'Ana', 'Ríos', 'admin'),
    ('00000000-0000-4000-a000-000000000002'::uuid, 'gestor@vemaro.test', 'Gonzalo', 'Paz', 'gestor'),
    ('00000000-0000-4000-a000-000000000003'::uuid, 'cliente@vemaro.test', 'Carla', 'Méndez', 'cliente')
  ) as t(id, email, nombre, apellido, rol)
  loop
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change, email_change_token_current,
      phone_change, phone_change_token, reauthentication_token)
    values ('00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email,
      extensions.crypt('Vemaro2026!', extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', jsonb_build_object('nombre', u.nombre, 'apellido', u.apellido),
      now(), now(), '', '', '', '', '', '', '', '')
    on conflict (id) do nothing;
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), u.id, u.id::text,
      jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true), 'email', now(), now(), now())
    on conflict do nothing;
    update public.perfiles set rol = u.rol where id = u.id;
  end loop;
end $$;

-- Configuración de demo
update public.configuracion set
  email = 'hola@vemaro.test', whatsapp = '5491100000000', telefono = '+54 9 11 0000-0000',
  ciudad = 'Buenos Aires', provincia = 'Buenos Aires', horarios = 'Lunes a viernes de 10 a 18 h · Sábados de 10 a 13 h',
  pedido_minimo = 0
where id = 1;
update public.metodos_entrega set activo = true, costo = 4500, gratis_desde = 60000 where codigo = 'envio_domicilio';
update public.metodos_entrega set direccion_retiro = 'Taller Vemaro (te pasamos la dirección exacta por WhatsApp)' where codigo = 'retiro';
update public.metodos_pago set instrucciones = 'Alias: VEMARO.TALLER (demo) · Enviá el comprobante por WhatsApp con tu número de pedido.'
where codigo = 'transferencia';

-- Productos: se cargan con guardar_producto() como lo haría el panel (sesión de la administradora)
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-a000-000000000001","role":"authenticated"}', true);

do $$
declare
  c jsonb := (select jsonb_object_agg(slug, id) from public.categorias);
  a jsonb := (select jsonb_object_agg(slug, id) from public.atributos);
  v jsonb := (select jsonb_object_agg(at.slug || ':' || av.slug, av.id)
              from public.atributo_valores av join public.atributos at on at.id = av.atributo_id);
begin
  -- 1 · Vela Flores Blancas (foto real)
  perform public.guardar_producto(jsonb_build_object(
    'nombre', 'Vela de soja Flores Blancas', 'estado', 'publicado', 'destacado', true,
    'descripcion_corta', 'Vela aromática de soja en frasco de vidrio, con cinta de raso y etiqueta artesanal.',
    'descripcion', E'Nuestra vela más pedida. Cera de soja vertida a mano en frasco de vidrio reutilizable, con mecha de algodón y un aroma floral suave que perfuma sin invadir.\n\n## Detalles\n\n- Cera de soja natural.\n- Frasco de vidrio reutilizable.\n- Mecha de algodón sin plomo.\n\n## Cuidados\n\nEn el primer encendido dejala prendida hasta que se derrita toda la superficie. Cortá la mecha a 5 mm antes de cada uso.',
    'precio', 12500, 'modo_stock', 'inmediato', 'etiquetas', jsonb_build_array('regalo', 'aromática', 'soja'),
    'categorias', jsonb_build_array(c->>'velas-aromaticas'), 'categoria_principal', c->>'velas-aromaticas',
    'atributos', jsonb_build_array(
      jsonb_build_object('atributo_id', a->>'tipo', 'valor_ids', jsonb_build_array(v->>'tipo:vela-en-frasco')),
      jsonb_build_object('atributo_id', a->>'material', 'valor_ids', jsonb_build_array(v->>'material:cera-de-soja', v->>'material:vidrio')),
      jsonb_build_object('atributo_id', a->>'cera', 'valor_ids', jsonb_build_array(v->>'cera:soja')),
      jsonb_build_object('atributo_id', a->>'peso', 'valor_texto', '250'),
      jsonb_build_object('atributo_id', a->>'duracion', 'valor_texto', '40')),
    'imagenes', jsonb_build_array(jsonb_build_object('url', '/img/productos/flores-blancas.webp', 'alt', 'Vela de soja Flores Blancas en frasco de vidrio con cinta verde', 'ancho', 420, 'alto', 577)),
    'variantes', jsonb_build_array(
      jsonb_build_object('sku', 'VFB-FLORES', 'stock', 8, 'stock_minimo', 3, 'valores', jsonb_build_array(jsonb_build_object('atributo_id', a->>'aroma', 'valor_id', v->>'aroma:flores-blancas'))),
      jsonb_build_object('sku', 'VFB-LAVANDA', 'stock', 5, 'stock_minimo', 3, 'valores', jsonb_build_array(jsonb_build_object('atributo_id', a->>'aroma', 'valor_id', v->>'aroma:lavanda'))),
      jsonb_build_object('sku', 'VFB-VAINILLA', 'stock', 2, 'stock_minimo', 3, 'valores', jsonb_build_array(jsonb_build_object('atributo_id', a->>'aroma', 'valor_id', v->>'aroma:vainilla'))))
  ));

  -- 2 · Conejitos de soja (foto real)
  perform public.guardar_producto(jsonb_build_object(
    'nombre', 'Vela escultura Conejito', 'estado', 'publicado', 'destacado', true,
    'descripcion_corta', 'Vela escultura de soja con forma de conejo, ideal para decorar o regalar.',
    'descripcion', E'Vela decorativa de cera de soja con forma de conejito y detalle de espigas en relieve. Se puede encender, pero muchas personas la eligen para decorar.\n\nSi no hay stock del color elegido, la hacemos por encargo.',
    'precio', 6800, 'precio_promocional', 5900, 'modo_stock', 'mixto', 'dias_elaboracion', 5,
    'etiquetas', jsonb_build_array('pascuas', 'regalo', 'souvenir'),
    'categorias', jsonb_build_array(c->>'velas-decorativas', c->>'velas-souvenirs'), 'categoria_principal', c->>'velas-decorativas',
    'atributos', jsonb_build_array(
      jsonb_build_object('atributo_id', a->>'tipo', 'valor_ids', jsonb_build_array(v->>'tipo:vela-escultura')),
      jsonb_build_object('atributo_id', a->>'material', 'valor_ids', jsonb_build_array(v->>'material:cera-de-soja')),
      jsonb_build_object('atributo_id', a->>'aroma', 'valor_ids', jsonb_build_array(v->>'aroma:sin-aroma')),
      jsonb_build_object('atributo_id', a->>'dimensiones', 'valor_texto', '7 × 4 × 11')),
    'imagenes', jsonb_build_array(jsonb_build_object('url', '/img/productos/conejos-de-soja.webp', 'alt', 'Dos velas escultura con forma de conejo color rosa sobre el pasto', 'ancho', 281, 'alto', 189)),
    'variantes', jsonb_build_array(
      jsonb_build_object('sku', 'VEC-ROSA', 'stock', 6, 'stock_minimo', 2, 'valores', jsonb_build_array(jsonb_build_object('atributo_id', a->>'color', 'valor_id', v->>'color:rosa'))),
      jsonb_build_object('sku', 'VEC-BLANCO', 'stock', 0, 'stock_minimo', 2, 'valores', jsonb_build_array(jsonb_build_object('atributo_id', a->>'color', 'valor_id', v->>'color:blanco'))),
      jsonb_build_object('sku', 'VEC-SALVIA', 'stock', 3, 'stock_minimo', 2, 'valores', jsonb_build_array(jsonb_build_object('atributo_id', a->>'color', 'valor_id', v->>'color:verde-salvia'))))
  ));

  -- 3 · Kit flor + bandeja (foto real)
  perform public.guardar_producto(jsonb_build_object(
    'nombre', 'Kit Margarita: vela flor y bandeja de yeso', 'estado', 'publicado', 'destacado', true,
    'descripcion_corta', 'Vela de soja con forma de margarita sobre bandeja redonda de yeso. Listo para regalar.',
    'descripcion', E'Una vela de soja con forma de margarita apoyada en una bandeja de yeso hecha a mano. Se entrega en caja con moño y tarjeta.\n\nPodés pedir la tarjeta con un mensaje personalizado.',
    'precio', 15900, 'modo_stock', 'bajo_pedido', 'dias_elaboracion', 7,
    'personalizable', true, 'personalizacion_instrucciones', 'Escribí el mensaje para la tarjeta (máximo 120 caracteres).',
    'etiquetas', jsonb_build_array('regalo', 'kit', 'día de la madre'),
    'categorias', jsonb_build_array(c->>'kits-y-regalos', c->>'bandejas-de-yeso'), 'categoria_principal', c->>'kits-y-regalos',
    'atributos', jsonb_build_array(
      jsonb_build_object('atributo_id', a->>'tipo', 'valor_ids', jsonb_build_array(v->>'tipo:kit-de-regalo')),
      jsonb_build_object('atributo_id', a->>'material', 'valor_ids', jsonb_build_array(v->>'material:cera-de-soja', v->>'material:yeso')),
      jsonb_build_object('atributo_id', a->>'color', 'valor_ids', jsonb_build_array(v->>'color:rosa'))),
    -- Tres fotos: así la demo (y las pruebas) muestran el carrusel de la galería
    'imagenes', jsonb_build_array(
      jsonb_build_object('url', '/img/productos/flor-margarita.webp', 'alt', 'Vela rosa con forma de margarita sobre bandeja de yeso', 'ancho', 349, 'alto', 264),
      jsonb_build_object('url', '/img/productos/flores-blancas.webp', 'alt', 'Vela de soja en frasco que se puede sumar al kit', 'ancho', 420, 'alto', 577),
      jsonb_build_object('url', '/img/productos/conejos-de-soja.webp', 'alt', 'Velas escultura que se pueden sumar al kit', 'ancho', 281, 'alto', 189)),
    'variantes', jsonb_build_array(jsonb_build_object('sku', 'KIT-MARGARITA'))
  ));

  -- 4 · Bandeja de yeso (sin foto)
  perform public.guardar_producto(jsonb_build_object(
    'nombre', 'Bandeja de yeso redonda', 'estado', 'publicado',
    'descripcion_corta', 'Bandeja de yeso de 15 cm para velas, perfumes o accesorios.',
    'descripcion', 'Bandeja redonda de yeso cerámico con borde alto, sellada para proteger la superficie.',
    'precio', 7200, 'modo_stock', 'inmediato',
    'categorias', jsonb_build_array(c->>'bandejas-de-yeso'), 'categoria_principal', c->>'bandejas-de-yeso',
    'atributos', jsonb_build_array(
      jsonb_build_object('atributo_id', a->>'tipo', 'valor_ids', jsonb_build_array(v->>'tipo:bandeja')),
      jsonb_build_object('atributo_id', a->>'material', 'valor_ids', jsonb_build_array(v->>'material:yeso')),
      jsonb_build_object('atributo_id', a->>'terminacion', 'valor_ids', jsonb_build_array(v->>'terminacion:natural')),
      jsonb_build_object('atributo_id', a->>'dimensiones', 'valor_texto', '15 de diámetro')),
    'variantes', jsonb_build_array(
      jsonb_build_object('sku', 'BAN-BLANCO', 'stock', 10, 'stock_minimo', 3, 'valores', jsonb_build_array(jsonb_build_object('atributo_id', a->>'color', 'valor_id', v->>'color:blanco'))),
      jsonb_build_object('sku', 'BAN-TERRA', 'stock', 4, 'stock_minimo', 3, 'valores', jsonb_build_array(jsonb_build_object('atributo_id', a->>'color', 'valor_id', v->>'color:terracota'))),
      jsonb_build_object('sku', 'BAN-SALVIA', 'precio', 7800, 'stock', 3, 'stock_minimo', 2, 'valores', jsonb_build_array(jsonb_build_object('atributo_id', a->>'color', 'valor_id', v->>'color:verde-salvia'))))
  ));

  -- 5 · Maceta de yeso
  perform public.guardar_producto(jsonb_build_object(
    'nombre', 'Maceta facetada de yeso', 'estado', 'publicado',
    'descripcion_corta', 'Maceta geométrica para suculentas y cactus.',
    'descripcion', 'Maceta de yeso con caras facetadas y sellador interior. Ideal para suculentas.',
    'precio', 5600, 'modo_stock', 'inmediato',
    'categorias', jsonb_build_array(c->>'macetas-de-yeso'), 'categoria_principal', c->>'macetas-de-yeso',
    'atributos', jsonb_build_array(
      jsonb_build_object('atributo_id', a->>'tipo', 'valor_ids', jsonb_build_array(v->>'tipo:maceta')),
      jsonb_build_object('atributo_id', a->>'material', 'valor_ids', jsonb_build_array(v->>'material:yeso')),
      jsonb_build_object('atributo_id', a->>'color', 'valor_ids', jsonb_build_array(v->>'color:gris'))),
    'variantes', jsonb_build_array(
      jsonb_build_object('sku', 'MAC-CH', 'stock', 12, 'stock_minimo', 4, 'valores', jsonb_build_array(jsonb_build_object('atributo_id', a->>'tamano', 'valor_id', v->>'tamano:chico'))),
      jsonb_build_object('sku', 'MAC-MD', 'precio', 7900, 'stock', 6, 'stock_minimo', 3, 'valores', jsonb_build_array(jsonb_build_object('atributo_id', a->>'tamano', 'valor_id', v->>'tamano:mediano'))))
  ));

  -- 6 · Portavelas agotado
  perform public.guardar_producto(jsonb_build_object(
    'nombre', 'Portavelas arco de yeso', 'estado', 'publicado',
    'descripcion_corta', 'Portavelas en forma de arco para velas de té.',
    'precio', 4900, 'modo_stock', 'inmediato',
    'categorias', jsonb_build_array(c->>'portavelas-de-yeso'), 'categoria_principal', c->>'portavelas-de-yeso',
    'atributos', jsonb_build_array(
      jsonb_build_object('atributo_id', a->>'tipo', 'valor_ids', jsonb_build_array(v->>'tipo:portavelas')),
      jsonb_build_object('atributo_id', a->>'material', 'valor_ids', jsonb_build_array(v->>'material:yeso'))),
    'variantes', jsonb_build_array(jsonb_build_object('sku', 'PORT-ARCO', 'stock', 0, 'stock_minimo', 2))
  ));

  -- 7 · Vela personalizada
  perform public.guardar_producto(jsonb_build_object(
    'nombre', 'Vela personalizada con nombre', 'estado', 'publicado',
    'descripcion_corta', 'Vela de soja en frasco con el nombre o la frase que quieras.',
    'descripcion', 'Elegí el aroma y escribí el nombre o la frase para la etiqueta. Ideal para regalos y fechas especiales.',
    'precio', 13900, 'modo_stock', 'bajo_pedido', 'dias_elaboracion', 5,
    'personalizable', true, 'personalizacion_obligatoria', true,
    'personalizacion_instrucciones', 'Escribí el nombre o la frase para la etiqueta (máximo 40 caracteres).',
    'etiquetas', jsonb_build_array('personalizado', 'regalo'),
    'categorias', jsonb_build_array(c->>'velas-personalizadas'), 'categoria_principal', c->>'velas-personalizadas',
    'atributos', jsonb_build_array(
      jsonb_build_object('atributo_id', a->>'tipo', 'valor_ids', jsonb_build_array(v->>'tipo:vela-en-frasco')),
      jsonb_build_object('atributo_id', a->>'material', 'valor_ids', jsonb_build_array(v->>'material:cera-de-soja'))),
    'variantes', jsonb_build_array(
      jsonb_build_object('sku', 'VPN-FLORES', 'valores', jsonb_build_array(jsonb_build_object('atributo_id', a->>'aroma', 'valor_id', v->>'aroma:flores-blancas'))),
      jsonb_build_object('sku', 'VPN-COCO', 'valores', jsonb_build_array(jsonb_build_object('atributo_id', a->>'aroma', 'valor_id', v->>'aroma:coco'))))
  ));

  -- 8 · Souvenirs
  perform public.guardar_producto(jsonb_build_object(
    'nombre', 'Souvenir mini vela × 10', 'estado', 'publicado',
    'descripcion_corta', 'Diez mini velas de soja con etiqueta personalizada para tu evento.',
    'precio', 18500, 'modo_stock', 'bajo_pedido', 'dias_elaboracion', 10,
    'personalizable', true, 'personalizacion_instrucciones', 'Contanos el evento, los nombres y la fecha para la etiqueta.',
    'etiquetas', jsonb_build_array('souvenir', 'casamiento', 'bautismo'),
    'categorias', jsonb_build_array(c->>'velas-souvenirs'), 'categoria_principal', c->>'velas-souvenirs',
    'variantes', jsonb_build_array(jsonb_build_object('sku', 'SOUV-10'))
  ));

  -- 9 · Figura
  perform public.guardar_producto(jsonb_build_object(
    'nombre', 'Figura ángel de yeso', 'estado', 'publicado',
    'descripcion_corta', 'Figura decorativa de yeso, natural o pintada a mano.',
    'precio', 8400, 'modo_stock', 'mixto', 'dias_elaboracion', 4,
    'categorias', jsonb_build_array(c->>'figuras-de-yeso'), 'categoria_principal', c->>'figuras-de-yeso',
    'atributos', jsonb_build_array(
      jsonb_build_object('atributo_id', a->>'tipo', 'valor_ids', jsonb_build_array(v->>'tipo:figura')),
      jsonb_build_object('atributo_id', a->>'material', 'valor_ids', jsonb_build_array(v->>'material:yeso'))),
    'variantes', jsonb_build_array(
      jsonb_build_object('sku', 'FIG-ANGEL-NAT', 'nombre', 'Natural', 'stock', 2, 'valores', jsonb_build_array(jsonb_build_object('atributo_id', a->>'terminacion', 'valor_id', v->>'terminacion:natural'))),
      jsonb_build_object('sku', 'FIG-ANGEL-PIN', 'nombre', 'Pintado a mano', 'precio', 10900, 'stock', 0, 'valores', jsonb_build_array(jsonb_build_object('atributo_id', a->>'terminacion', 'valor_id', v->>'terminacion:pintado-a-mano'))))
  ));

  -- 10 · Temporada
  perform public.guardar_producto(jsonb_build_object(
    'nombre', 'Vela Navidad canela y naranja', 'estado', 'publicado',
    'descripcion_corta', 'Edición limitada de temporada en frasco ámbar.',
    'precio', 13500, 'modo_stock', 'inmediato',
    'etiquetas', jsonb_build_array('navidad', 'temporada'),
    'categorias', jsonb_build_array(c->>'temporada', c->>'velas-aromaticas'), 'categoria_principal', c->>'temporada',
    'atributos', jsonb_build_array(
      jsonb_build_object('atributo_id', a->>'tipo', 'valor_ids', jsonb_build_array(v->>'tipo:vela-en-frasco')),
      jsonb_build_object('atributo_id', a->>'aroma', 'valor_ids', jsonb_build_array(v->>'aroma:canela'))),
    'variantes', jsonb_build_array(jsonb_build_object('sku', 'NAV-CANELA', 'stock', 15, 'stock_minimo', 5))
  ));

  -- 11 · Borrador (no se ve en la tienda)
  perform public.guardar_producto(jsonb_build_object(
    'nombre', 'Difusor de varillas (en desarrollo)', 'estado', 'borrador',
    'precio', 9900, 'modo_stock', 'inmediato',
    'categorias', jsonb_build_array(c->>'velas-aromaticas'),
    'variantes', jsonb_build_array(jsonb_build_object('stock', 0))
  ));
end $$;

-- Promoción y cupón de ejemplo
insert into public.promociones (nombre, descripcion, tipo, valor, alcance, desde, hasta, activa)
values ('Semana del yeso', '10 % en artesanías de yeso', 'porcentaje', 10, 'categorias', now() - interval '1 day', now() + interval '20 days', true);
insert into public.promocion_categorias (promocion_id, categoria_id)
select p.id, c.id from public.promociones p, public.categorias c where p.nombre = 'Semana del yeso' and c.slug = 'artesanias-de-yeso';
insert into public.cupones (codigo, descripcion, tipo, valor, minimo_compra, usos_por_cliente)
values ('BIENVENIDA10', '10 % en tu primera compra', 'porcentaje', 10, 10000, 1);

-- Contenido de demo
insert into public.testimonios (nombre, ubicacion, texto, calificacion, orden) values
  ('Lucía', 'Palermo', 'Regalé la vela de flores blancas y fue un éxito. El aroma es suave y dura muchísimo.', 5, 10),
  ('Martín', 'La Plata', 'Pedí souvenirs para el bautismo de mi hija: llegaron impecables y con las etiquetas perfectas.', 5, 20),
  ('Sofía', 'Rosario', 'Las bandejas de yeso son hermosas, se nota el trabajo a mano en cada detalle.', 5, 30);
insert into public.galeria (imagen_url, titulo, descripcion, orden) values
  ('/img/productos/flores-blancas.webp', 'Velas en frasco', 'Etiquetas con el nombre del aroma', 10),
  ('/img/productos/conejos-de-soja.webp', 'Conejitos de soja', 'Souvenirs de Pascuas', 20),
  ('/img/productos/flor-margarita.webp', 'Margarita sobre yeso', 'Kit para el Día de la Madre', 30);

-- Pedidos de ejemplo (como invitados) para ver el panel con datos
do $$
declare
  i int;
  tok uuid;
  r jsonb;
  var uuid;
  nombres text[] := array['Valentina', 'Julián', 'Camila', 'Tomás', 'Florencia', 'Mateo', 'Agustina', 'Nicolás', 'Paula', 'Lucas', 'Rocío', 'Bruno'];
  estados text[];
begin
  perform set_config('request.jwt.claims', '', true);
  for i in 1..12 loop
    tok := gen_random_uuid();
    select v.id into var from public.variantes v join public.productos p on p.id = v.producto_id
    where p.estado = 'publicado' and v.activa and not p.personalizacion_obligatoria and (p.modo_stock <> 'inmediato' or v.stock > 2)
    order by md5(i::text || v.id::text) limit 1;
    perform public.carrito_agregar(tok, var, 1 + (i % 2), '');
    r := public.crear_pedido(tok, jsonb_build_object(
      'nombre', nombres[i], 'apellido', 'Demo', 'email', lower(nombres[i]) || '@ejemplo.test', 'telefono', '11 5555-' || lpad(i::text, 4, '0'),
      'metodo_entrega', case when i % 3 = 0 then 'retiro' else 'envio_domicilio' end,
      'metodo_pago', case when i % 3 = 0 then 'efectivo' else 'transferencia' end,
      'direccion', jsonb_build_object('calle', 'Av. Siempre Viva', 'numero', (100 + i)::text, 'ciudad', 'CABA',
                                      'provincia', 'Buenos Aires', 'codigo_postal', '1414')));
    update public.pedidos set creado = now() - ((30 - i * 2) || ' days')::interval - (i || ' hours')::interval
    where id = (r ->> 'id')::uuid;
    update public.pedido_historial set creado = (select creado from public.pedidos where id = (r ->> 'id')::uuid)
    where pedido_id = (r ->> 'id')::uuid;
  end loop;

  -- La administradora avanza algunos pedidos
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-a000-000000000001","role":"authenticated"}', true);
  for r in select jsonb_build_object('id', id, 'tipo', tipo_entrega, 'estado', estado, 'numero', numero)
           from public.pedidos order by numero loop
    if (r ->> 'numero')::int % 6 = 1 then
      perform public.cambiar_estado_pedido((r ->> 'id')::uuid, 'cancelado', 'El cliente no confirmó el pago');
    elsif (r ->> 'numero')::int <= 1009 then
      if r ->> 'estado' = 'esperando_pago' then
        perform public.cambiar_estado_pedido((r ->> 'id')::uuid, 'pago_confirmado', 'Transferencia acreditada');
      else
        perform public.cambiar_estado_pedido((r ->> 'id')::uuid, 'en_preparacion', null);
      end if;
      if (r ->> 'numero')::int <= 1006 then
        if r ->> 'tipo' = 'envio' then
          perform public.cambiar_estado_pedido((r ->> 'id')::uuid, 'enviado', null);
        else
          perform public.cambiar_estado_pedido((r ->> 'id')::uuid, 'listo_para_retirar', null);
        end if;
        perform public.cambiar_estado_pedido((r ->> 'id')::uuid, 'entregado', null);
      end if;
    end if;
  end loop;
  perform set_config('request.jwt.claims', '', true);
end $$;
