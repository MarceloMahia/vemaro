-- =====================================================================
-- 02 · Catálogo: categorías, atributos, productos, variantes, imágenes,
--      promociones, precio único (D-09) e inventario con kardex (D-08)
-- =====================================================================

-- ---------------------------------------------------------------------
-- Slugs únicos
-- ---------------------------------------------------------------------
create or replace function public._slug_unico(p_tabla text, p_base text, p_excluir uuid default null)
returns text language plpgsql volatile
set search_path = ''
as $$
declare
  v_base text := coalesce(nullif(public.slugificar(p_base), ''), 'item');
  v_slug text := v_base;
  v_n    int := 1;
  v_existe boolean;
begin
  loop
    execute format('select exists (select 1 from public.%I where slug = $1 and ($2::uuid is null or id <> $2))', p_tabla)
      into v_existe using v_slug, p_excluir;
    exit when not v_existe;
    v_n := v_n + 1;
    v_slug := left(v_base, 74) || '-' || v_n;
  end loop;
  return v_slug;
end $$;

-- ---------------------------------------------------------------------
-- Categorías (jerárquicas)
-- ---------------------------------------------------------------------
create table if not exists public.categorias (
  id              uuid primary key default gen_random_uuid(),
  padre_id        uuid references public.categorias(id) on delete restrict,
  nombre          text not null check (length(trim(nombre)) between 1 and 80),
  slug            text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  descripcion     text check (length(descripcion) <= 2000),
  imagen_url      text check (length(imagen_url) <= 1000),
  icono           text check (length(icono) <= 40),
  orden           int not null default 0,
  activa          boolean not null default true,
  seo_titulo      text check (length(seo_titulo) <= 70),
  seo_descripcion text check (length(seo_descripcion) <= 170),
  creado          timestamptz not null default now(),
  actualizado     timestamptz not null default now()
);
create index if not exists categorias_padre_idx on public.categorias (padre_id, orden);

create or replace function public.tg_categoria_antes()
returns trigger language plpgsql
set search_path = ''
as $$
begin
  if new.slug is null or new.slug = '' or (tg_op = 'UPDATE' and new.slug is distinct from old.slug) then
    new.slug := public._slug_unico('categorias', coalesce(nullif(new.slug, ''), new.nombre), new.id);
  end if;
  if new.padre_id is not null then
    if new.padre_id = new.id then
      raise exception 'Una categoría no puede estar dentro de sí misma' using errcode = '23514';
    end if;
    if exists (
      with recursive d as (
        select c.id from public.categorias c where c.padre_id = new.id
        union
        select c.id from public.categorias c join d on c.padre_id = d.id
      ) select 1 from d where d.id = new.padre_id
    ) then
      raise exception 'No se puede mover una categoría dentro de una de sus subcategorías' using errcode = '23514';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists categorias_antes on public.categorias;
create trigger categorias_antes before insert or update on public.categorias
  for each row execute function public.tg_categoria_antes();
drop trigger if exists categorias_actualizado on public.categorias;
create trigger categorias_actualizado before update on public.categorias
  for each row execute function public.tg_actualizado();

-- La categoría y todas sus subcategorías activas
create or replace function public.categoria_descendientes(p_categoria uuid)
returns setof uuid language sql stable
set search_path = ''
as $$
  with recursive t as (
    select c.id from public.categorias c where c.id = p_categoria
    union
    select c.id from public.categorias c join t on c.padre_id = t.id where c.activa
  ) select id from t
$$;

-- Camino desde la raíz hasta la categoría (para migas de pan)
create or replace function public.categoria_ruta(p_categoria uuid)
returns jsonb language sql stable
set search_path = ''
as $$
  with recursive t as (
    select c.id, c.padre_id, c.nombre, c.slug, 0 as nivel from public.categorias c where c.id = p_categoria
    union all
    select c.id, c.padre_id, c.nombre, c.slug, t.nivel + 1 from public.categorias c join t on c.id = t.padre_id
    where t.nivel < 10
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'nombre', nombre, 'slug', slug) order by nivel desc), '[]')
  from t
$$;

-- ---------------------------------------------------------------------
-- Atributos configurables (D-06)
-- ---------------------------------------------------------------------
create table if not exists public.atributos (
  id          uuid primary key default gen_random_uuid(),
  nombre      text not null unique check (length(trim(nombre)) between 1 and 40),
  slug        text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  tipo        text not null default 'seleccion' check (tipo in ('seleccion', 'color', 'texto')),
  unidad      text check (length(unidad) <= 10),
  filtrable   boolean not null default false,
  orden       int not null default 0,
  creado      timestamptz not null default now()
);

create table if not exists public.atributo_valores (
  id           uuid primary key default gen_random_uuid(),
  atributo_id  uuid not null references public.atributos(id) on delete cascade,
  valor        text not null check (length(trim(valor)) between 1 and 60),
  slug         text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  color_hex    text check (color_hex ~ '^#[0-9a-fA-F]{6}$'),
  orden        int not null default 0,
  unique (atributo_id, slug),
  unique (id, atributo_id)
);

create or replace function public.tg_slug_desde_nombre()
returns trigger language plpgsql
set search_path = ''
as $$
begin
  if tg_table_name = 'atributo_valores' then
    if new.slug is null or new.slug = '' then new.slug := public.slugificar(new.valor); end if;
  else
    if new.slug is null or new.slug = '' then new.slug := public.slugificar(new.nombre); end if;
  end if;
  return new;
end $$;

drop trigger if exists atributos_slug on public.atributos;
create trigger atributos_slug before insert or update on public.atributos
  for each row execute function public.tg_slug_desde_nombre();
drop trigger if exists atributo_valores_slug on public.atributo_valores;
create trigger atributo_valores_slug before insert or update on public.atributo_valores
  for each row execute function public.tg_slug_desde_nombre();

-- ---------------------------------------------------------------------
-- Productos
-- ---------------------------------------------------------------------
create table if not exists public.productos (
  id                            uuid primary key default gen_random_uuid(),
  nombre                        text not null check (length(trim(nombre)) between 2 and 120),
  slug                          text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  descripcion_corta             text check (length(descripcion_corta) <= 300),
  descripcion                   text check (length(descripcion) <= 10000),
  precio                        numeric(12,2) not null check (precio >= 0),
  precio_promocional            numeric(12,2) check (precio_promocional >= 0),
  estado                        text not null default 'borrador' check (estado in ('borrador', 'publicado', 'archivado')),
  destacado                     boolean not null default false,
  modo_stock                    text not null default 'inmediato' check (modo_stock in ('inmediato', 'bajo_pedido', 'mixto')),
  dias_elaboracion              int check (dias_elaboracion between 0 and 365),
  personalizable                boolean not null default false,
  personalizacion_instrucciones text check (length(personalizacion_instrucciones) <= 500),
  personalizacion_obligatoria   boolean not null default false,
  etiquetas                     text[] not null default '{}' check (cardinality(etiquetas) <= 20),
  seo_titulo                    text check (length(seo_titulo) <= 70),
  seo_descripcion               text check (length(seo_descripcion) <= 170),
  ventas                        int not null default 0,
  publicado_en                  timestamptz,
  busqueda                      text not null default '',
  creado                        timestamptz not null default now(),
  actualizado                   timestamptz not null default now(),
  check (precio_promocional is null or precio_promocional < precio)
);
create index if not exists productos_estado_idx on public.productos (estado, publicado_en desc);
create index if not exists productos_busqueda_idx on public.productos using gin (busqueda extensions.gin_trgm_ops);

create or replace function public.tg_producto_antes()
returns trigger language plpgsql
set search_path = ''
as $$
begin
  if new.slug is null or new.slug = '' or (tg_op = 'UPDATE' and new.slug is distinct from old.slug) then
    new.slug := public._slug_unico('productos', coalesce(nullif(new.slug, ''), new.nombre), new.id);
  end if;
  if new.estado = 'publicado' and new.publicado_en is null then
    new.publicado_en := now();
  end if;
  new.etiquetas := coalesce((select array_agg(distinct lower(trim(e))) from unnest(new.etiquetas) e where trim(e) <> ''), '{}');
  new.busqueda := public.normalizar_busqueda(
    new.nombre || ' ' || coalesce(new.descripcion_corta, '') || ' ' || array_to_string(new.etiquetas, ' '));
  return new;
end $$;

drop trigger if exists productos_antes on public.productos;
create trigger productos_antes before insert or update on public.productos
  for each row execute function public.tg_producto_antes();
drop trigger if exists productos_actualizado on public.productos;
create trigger productos_actualizado before update on public.productos
  for each row execute function public.tg_actualizado();

create table if not exists public.producto_categorias (
  producto_id   uuid not null references public.productos(id) on delete cascade,
  categoria_id  uuid not null references public.categorias(id) on delete cascade,
  principal     boolean not null default false,
  primary key (producto_id, categoria_id)
);
create unique index if not exists producto_categorias_principal_idx
  on public.producto_categorias (producto_id) where principal;
create index if not exists producto_categorias_cat_idx on public.producto_categorias (categoria_id);

-- Atributos descriptivos del producto (tipo de cera, dimensiones, terminación…)
create table if not exists public.producto_atributos (
  id           uuid primary key default gen_random_uuid(),
  producto_id  uuid not null references public.productos(id) on delete cascade,
  atributo_id  uuid not null references public.atributos(id) on delete cascade,
  valor_id     uuid,
  valor_texto  text check (length(valor_texto) <= 120),
  foreign key (valor_id, atributo_id) references public.atributo_valores(id, atributo_id) on delete cascade,
  check (valor_id is not null or nullif(trim(valor_texto), '') is not null)
);
create unique index if not exists producto_atributos_unico
  on public.producto_atributos (producto_id, atributo_id, coalesce(valor_id, '00000000-0000-0000-0000-000000000000'::uuid));
create index if not exists producto_atributos_valor_idx on public.producto_atributos (valor_id);

create table if not exists public.producto_imagenes (
  id           uuid primary key default gen_random_uuid(),
  producto_id  uuid not null references public.productos(id) on delete cascade,
  url          text not null check (length(url) <= 1000),
  ruta         text check (length(ruta) <= 500),
  alt          text check (length(alt) <= 200),
  ancho        int,
  alto         int,
  orden        int not null default 0,
  principal    boolean not null default false,
  creado       timestamptz not null default now()
);
create unique index if not exists producto_imagenes_principal_idx
  on public.producto_imagenes (producto_id) where principal;
create index if not exists producto_imagenes_producto_idx on public.producto_imagenes (producto_id, orden);

-- Variantes (D-05): todo producto tiene al menos una
create table if not exists public.variantes (
  id                  uuid primary key default gen_random_uuid(),
  producto_id         uuid not null references public.productos(id) on delete cascade,
  nombre              text not null default 'Única' check (length(trim(nombre)) between 1 and 120),
  sku                 text unique check (sku ~ '^[A-Za-z0-9._-]{1,40}$'),
  precio              numeric(12,2) check (precio >= 0),
  precio_promocional  numeric(12,2) check (precio_promocional >= 0),
  stock               int not null default 0 check (stock >= 0),
  stock_minimo        int not null default 0 check (stock_minimo >= 0),
  activa              boolean not null default true,
  predeterminada      boolean not null default false,
  orden               int not null default 0,
  imagen_id           uuid references public.producto_imagenes(id) on delete set null,
  creado              timestamptz not null default now(),
  actualizado         timestamptz not null default now(),
  check (precio is null or precio_promocional is null or precio_promocional < precio)
);
create index if not exists variantes_producto_idx on public.variantes (producto_id, orden);
create unique index if not exists variantes_predeterminada_idx on public.variantes (producto_id) where predeterminada;

drop trigger if exists variantes_actualizado on public.variantes;
create trigger variantes_actualizado before update on public.variantes
  for each row execute function public.tg_actualizado();

-- Combinación de valores que define cada variante (aroma = lavanda, tamaño = grande)
create table if not exists public.variante_valores (
  variante_id  uuid not null references public.variantes(id) on delete cascade,
  atributo_id  uuid not null references public.atributos(id) on delete restrict,
  valor_id     uuid not null,
  primary key (variante_id, atributo_id),
  foreign key (valor_id, atributo_id) references public.atributo_valores(id, atributo_id) on delete restrict
);
create index if not exists variante_valores_valor_idx on public.variante_valores (valor_id);

-- ---------------------------------------------------------------------
-- Inventario: kardex
-- ---------------------------------------------------------------------
create table if not exists public.movimientos_stock (
  id                bigint generated always as identity primary key,
  variante_id       uuid not null references public.variantes(id) on delete cascade,
  tipo              text not null check (tipo in ('ingreso', 'egreso', 'ajuste', 'venta', 'devolucion')),
  cantidad          int not null check (cantidad <> 0),
  stock_anterior    int not null,
  stock_resultante  int not null check (stock_resultante >= 0),
  motivo            text check (length(motivo) <= 300),
  pedido_id         uuid,
  usuario_id        uuid,
  creado            timestamptz not null default now()
);
create index if not exists movimientos_variante_idx on public.movimientos_stock (variante_id, creado desc);
create index if not exists movimientos_creado_idx on public.movimientos_stock (creado desc);

-- Único lugar donde cambia el stock. Interna: la llaman las RPC.
create or replace function public._mover_stock(p_variante uuid, p_delta int, p_tipo text, p_motivo text, p_pedido uuid default null)
returns int language plpgsql security definer
set search_path = ''
as $$
declare
  v_stock int;
  v_nuevo int;
begin
  select stock into v_stock from public.variantes where id = p_variante for update;
  if not found then
    raise exception 'La variante no existe' using errcode = 'P0002';
  end if;
  if p_delta = 0 then return v_stock; end if;
  v_nuevo := v_stock + p_delta;
  if v_nuevo < 0 then
    raise exception 'Stock insuficiente: hay % unidades', v_stock using errcode = '23514';
  end if;
  update public.variantes set stock = v_nuevo where id = p_variante;
  insert into public.movimientos_stock (variante_id, tipo, cantidad, stock_anterior, stock_resultante, motivo, pedido_id, usuario_id)
  values (p_variante, p_tipo, p_delta, v_stock, v_nuevo, nullif(trim(p_motivo), ''), p_pedido, auth.uid());
  return v_nuevo;
end $$;

-- Ingreso, egreso o ajuste manual desde el panel.
-- ingreso/egreso: p_cantidad = unidades que entran/salen. ajuste: p_cantidad = stock real contado.
create or replace function public.registrar_movimiento_stock(p_variante uuid, p_tipo text, p_cantidad int, p_motivo text default null)
returns int language plpgsql security definer
set search_path = ''
as $$
declare
  v_actual int;
  v_delta  int;
begin
  if not public.tiene_permiso('inventario.gestionar') then
    raise exception 'No tenés permiso para gestionar el inventario' using errcode = '42501';
  end if;
  if p_tipo not in ('ingreso', 'egreso', 'ajuste') then
    raise exception 'Tipo de movimiento inválido' using errcode = '22023';
  end if;
  if p_cantidad is null or p_cantidad < 0 or p_cantidad > 100000 or (p_tipo <> 'ajuste' and p_cantidad = 0) then
    raise exception 'Cantidad inválida' using errcode = '22023';
  end if;
  if p_tipo in ('egreso', 'ajuste') and nullif(trim(p_motivo), '') is null then
    raise exception 'Indicá el motivo del %', case p_tipo when 'egreso' then 'egreso' else 'ajuste' end using errcode = '22023';
  end if;
  select stock into v_actual from public.variantes where id = p_variante for update;
  if not found then
    raise exception 'La variante no existe' using errcode = 'P0002';
  end if;
  v_delta := case p_tipo when 'ingreso' then p_cantidad when 'egreso' then -p_cantidad else p_cantidad - v_actual end;
  if v_delta = 0 then return v_actual; end if;
  return public._mover_stock(p_variante, v_delta, p_tipo, p_motivo);
end $$;

-- ---------------------------------------------------------------------
-- Promociones automáticas (por producto, categoría o toda la tienda)
-- ---------------------------------------------------------------------
create table if not exists public.promociones (
  id           uuid primary key default gen_random_uuid(),
  nombre       text not null check (length(trim(nombre)) between 2 and 80),
  descripcion  text check (length(descripcion) <= 300),
  tipo         text not null check (tipo in ('porcentaje', 'monto')),
  valor        numeric(12,2) not null check (valor > 0),
  alcance      text not null default 'todo' check (alcance in ('todo', 'categorias', 'productos')),
  desde        timestamptz,
  hasta        timestamptz,
  activa       boolean not null default true,
  creado       timestamptz not null default now(),
  actualizado  timestamptz not null default now(),
  check (tipo <> 'porcentaje' or valor <= 90),
  check (desde is null or hasta is null or hasta > desde)
);
drop trigger if exists promociones_actualizado on public.promociones;
create trigger promociones_actualizado before update on public.promociones
  for each row execute function public.tg_actualizado();

create table if not exists public.promocion_categorias (
  promocion_id  uuid not null references public.promociones(id) on delete cascade,
  categoria_id  uuid not null references public.categorias(id) on delete cascade,
  primary key (promocion_id, categoria_id)
);
create table if not exists public.promocion_productos (
  promocion_id  uuid not null references public.promociones(id) on delete cascade,
  producto_id   uuid not null references public.productos(id) on delete cascade,
  primary key (promocion_id, producto_id)
);

-- Precio de una variante (D-09). ÚNICA fórmula: la usan la tienda, el carrito y el pedido.
-- precio_lista: el de la variante o, si no tiene, el del producto.
-- precio_final: el menor entre el precio promocional cargado y la mejor promoción vigente.
create or replace function public.precio_variante(
  p_variante uuid,
  out precio_lista numeric, out precio_final numeric, out promocion_id uuid, out promocion_nombre text)
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v record;
  v_manual numeric;
  v_promo record;
begin
  select va.precio as pv, va.precio_promocional as ppv, pr.precio as pp, pr.precio_promocional as ppp, pr.id as producto_id
    into v
  from public.variantes va join public.productos pr on pr.id = va.producto_id
  where va.id = p_variante;
  if not found then return; end if;

  precio_lista := coalesce(v.pv, v.pp);
  precio_final := precio_lista;
  v_manual := case when v.pv is not null then v.ppv else v.ppp end;
  if v_manual is not null and v_manual < precio_final then
    precio_final := v_manual;
  end if;

  with recursive cats as (
    select pc.categoria_id as id from public.producto_categorias pc where pc.producto_id = v.producto_id
    union
    select c.padre_id from public.categorias c join cats on c.id = cats.id where c.padre_id is not null
  )
  select pm.id, pm.nombre,
         case pm.tipo when 'porcentaje' then round(precio_lista * (1 - pm.valor / 100), 2)
                      else greatest(precio_lista - pm.valor, 0) end as precio
    into v_promo
  from public.promociones pm
  where pm.activa
    and (pm.desde is null or pm.desde <= now())
    and (pm.hasta is null or pm.hasta > now())
    and (pm.alcance = 'todo'
         or (pm.alcance = 'productos' and exists (select 1 from public.promocion_productos pp2
                                                   where pp2.promocion_id = pm.id and pp2.producto_id = v.producto_id))
         or (pm.alcance = 'categorias' and exists (select 1 from public.promocion_categorias pc2
                                                    where pc2.promocion_id = pm.id and pc2.categoria_id in (select id from cats))))
  order by 3 asc, pm.creado
  limit 1;

  if v_promo.id is not null and v_promo.precio < precio_final then
    precio_final := v_promo.precio;
    promocion_id := v_promo.id;
    promocion_nombre := v_promo.nombre;
  end if;
end $$;

-- Resumen de precio y stock de un producto (variante más barata, stock total de variantes activas)
create or replace function public._precio_producto(
  p_producto uuid, out precio_lista numeric, out precio_final numeric, out stock_total int, out variantes int)
language sql stable security definer
set search_path = ''
as $$
  select x.precio_lista, x.precio_final, s.stock_total, s.variantes
  from (select coalesce(sum(v.stock), 0)::int as stock_total, count(*)::int as variantes
        from public.variantes v where v.producto_id = p_producto and v.activa) s
  left join lateral (
    select pv.precio_lista, pv.precio_final
    from public.variantes v cross join lateral public.precio_variante(v.id) pv
    where v.producto_id = p_producto and v.activa
    order by pv.precio_final, pv.precio_lista desc
    limit 1
  ) x on true
$$;

create or replace function public._disponibilidad(p_modo text, p_stock int)
returns text language sql immutable
set search_path = ''
as $$
  select case
    when p_modo = 'bajo_pedido' then 'a_pedido'
    when coalesce(p_stock, 0) > 0 then 'disponible'
    when p_modo = 'mixto' then 'a_pedido'
    else 'agotado' end
$$;

-- Tarjeta de producto para listados de la tienda
create or replace function public._tarjeta_producto(p_producto uuid)
returns jsonb language sql stable security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', pr.id, 'nombre', pr.nombre, 'slug', pr.slug, 'descripcion_corta', pr.descripcion_corta,
    'precio_lista', pp.precio_lista, 'precio_final', pp.precio_final,
    'disponibilidad', public._disponibilidad(pr.modo_stock, pp.stock_total),
    'stock', case when pr.modo_stock <> 'bajo_pedido' then pp.stock_total end,
    'modo_stock', pr.modo_stock, 'dias_elaboracion', pr.dias_elaboracion,
    'destacado', pr.destacado, 'personalizable', pr.personalizable,
    'es_nuevo', coalesce(pr.publicado_en > now() - interval '45 days', false),
    'etiquetas', to_jsonb(pr.etiquetas), 'variantes', pp.variantes, 'ventas', pr.ventas,
    'imagenes', coalesce((
      select jsonb_agg(jsonb_build_object('url', i.url, 'alt', coalesce(nullif(i.alt, ''), pr.nombre),
                                          'ancho', i.ancho, 'alto', i.alto) order by i.principal desc, i.orden)
      from (select * from public.producto_imagenes i2 where i2.producto_id = pr.id
            order by i2.principal desc, i2.orden limit 2) i), '[]'::jsonb),
    'categoria', (select jsonb_build_object('nombre', c.nombre, 'slug', c.slug)
                  from public.producto_categorias pc join public.categorias c on c.id = pc.categoria_id
                  where pc.producto_id = pr.id order by pc.principal desc limit 1)
  )
  from public.productos pr cross join lateral public._precio_producto(pr.id) pp
  where pr.id = p_producto
$$;

-- ---------------------------------------------------------------------
-- Catálogo público
-- ---------------------------------------------------------------------

-- Búsqueda con filtros, orden y paginación. Parámetros (jsonb, todos opcionales):
--   texto, categoria (slug), precio_min, precio_max, disponibilidad ('disponible'|'a_pedido'),
--   atributos {"aroma": ["lavanda"], "color": ["blanco"]}, orden ('destacados'|'recientes'|
--   'precio_asc'|'precio_desc'|'mas_vendidos'), pagina, por_pagina (máx. 48),
--   solo_destacados, solo_ofertas, solo_novedades, personalizable, etiqueta, excluir (uuid)
create or replace function public.catalogo_buscar(p jsonb default '{}'::jsonb)
returns jsonb language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_texto   text := nullif(trim(public.normalizar_busqueda(left(p ->> 'texto', 100))), '');
  v_cat     uuid;
  v_cats    uuid[];
  v_pagina  int := greatest(coalesce((p ->> 'pagina')::int, 1), 1);
  v_por     int := least(greatest(coalesce((p ->> 'por_pagina')::int, 12), 1), 48);
  v_orden   text := coalesce(nullif(p ->> 'orden', ''), 'destacados');
  v_min     numeric := nullif(p ->> 'precio_min', '')::numeric;
  v_max     numeric := nullif(p ->> 'precio_max', '')::numeric;
  v_disp    text := nullif(p ->> 'disponibilidad', '');
  v_res     jsonb;
begin
  if nullif(p ->> 'categoria', '') is not null then
    select id into v_cat from public.categorias where slug = p ->> 'categoria' and activa;
    if v_cat is null then
      return jsonb_build_object('total', 0, 'pagina', v_pagina, 'por_pagina', v_por, 'items', '[]'::jsonb,
                                'precio', jsonb_build_object('min', null, 'max', null));
    end if;
    v_cats := array(select public.categoria_descendientes(v_cat));
  end if;

  with filtro_attr as (
    select a.id as atributo_id, av.id as valor_id
    from jsonb_each(case when jsonb_typeof(p -> 'atributos') = 'object' then p -> 'atributos' else '{}'::jsonb end) e(k, vals)
    join public.atributos a on a.slug = e.k
    join public.atributo_valores av on av.atributo_id = a.id
    where jsonb_typeof(e.vals) = 'array'
      and av.slug in (select jsonb_array_elements_text(e.vals))
  ),
  base as (
    select pr.id, pr.nombre, pr.destacado, pr.ventas, pr.publicado_en, pp.precio_lista, pp.precio_final,
           public._disponibilidad(pr.modo_stock, pp.stock_total) as disp
    from public.productos pr
    cross join lateral public._precio_producto(pr.id) pp
    where pr.estado = 'publicado'
      and pp.precio_final is not null
      and (v_cats is null or exists (select 1 from public.producto_categorias pc
                                     where pc.producto_id = pr.id and pc.categoria_id = any (v_cats)))
      and (v_texto is null or not exists (select 1 from unnest(string_to_array(v_texto, ' ')) w
                                          where w <> '' and pr.busqueda not like '%' || w || '%'))
      and (not coalesce((p ->> 'solo_destacados')::boolean, false) or pr.destacado)
      and (not coalesce((p ->> 'solo_novedades')::boolean, false) or pr.publicado_en > now() - interval '45 days')
      and (not coalesce((p ->> 'personalizable')::boolean, false) or pr.personalizable)
      and (nullif(p ->> 'etiqueta', '') is null or lower(p ->> 'etiqueta') = any (pr.etiquetas))
      and (nullif(p ->> 'excluir', '') is null or pr.id <> (p ->> 'excluir')::uuid)
      and not exists (
        select 1 from (select distinct atributo_id from filtro_attr) g
        where not exists (
          select 1 from filtro_attr f
          where f.atributo_id = g.atributo_id
            and (exists (select 1 from public.producto_atributos pa where pa.producto_id = pr.id and pa.valor_id = f.valor_id)
                 or exists (select 1 from public.variantes v join public.variante_valores vv on vv.variante_id = v.id
                            where v.producto_id = pr.id and v.activa and vv.valor_id = f.valor_id))))
  ),
  filtrado as (
    select * from base
    where (v_min is null or precio_final >= v_min)
      and (v_max is null or precio_final <= v_max)
      and (v_disp is null or disp = v_disp)
      and (not coalesce((p ->> 'solo_ofertas')::boolean, false) or precio_final < precio_lista)
  ),
  ordenado as (
    select f.*, count(*) over () as total,
      row_number() over (order by
        case when v_orden = 'precio_asc' then f.precio_final end asc nulls last,
        case when v_orden = 'precio_desc' then f.precio_final end desc nulls last,
        case when v_orden = 'mas_vendidos' then f.ventas end desc nulls last,
        case when v_orden = 'recientes' then f.publicado_en end desc nulls last,
        case when v_orden = 'destacados' then f.destacado::int end desc nulls last,
        case when f.disp = 'agotado' then 1 else 0 end,
        f.publicado_en desc nulls last, f.nombre) as rn
    from filtrado f
  )
  select jsonb_build_object(
    'total', coalesce((select max(total) from ordenado), 0),
    'pagina', v_pagina,
    'por_pagina', v_por,
    'items', coalesce((select jsonb_agg(public._tarjeta_producto(o.id) order by o.rn)
                       from ordenado o where o.rn > (v_pagina - 1) * v_por and o.rn <= v_pagina * v_por), '[]'::jsonb),
    'precio', (select jsonb_build_object('min', floor(min(precio_final)), 'max', ceil(max(precio_final))) from base)
  ) into v_res;
  return v_res;
end $$;

-- Valores de atributos filtrables presentes en los productos publicados (de una categoría o de toda la tienda)
create or replace function public.catalogo_filtros(p_categoria text default null)
returns jsonb language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_cat  uuid;
  v_cats uuid[];
begin
  if nullif(p_categoria, '') is not null then
    select id into v_cat from public.categorias where slug = p_categoria and activa;
    if v_cat is null then return '[]'::jsonb; end if;
    v_cats := array(select public.categoria_descendientes(v_cat));
  end if;
  return coalesce((
    with prods as (
      select pr.id from public.productos pr
      where pr.estado = 'publicado'
        and (v_cats is null or exists (select 1 from public.producto_categorias pc
                                       where pc.producto_id = pr.id and pc.categoria_id = any (v_cats)))
    ),
    usados as (
      select pa.valor_id, pa.producto_id from public.producto_atributos pa join prods on prods.id = pa.producto_id
      where pa.valor_id is not null
      union
      select vv.valor_id, v.producto_id from public.variante_valores vv
      join public.variantes v on v.id = vv.variante_id and v.activa join prods on prods.id = v.producto_id
    )
    select jsonb_agg(x.obj order by x.orden, x.nombre)
    from (
      select a.orden, a.nombre, jsonb_build_object(
        'slug', a.slug, 'nombre', a.nombre, 'tipo', a.tipo,
        'valores', jsonb_agg(jsonb_build_object('slug', av.slug, 'valor', av.valor, 'color_hex', av.color_hex,
                                                'cantidad', (select count(distinct u2.producto_id) from usados u2 where u2.valor_id = av.id))
                             order by av.orden, av.valor)) as obj
      from public.atributos a
      join public.atributo_valores av on av.atributo_id = a.id
      where a.filtrable and exists (select 1 from usados u where u.valor_id = av.id)
      group by a.id, a.orden, a.nombre, a.slug, a.tipo
    ) x
  ), '[]'::jsonb);
end $$;

-- Árbol de categorías activas con cantidad de productos publicados (incluye subcategorías)
create or replace function public.categorias_publicas()
returns jsonb language sql stable security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', c.id, 'padre_id', c.padre_id, 'nombre', c.nombre, 'slug', c.slug, 'descripcion', c.descripcion,
    'imagen_url', c.imagen_url, 'icono', c.icono, 'orden', c.orden,
    'seo_titulo', c.seo_titulo, 'seo_descripcion', c.seo_descripcion, 'actualizado', c.actualizado,
    'cantidad', (select count(distinct pc.producto_id)
                 from public.producto_categorias pc join public.productos pr on pr.id = pc.producto_id
                 where pr.estado = 'publicado' and pc.categoria_id in (select public.categoria_descendientes(c.id)))
  ) order by c.orden, c.nombre), '[]'::jsonb)
  from public.categorias c
  where c.activa
    and (c.padre_id is null or exists (select 1 from public.categorias p where p.id = c.padre_id and p.activa))
$$;

-- Ficha completa de un producto publicado (null si no existe o no está publicado)
create or replace function public.producto_publico(p_slug text)
returns jsonb language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_pr  public.productos;
  v_pp  record;
  v_cat uuid;
begin
  select * into v_pr from public.productos where slug = p_slug and estado = 'publicado';
  if not found then return null; end if;
  select * into v_pp from public._precio_producto(v_pr.id);
  if v_pp.precio_final is null then return null; end if;
  select pc.categoria_id into v_cat from public.producto_categorias pc
  where pc.producto_id = v_pr.id order by pc.principal desc limit 1;

  return jsonb_build_object(
    'id', v_pr.id, 'nombre', v_pr.nombre, 'slug', v_pr.slug,
    'descripcion_corta', v_pr.descripcion_corta, 'descripcion', v_pr.descripcion,
    'modo_stock', v_pr.modo_stock, 'dias_elaboracion', v_pr.dias_elaboracion,
    'personalizable', v_pr.personalizable, 'personalizacion_instrucciones', v_pr.personalizacion_instrucciones,
    'personalizacion_obligatoria', v_pr.personalizacion_obligatoria,
    'etiquetas', to_jsonb(v_pr.etiquetas), 'destacado', v_pr.destacado,
    'es_nuevo', coalesce(v_pr.publicado_en > now() - interval '45 days', false),
    'seo_titulo', v_pr.seo_titulo, 'seo_descripcion', v_pr.seo_descripcion,
    'publicado_en', v_pr.publicado_en, 'actualizado', v_pr.actualizado,
    'precio_lista', v_pp.precio_lista, 'precio_final', v_pp.precio_final,
    'disponibilidad', public._disponibilidad(v_pr.modo_stock, v_pp.stock_total),
    'imagenes', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'url', i.url,
                            'alt', coalesce(nullif(i.alt, ''), v_pr.nombre), 'ancho', i.ancho, 'alto', i.alto)
                          order by i.principal desc, i.orden)
                          from public.producto_imagenes i where i.producto_id = v_pr.id), '[]'::jsonb),
    'ruta_categorias', case when v_cat is null then '[]'::jsonb else public.categoria_ruta(v_cat) end,
    'atributos', coalesce((
      select jsonb_agg(jsonb_build_object('nombre', a.nombre, 'slug', a.slug, 'unidad', a.unidad, 'valores', x.valores)
                       order by a.orden, a.nombre)
      from (select pa.atributo_id,
                   jsonb_agg(coalesce(av.valor, pa.valor_texto) order by av.orden, av.valor) as valores
            from public.producto_atributos pa left join public.atributo_valores av on av.id = pa.valor_id
            where pa.producto_id = v_pr.id group by pa.atributo_id) x
      join public.atributos a on a.id = x.atributo_id), '[]'::jsonb),
    'opciones', coalesce((
      select jsonb_agg(jsonb_build_object('atributo_id', a.id, 'nombre', a.nombre, 'slug', a.slug, 'tipo', a.tipo,
                                          'valores', x.valores) order by a.orden, a.nombre)
      from (select vv.atributo_id,
                   jsonb_agg(distinct jsonb_build_object('id', av.id, 'valor', av.valor, 'slug', av.slug,
                                                         'color_hex', av.color_hex, 'orden', av.orden)) as valores
            from public.variantes v join public.variante_valores vv on vv.variante_id = v.id
            join public.atributo_valores av on av.id = vv.valor_id
            where v.producto_id = v_pr.id and v.activa group by vv.atributo_id) x
      join public.atributos a on a.id = x.atributo_id), '[]'::jsonb),
    'variantes', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', v.id, 'nombre', v.nombre, 'sku', v.sku,
               'precio_lista', pv.precio_lista, 'precio_final', pv.precio_final, 'promocion', pv.promocion_nombre,
               'stock', case when v_pr.modo_stock <> 'bajo_pedido' then v.stock end,
               'disponibilidad', public._disponibilidad(v_pr.modo_stock, v.stock),
               'predeterminada', v.predeterminada, 'imagen_id', v.imagen_id,
               'valores', coalesce((select jsonb_object_agg(vv.atributo_id, vv.valor_id)
                                    from public.variante_valores vv where vv.variante_id = v.id), '{}'::jsonb))
             order by v.orden, v.nombre)
      from public.variantes v cross join lateral public.precio_variante(v.id) pv
      where v.producto_id = v_pr.id and v.activa), '[]'::jsonb),
    'relacionados', coalesce((
      select jsonb_agg(public._tarjeta_producto(r.id) order by r.peso desc, r.ventas desc)
      from (select pr2.id, pr2.ventas,
                   (select count(*) from public.producto_categorias a1 join public.producto_categorias a2
                      on a2.categoria_id = a1.categoria_id
                    where a1.producto_id = v_pr.id and a2.producto_id = pr2.id) as peso
            from public.productos pr2
            where pr2.estado = 'publicado' and pr2.id <> v_pr.id
              and exists (select 1 from public.variantes v2 where v2.producto_id = pr2.id and v2.activa)
            order by 3 desc, pr2.ventas desc
            limit 8) r
      where r.peso > 0), '[]'::jsonb)
  );
end $$;

-- ---------------------------------------------------------------------
-- Gestión de productos (panel). Todo en una transacción.
-- ---------------------------------------------------------------------
-- p: {id?, nombre, slug?, descripcion_corta, descripcion, precio, precio_promocional, estado, destacado,
--     modo_stock, dias_elaboracion, personalizable, personalizacion_instrucciones,
--     personalizacion_obligatoria, etiquetas[], seo_titulo, seo_descripcion,
--     categorias: [uuid], categoria_principal: uuid,
--     atributos: [{atributo_id, valor_ids: [uuid], valor_texto}],
--     imagenes: [{id?, url, ruta, alt, ancho, alto}]   (el orden del arreglo es el orden; la primera es la principal)
--     variantes: [{id?, nombre, sku, precio, precio_promocional, stock, stock_minimo, activa,
--                  valores: [{atributo_id, valor_id}], imagen_indice?}]}
-- Devuelve {id, slug, rutas_eliminadas: [text]} (archivos de Storage que ya no usa nadie)
create or replace function public.guardar_producto(p jsonb)
returns jsonb language plpgsql security definer
set search_path = ''
as $$
declare
  v_id         uuid := nullif(p ->> 'id', '')::uuid;
  v_nuevo      boolean := v_id is null;
  v_estado     text := coalesce(nullif(p ->> 'estado', ''), 'borrador');
  v_principal  uuid := nullif(p ->> 'categoria_principal', '')::uuid;
  v_cats       uuid[];
  v_img        jsonb;
  v_img_ids    uuid[] := '{}';
  v_img_id     uuid;
  v_var        jsonb;
  v_var_id     uuid;
  v_var_ids    uuid[] := '{}';
  v_val        jsonb;
  v_idx        int := 0;
  v_stock      int;
  v_actual     int;
  v_nombre_var text;
  v_rutas      text[] := '{}';
  v_slug       text;
  v_attr       jsonb;
begin
  if not public.tiene_permiso('productos.gestionar') then
    raise exception 'No tenés permiso para gestionar productos' using errcode = '42501';
  end if;
  if jsonb_typeof(p -> 'variantes') is distinct from 'array' or jsonb_array_length(p -> 'variantes') = 0 then
    raise exception 'El producto necesita al menos una variante' using errcode = '22023';
  end if;
  if jsonb_array_length(p -> 'variantes') > 100 then
    raise exception 'Máximo 100 variantes por producto' using errcode = '22023';
  end if;
  v_cats := array(select distinct x::uuid from jsonb_array_elements_text(coalesce(p -> 'categorias', '[]'::jsonb)) x);
  if v_estado = 'publicado' and cardinality(v_cats) = 0 then
    raise exception 'Elegí al menos una categoría antes de publicar' using errcode = '22023';
  end if;
  if v_principal is not null and not (v_principal = any (v_cats)) then
    v_cats := v_cats || v_principal;
  end if;
  if v_principal is null and cardinality(v_cats) > 0 then v_principal := v_cats[1]; end if;

  -- Producto
  if v_nuevo then
    insert into public.productos (nombre, slug, descripcion_corta, descripcion, precio, precio_promocional, estado,
      destacado, modo_stock, dias_elaboracion, personalizable, personalizacion_instrucciones,
      personalizacion_obligatoria, etiquetas, seo_titulo, seo_descripcion)
    values (trim(p ->> 'nombre'), nullif(p ->> 'slug', ''), nullif(trim(p ->> 'descripcion_corta'), ''),
      nullif(trim(p ->> 'descripcion'), ''), (p ->> 'precio')::numeric, nullif(p ->> 'precio_promocional', '')::numeric,
      v_estado, coalesce((p ->> 'destacado')::boolean, false), coalesce(nullif(p ->> 'modo_stock', ''), 'inmediato'),
      nullif(p ->> 'dias_elaboracion', '')::int, coalesce((p ->> 'personalizable')::boolean, false),
      nullif(trim(p ->> 'personalizacion_instrucciones'), ''),
      coalesce((p ->> 'personalizacion_obligatoria')::boolean, false),
      coalesce(array(select jsonb_array_elements_text(p -> 'etiquetas')), '{}'),
      nullif(trim(p ->> 'seo_titulo'), ''), nullif(trim(p ->> 'seo_descripcion'), ''))
    returning id, slug into v_id, v_slug;
  else
    update public.productos set
      nombre = trim(p ->> 'nombre'),
      slug = coalesce(nullif(p ->> 'slug', ''), slug),
      descripcion_corta = nullif(trim(p ->> 'descripcion_corta'), ''),
      descripcion = nullif(trim(p ->> 'descripcion'), ''),
      precio = (p ->> 'precio')::numeric,
      precio_promocional = nullif(p ->> 'precio_promocional', '')::numeric,
      estado = v_estado,
      destacado = coalesce((p ->> 'destacado')::boolean, false),
      modo_stock = coalesce(nullif(p ->> 'modo_stock', ''), 'inmediato'),
      dias_elaboracion = nullif(p ->> 'dias_elaboracion', '')::int,
      personalizable = coalesce((p ->> 'personalizable')::boolean, false),
      personalizacion_instrucciones = nullif(trim(p ->> 'personalizacion_instrucciones'), ''),
      personalizacion_obligatoria = coalesce((p ->> 'personalizacion_obligatoria')::boolean, false),
      etiquetas = coalesce(array(select jsonb_array_elements_text(p -> 'etiquetas')), '{}'),
      seo_titulo = nullif(trim(p ->> 'seo_titulo'), ''),
      seo_descripcion = nullif(trim(p ->> 'seo_descripcion'), '')
    where id = v_id
    returning slug into v_slug;
    if not found then
      raise exception 'El producto no existe' using errcode = 'P0002';
    end if;
  end if;

  -- Categorías
  delete from public.producto_categorias where producto_id = v_id and not (categoria_id = any (v_cats));
  insert into public.producto_categorias (producto_id, categoria_id, principal)
  select v_id, c, false from unnest(v_cats) c
  on conflict (producto_id, categoria_id) do update set principal = false;
  update public.producto_categorias set principal = true where producto_id = v_id and categoria_id = v_principal;

  -- Atributos descriptivos
  delete from public.producto_atributos where producto_id = v_id;
  for v_attr in select * from jsonb_array_elements(coalesce(p -> 'atributos', '[]'::jsonb)) loop
    insert into public.producto_atributos (producto_id, atributo_id, valor_id)
    select v_id, (v_attr ->> 'atributo_id')::uuid, x::uuid
    from jsonb_array_elements_text(coalesce(v_attr -> 'valor_ids', '[]'::jsonb)) x
    on conflict do nothing;
    if nullif(trim(v_attr ->> 'valor_texto'), '') is not null then
      insert into public.producto_atributos (producto_id, atributo_id, valor_texto)
      values (v_id, (v_attr ->> 'atributo_id')::uuid, trim(v_attr ->> 'valor_texto'))
      on conflict do nothing;
    end if;
  end loop;

  -- Imágenes (orden del arreglo; la primera es la principal)
  update public.producto_imagenes set principal = false where producto_id = v_id;
  v_idx := 0;
  for v_img in select * from jsonb_array_elements(coalesce(p -> 'imagenes', '[]'::jsonb)) loop
    v_img_id := nullif(v_img ->> 'id', '')::uuid;
    if v_img_id is not null and exists (select 1 from public.producto_imagenes where id = v_img_id and producto_id = v_id) then
      update public.producto_imagenes
        set alt = nullif(trim(v_img ->> 'alt'), ''), orden = v_idx, principal = (v_idx = 0)
      where id = v_img_id;
    else
      insert into public.producto_imagenes (producto_id, url, ruta, alt, ancho, alto, orden, principal)
      values (v_id, v_img ->> 'url', nullif(v_img ->> 'ruta', ''), nullif(trim(v_img ->> 'alt'), ''),
              nullif(v_img ->> 'ancho', '')::int, nullif(v_img ->> 'alto', '')::int, v_idx, v_idx = 0)
      returning id into v_img_id;
    end if;
    v_img_ids := v_img_ids || v_img_id;
    v_idx := v_idx + 1;
  end loop;
  -- Imágenes quitadas: se borran las filas y se informan los archivos que ya nadie usa
  with borradas as (
    delete from public.producto_imagenes where producto_id = v_id and not (id = any (v_img_ids)) returning ruta
  )
  select coalesce(array_agg(b.ruta), '{}') into v_rutas from borradas b
  where b.ruta is not null and not exists (select 1 from public.producto_imagenes i where i.ruta = b.ruta);

  -- Variantes
  v_idx := 0;
  for v_var in select * from jsonb_array_elements(p -> 'variantes') loop
    v_var_id := nullif(v_var ->> 'id', '')::uuid;
    if v_var_id is not null and not exists (select 1 from public.variantes where id = v_var_id and producto_id = v_id) then
      v_var_id := null;
    end if;
    v_nombre_var := nullif(trim(v_var ->> 'nombre'), '');
    if v_nombre_var is null then
      select string_agg(av.valor, ' / ' order by a.orden, a.nombre) into v_nombre_var
      from jsonb_array_elements(coalesce(v_var -> 'valores', '[]'::jsonb)) x
      join public.atributo_valores av on av.id = (x ->> 'valor_id')::uuid
      join public.atributos a on a.id = av.atributo_id;
    end if;
    v_stock := greatest(coalesce(nullif(v_var ->> 'stock', '')::int, 0), 0);

    if v_var_id is null then
      insert into public.variantes (producto_id, nombre, sku, precio, precio_promocional, stock, stock_minimo, activa,
                                    predeterminada, orden, imagen_id)
      values (v_id, coalesce(v_nombre_var, 'Única'), nullif(trim(v_var ->> 'sku'), ''),
              nullif(v_var ->> 'precio', '')::numeric, nullif(v_var ->> 'precio_promocional', '')::numeric,
              0, greatest(coalesce(nullif(v_var ->> 'stock_minimo', '')::int, 0), 0),
              coalesce((v_var ->> 'activa')::boolean, true), false, v_idx,
              case when nullif(v_var ->> 'imagen_indice', '') is not null
                   then v_img_ids[(v_var ->> 'imagen_indice')::int + 1] end)
      returning id into v_var_id;
      if v_stock > 0 then
        perform public._mover_stock(v_var_id, v_stock, 'ingreso', 'Stock inicial');
      end if;
    else
      update public.variantes set
        nombre = coalesce(v_nombre_var, 'Única'),
        sku = nullif(trim(v_var ->> 'sku'), ''),
        precio = nullif(v_var ->> 'precio', '')::numeric,
        precio_promocional = nullif(v_var ->> 'precio_promocional', '')::numeric,
        stock_minimo = greatest(coalesce(nullif(v_var ->> 'stock_minimo', '')::int, 0), 0),
        activa = coalesce((v_var ->> 'activa')::boolean, true),
        predeterminada = false,
        orden = v_idx,
        imagen_id = case when nullif(v_var ->> 'imagen_indice', '') is not null
                         then v_img_ids[(v_var ->> 'imagen_indice')::int + 1] end
      where id = v_var_id;
      if nullif(v_var ->> 'stock', '') is not null then
        select stock into v_actual from public.variantes where id = v_var_id;
        if v_stock <> v_actual then
          perform public._mover_stock(v_var_id, v_stock - v_actual, 'ajuste', 'Edición del producto');
        end if;
      end if;
    end if;

    delete from public.variante_valores where variante_id = v_var_id;
    for v_val in select * from jsonb_array_elements(coalesce(v_var -> 'valores', '[]'::jsonb)) loop
      insert into public.variante_valores (variante_id, atributo_id, valor_id)
      values (v_var_id, (v_val ->> 'atributo_id')::uuid, (v_val ->> 'valor_id')::uuid);
    end loop;

    v_var_ids := v_var_ids || v_var_id;
    v_idx := v_idx + 1;
  end loop;

  -- Variantes quitadas: se borran si nunca se vendieron; si no, se desactivan
  update public.variantes set activa = false
  where producto_id = v_id and not (id = any (v_var_ids))
    and exists (select 1 from public.pedido_items pi where pi.variante_id = variantes.id);
  delete from public.variantes
  where producto_id = v_id and not (id = any (v_var_ids))
    and not exists (select 1 from public.pedido_items pi where pi.variante_id = variantes.id);

  -- Combinaciones repetidas
  if exists (
    select 1 from (
      select v.id, coalesce(array_agg(vv.valor_id order by vv.atributo_id) filter (where vv.valor_id is not null), '{}') as combo
      from public.variantes v left join public.variante_valores vv on vv.variante_id = v.id
      where v.producto_id = v_id and v.activa group by v.id
    ) c group by c.combo having count(*) > 1
  ) then
    raise exception 'Hay dos variantes con la misma combinación de opciones' using errcode = '23505';
  end if;

  -- Predeterminada: la primera activa
  update public.variantes set predeterminada = true
  where id = (select id from public.variantes where producto_id = v_id and activa order by orden limit 1);

  if v_estado = 'publicado' and not exists (select 1 from public.variantes where producto_id = v_id and activa) then
    raise exception 'Para publicar, el producto necesita al menos una variante activa' using errcode = '22023';
  end if;

  return jsonb_build_object('id', v_id, 'slug', v_slug, 'rutas_eliminadas', to_jsonb(v_rutas));
end $$;

-- Copia un producto como borrador (sin stock ni SKU) para cargar artículos parecidos rápido
create or replace function public.duplicar_producto(p_producto uuid)
returns uuid language plpgsql security definer
set search_path = ''
as $$
declare
  v_nuevo uuid;
  v_var   record;
  v_nv    uuid;
  v_mapa  jsonb := '{}';
  v_img   record;
  v_ni    uuid;
begin
  if not public.tiene_permiso('productos.gestionar') then
    raise exception 'No tenés permiso para gestionar productos' using errcode = '42501';
  end if;
  insert into public.productos (nombre, slug, descripcion_corta, descripcion, precio, precio_promocional, estado,
    destacado, modo_stock, dias_elaboracion, personalizable, personalizacion_instrucciones,
    personalizacion_obligatoria, etiquetas, seo_titulo, seo_descripcion)
  select left(nombre || ' (copia)', 120), null, descripcion_corta, descripcion, precio, precio_promocional, 'borrador',
    false, modo_stock, dias_elaboracion, personalizable, personalizacion_instrucciones,
    personalizacion_obligatoria, etiquetas, null, null
  from public.productos where id = p_producto
  returning id into v_nuevo;
  if v_nuevo is null then
    raise exception 'El producto no existe' using errcode = 'P0002';
  end if;

  insert into public.producto_categorias (producto_id, categoria_id, principal)
  select v_nuevo, categoria_id, principal from public.producto_categorias where producto_id = p_producto;
  insert into public.producto_atributos (producto_id, atributo_id, valor_id, valor_texto)
  select v_nuevo, atributo_id, valor_id, valor_texto from public.producto_atributos where producto_id = p_producto;

  for v_img in select * from public.producto_imagenes where producto_id = p_producto order by orden loop
    insert into public.producto_imagenes (producto_id, url, ruta, alt, ancho, alto, orden, principal)
    values (v_nuevo, v_img.url, v_img.ruta, v_img.alt, v_img.ancho, v_img.alto, v_img.orden, v_img.principal)
    returning id into v_ni;
    v_mapa := v_mapa || jsonb_build_object(v_img.id::text, v_ni);
  end loop;

  for v_var in select * from public.variantes where producto_id = p_producto order by orden loop
    insert into public.variantes (producto_id, nombre, sku, precio, precio_promocional, stock, stock_minimo, activa,
                                  predeterminada, orden, imagen_id)
    values (v_nuevo, v_var.nombre, null, v_var.precio, v_var.precio_promocional, 0, v_var.stock_minimo, v_var.activa,
            v_var.predeterminada, v_var.orden, (v_mapa ->> v_var.imagen_id::text)::uuid)
    returning id into v_nv;
    insert into public.variante_valores (variante_id, atributo_id, valor_id)
    select v_nv, atributo_id, valor_id from public.variante_valores where variante_id = v_var.id;
  end loop;
  return v_nuevo;
end $$;

-- Elimina un producto que nunca se vendió. Si tiene pedidos, hay que archivarlo.
create or replace function public.eliminar_producto(p_producto uuid)
returns jsonb language plpgsql security definer
set search_path = ''
as $$
declare
  v_rutas text[];
begin
  if not public.tiene_permiso('productos.gestionar') then
    raise exception 'No tenés permiso para gestionar productos' using errcode = '42501';
  end if;
  if exists (select 1 from public.pedido_items pi join public.variantes v on v.id = pi.variante_id
             where v.producto_id = p_producto) then
    raise exception 'Este producto tiene pedidos: archivalo en lugar de eliminarlo' using errcode = '23503';
  end if;
  select coalesce(array_agg(ruta), '{}') into v_rutas from public.producto_imagenes
  where producto_id = p_producto and ruta is not null;
  delete from public.productos where id = p_producto;
  if not found then
    raise exception 'El producto no existe' using errcode = 'P0002';
  end if;
  return jsonb_build_object('rutas_eliminadas',
    to_jsonb(array(select r from unnest(v_rutas) r
                   where not exists (select 1 from public.producto_imagenes i where i.ruta = r))));
end $$;

-- Vista para el panel (security_invoker: respeta la RLS de quien consulta)
create or replace view public.v_productos_admin with (security_invoker = true) as
select pr.id, pr.nombre, pr.slug, pr.estado, pr.destacado, pr.modo_stock, pr.precio, pr.precio_promocional,
       pr.ventas, pr.creado, pr.actualizado, pr.busqueda,
       (select coalesce(sum(v.stock), 0)::int from public.variantes v where v.producto_id = pr.id and v.activa) as stock_total,
       (select count(*)::int from public.variantes v where v.producto_id = pr.id and v.activa) as variantes,
       (select count(*)::int from public.variantes v where v.producto_id = pr.id and v.activa
          and pr.modo_stock <> 'bajo_pedido' and v.stock <= v.stock_minimo) as variantes_stock_bajo,
       (select i.url from public.producto_imagenes i where i.producto_id = pr.id
          order by i.principal desc, i.orden limit 1) as imagen_url,
       (select c.nombre from public.producto_categorias pc join public.categorias c on c.id = pc.categoria_id
          where pc.producto_id = pr.id order by pc.principal desc limit 1) as categoria,
       (select array_agg(pc.categoria_id) from public.producto_categorias pc where pc.producto_id = pr.id) as categoria_ids
from public.productos pr;

-- Stock de cada variante para el panel de inventario
create or replace view public.v_inventario with (security_invoker = true) as
select v.id as variante_id, v.nombre as variante, v.sku, v.stock, v.stock_minimo, v.activa,
       pr.id as producto_id, pr.nombre as producto, pr.slug, pr.modo_stock, pr.estado, pr.busqueda,
       (pr.modo_stock <> 'bajo_pedido' and v.stock <= v.stock_minimo) as stock_bajo,
       (pr.modo_stock = 'inmediato' and v.stock = 0) as sin_stock,
       (select i.url from public.producto_imagenes i where i.producto_id = pr.id
          order by i.principal desc, i.orden limit 1) as imagen_url
from public.variantes v join public.productos pr on pr.id = v.producto_id;

select public.auditar_tabla('public.categorias');
select public.auditar_tabla('public.atributos');
select public.auditar_tabla('public.atributo_valores');
select public.auditar_tabla('public.productos');
select public.auditar_tabla('public.variantes');
select public.auditar_tabla('public.producto_imagenes');
select public.auditar_tabla('public.promociones');
