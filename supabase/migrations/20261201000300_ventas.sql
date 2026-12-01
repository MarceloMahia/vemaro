-- =====================================================================
-- 03 · Ventas: clientes, direcciones, medios de pago y entrega, cupones,
--      carrito (D-11), pedidos con estados e historial, pagos y envíos
-- =====================================================================

-- ---------------------------------------------------------------------
-- Clientes (D-10): compradores, con o sin cuenta
-- ---------------------------------------------------------------------
create table if not exists public.clientes (
  id                uuid primary key default gen_random_uuid(),
  usuario_id        uuid unique references auth.users(id) on delete set null,
  email             text not null check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 254),
  nombre            text not null check (length(trim(nombre)) between 1 and 80),
  apellido          text check (length(apellido) <= 80),
  telefono          text check (length(telefono) <= 30),
  documento         text check (length(documento) <= 20),
  notas_internas    text check (length(notas_internas) <= 2000),
  acepta_novedades  boolean not null default false,
  creado            timestamptz not null default now(),
  actualizado       timestamptz not null default now()
);
create unique index if not exists clientes_email_idx on public.clientes (lower(email));
drop trigger if exists clientes_actualizado on public.clientes;
create trigger clientes_actualizado before update on public.clientes
  for each row execute function public.tg_actualizado();

create table if not exists public.direcciones (
  id              uuid primary key default gen_random_uuid(),
  cliente_id      uuid not null references public.clientes(id) on delete cascade,
  alias           text check (length(alias) <= 40),
  destinatario    text not null check (length(trim(destinatario)) between 2 and 120),
  telefono        text check (length(telefono) <= 30),
  calle           text not null check (length(trim(calle)) between 2 and 120),
  numero          text not null check (length(trim(numero)) between 1 and 10),
  piso_depto      text check (length(piso_depto) <= 20),
  ciudad          text not null check (length(trim(ciudad)) between 2 and 80),
  provincia       text not null check (length(trim(provincia)) between 2 and 80),
  codigo_postal   text not null check (codigo_postal ~ '^[A-Za-z0-9 ]{4,10}$'),
  referencias     text check (length(referencias) <= 300),
  predeterminada  boolean not null default false,
  creado          timestamptz not null default now()
);
create index if not exists direcciones_cliente_idx on public.direcciones (cliente_id);

-- Vincula (o crea) la ficha de cliente de una cuenta con email verificado
create or replace function public._vincular_cliente(p_usuario uuid)
returns uuid language plpgsql security definer
set search_path = ''
as $$
declare
  v_user record;
  v_id   uuid;
begin
  select u.id, lower(u.email) as email, u.email_confirmed_at, p.nombre, p.apellido, p.telefono
    into v_user
  from auth.users u left join public.perfiles p on p.id = u.id where u.id = p_usuario;
  if not found or v_user.email is null then return null; end if;

  select id into v_id from public.clientes where usuario_id = p_usuario;
  if v_id is not null then return v_id; end if;
  if v_user.email_confirmed_at is null then return null; end if;

  update public.clientes set usuario_id = p_usuario,
         nombre = coalesce(v_user.nombre, nombre), apellido = coalesce(v_user.apellido, apellido),
         telefono = coalesce(v_user.telefono, telefono)
  where lower(email) = v_user.email and usuario_id is null
  returning id into v_id;
  if v_id is null then
    insert into public.clientes (usuario_id, email, nombre, apellido, telefono)
    values (p_usuario, v_user.email, coalesce(v_user.nombre, split_part(v_user.email, '@', 1)), v_user.apellido, v_user.telefono)
    on conflict do nothing
    returning id into v_id;
  end if;
  return v_id;
end $$;

-- Alta de cuenta: perfil con rol cliente; si el email ya está verificado, ficha de cliente
create or replace function public.tg_nuevo_usuario()
returns trigger language plpgsql security definer
set search_path = ''
as $$
begin
  insert into public.perfiles (id, email, nombre, apellido, telefono)
  values (new.id, lower(new.email),
          nullif(left(trim(new.raw_user_meta_data ->> 'nombre'), 80), ''),
          nullif(left(trim(new.raw_user_meta_data ->> 'apellido'), 80), ''),
          nullif(left(trim(new.raw_user_meta_data ->> 'telefono'), 30), ''))
  on conflict (id) do nothing;
  if new.email_confirmed_at is not null then
    perform public._vincular_cliente(new.id);
  end if;
  return new;
end $$;

create or replace function public.tg_usuario_confirmado()
returns trigger language plpgsql security definer
set search_path = ''
as $$
begin
  perform public._vincular_cliente(new.id);
  return new;
end $$;

create or replace function public.tg_usuario_email()
returns trigger language plpgsql security definer
set search_path = ''
as $$
begin
  update public.perfiles set email = lower(new.email) where id = new.id;
  return new;
end $$;

drop trigger if exists vemaro_nuevo_usuario on auth.users;
create trigger vemaro_nuevo_usuario after insert on auth.users
  for each row execute function public.tg_nuevo_usuario();
drop trigger if exists vemaro_usuario_confirmado on auth.users;
create trigger vemaro_usuario_confirmado after update of email_confirmed_at on auth.users
  for each row when (old.email_confirmed_at is null and new.email_confirmed_at is not null)
  execute function public.tg_usuario_confirmado();
drop trigger if exists vemaro_usuario_email on auth.users;
create trigger vemaro_usuario_email after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function public.tg_usuario_email();

-- ---------------------------------------------------------------------
-- Medios de pago y modalidades de entrega (configurables)
-- ---------------------------------------------------------------------
create table if not exists public.metodos_pago (
  codigo               text primary key check (codigo ~ '^[a-z][a-z0-9_]{1,30}$'),
  nombre               text not null check (length(trim(nombre)) between 2 and 60),
  descripcion          text check (length(descripcion) <= 300),
  instrucciones        text check (length(instrucciones) <= 1000),
  proveedor            text not null default 'manual' check (proveedor in ('manual', 'mercadopago')),
  requiere_pago_previo boolean not null default true,
  recargo_porcentaje   numeric(5,2) not null default 0 check (recargo_porcentaje between -50 and 50),
  solo_retiro          boolean not null default false,
  activo               boolean not null default true,
  orden                int not null default 0
);

create table if not exists public.metodos_entrega (
  codigo           text primary key check (codigo ~ '^[a-z][a-z0-9_]{1,30}$'),
  nombre           text not null check (length(trim(nombre)) between 2 and 60),
  descripcion      text check (length(descripcion) <= 300),
  tipo             text not null check (tipo in ('retiro', 'envio')),
  costo            numeric(12,2) not null default 0 check (costo >= 0),
  gratis_desde     numeric(12,2) check (gratis_desde >= 0),
  direccion_retiro text check (length(direccion_retiro) <= 300),
  tiempo_estimado  text check (length(tiempo_estimado) <= 80),
  activo           boolean not null default true,
  orden            int not null default 0
);

-- ---------------------------------------------------------------------
-- Cupones
-- ---------------------------------------------------------------------
create table if not exists public.cupones (
  id                uuid primary key default gen_random_uuid(),
  codigo            text not null unique check (codigo ~ '^[A-Z0-9_-]{3,30}$'),
  descripcion       text check (length(descripcion) <= 200),
  tipo              text not null check (tipo in ('porcentaje', 'monto')),
  valor             numeric(12,2) not null check (valor > 0),
  minimo_compra     numeric(12,2) not null default 0 check (minimo_compra >= 0),
  envio_gratis      boolean not null default false,
  usos_maximos      int check (usos_maximos > 0),
  usos_por_cliente  int check (usos_por_cliente > 0),
  usos              int not null default 0 check (usos >= 0),
  desde             timestamptz,
  hasta             timestamptz,
  activo            boolean not null default true,
  creado            timestamptz not null default now(),
  actualizado       timestamptz not null default now(),
  check (tipo <> 'porcentaje' or valor <= 100),
  check (desde is null or hasta is null or hasta > desde)
);
drop trigger if exists cupones_actualizado on public.cupones;
create trigger cupones_actualizado before update on public.cupones
  for each row execute function public.tg_actualizado();

create or replace function public.tg_cupon_mayusculas()
returns trigger language plpgsql
set search_path = ''
as $$
begin
  new.codigo := upper(trim(new.codigo));
  return new;
end $$;
drop trigger if exists cupones_codigo on public.cupones;
create trigger cupones_codigo before insert or update on public.cupones
  for each row execute function public.tg_cupon_mayusculas();

-- ---------------------------------------------------------------------
-- Pedidos
-- ---------------------------------------------------------------------
create table if not exists public.pedidos (
  id                     uuid primary key default gen_random_uuid(),
  numero                 bigint generated always as identity (start with 1001) unique,
  token_seguimiento      uuid not null default gen_random_uuid() unique,
  cliente_id             uuid not null references public.clientes(id) on delete restrict,
  usuario_id             uuid references auth.users(id) on delete set null,
  estado                 text not null default 'pendiente' check (estado in (
                           'pendiente', 'esperando_pago', 'pago_confirmado', 'en_preparacion',
                           'listo_para_retirar', 'enviado', 'entregado', 'cancelado')),
  estado_pago            text not null default 'pendiente' check (estado_pago in ('pendiente', 'aprobado', 'rechazado', 'reembolsado')),
  metodo_pago            text not null references public.metodos_pago(codigo) on update cascade,
  metodo_pago_nombre     text not null,
  metodo_entrega         text not null references public.metodos_entrega(codigo) on update cascade,
  metodo_entrega_nombre  text not null,
  tipo_entrega           text not null check (tipo_entrega in ('retiro', 'envio')),
  nombre                 text not null,
  apellido               text,
  email                  text not null,
  telefono               text not null,
  documento              text,
  direccion              jsonb,
  subtotal               numeric(12,2) not null check (subtotal >= 0),
  descuento              numeric(12,2) not null default 0 check (descuento >= 0),
  recargo                numeric(12,2) not null default 0,
  costo_envio            numeric(12,2) not null default 0 check (costo_envio >= 0),
  total                  numeric(12,2) not null check (total >= 0),
  cupon_codigo           text,
  notas_cliente          text check (length(notas_cliente) <= 1000),
  notas_internas         text check (length(notas_internas) <= 2000),
  creado                 timestamptz not null default now(),
  actualizado            timestamptz not null default now()
);
create index if not exists pedidos_estado_idx on public.pedidos (estado, creado desc);
create index if not exists pedidos_cliente_idx on public.pedidos (cliente_id, creado desc);
create index if not exists pedidos_creado_idx on public.pedidos (creado desc);
create index if not exists pedidos_email_idx on public.pedidos (lower(email), creado desc);
drop trigger if exists pedidos_actualizado on public.pedidos;
create trigger pedidos_actualizado before update on public.pedidos
  for each row execute function public.tg_actualizado();

create table if not exists public.pedido_items (
  id                   uuid primary key default gen_random_uuid(),
  pedido_id            uuid not null references public.pedidos(id) on delete cascade,
  producto_id          uuid references public.productos(id) on delete set null,
  variante_id          uuid references public.variantes(id) on delete restrict,
  producto_nombre      text not null,
  variante_nombre      text,
  sku                  text,
  imagen_url           text,
  precio_lista         numeric(12,2) not null,
  precio_unitario      numeric(12,2) not null check (precio_unitario >= 0),
  cantidad             int not null check (cantidad between 1 and 99),
  cantidad_a_fabricar  int not null default 0 check (cantidad_a_fabricar >= 0),
  subtotal             numeric(12,2) not null,
  personalizacion      text check (length(personalizacion) <= 500),
  promocion_nombre     text,
  check (cantidad_a_fabricar <= cantidad)
);
create index if not exists pedido_items_pedido_idx on public.pedido_items (pedido_id);
create index if not exists pedido_items_variante_idx on public.pedido_items (variante_id);
create index if not exists pedido_items_producto_idx on public.pedido_items (producto_id);

create table if not exists public.pedido_historial (
  id               bigint generated always as identity primary key,
  pedido_id        uuid not null references public.pedidos(id) on delete cascade,
  estado_anterior  text,
  estado_nuevo     text not null,
  nota             text check (length(nota) <= 1000),
  usuario_id       uuid,
  creado           timestamptz not null default now()
);
create index if not exists pedido_historial_pedido_idx on public.pedido_historial (pedido_id, creado);

create table if not exists public.pagos (
  id                  uuid primary key default gen_random_uuid(),
  pedido_id           uuid not null references public.pedidos(id) on delete cascade,
  metodo              text not null,
  proveedor           text not null default 'manual',
  monto               numeric(12,2) not null,
  estado              text not null default 'pendiente' check (estado in ('pendiente', 'aprobado', 'rechazado', 'reembolsado', 'cancelado')),
  referencia_externa  text,
  datos               jsonb not null default '{}',
  confirmado_por      uuid,
  confirmado_en       timestamptz,
  creado              timestamptz not null default now()
);
create index if not exists pagos_pedido_idx on public.pagos (pedido_id);
create unique index if not exists pagos_referencia_idx on public.pagos (proveedor, referencia_externa) where referencia_externa is not null;

create table if not exists public.envios (
  id                 uuid primary key default gen_random_uuid(),
  pedido_id          uuid not null unique references public.pedidos(id) on delete cascade,
  tipo               text not null check (tipo in ('retiro', 'envio')),
  transportista      text check (length(transportista) <= 60),
  codigo_seguimiento text check (length(codigo_seguimiento) <= 80),
  url_seguimiento    text check (url_seguimiento ~ '^https://' and length(url_seguimiento) <= 500),
  costo              numeric(12,2) not null default 0,
  direccion          jsonb,
  despachado_en      timestamptz,
  entregado_en       timestamptz,
  creado             timestamptz not null default now()
);

alter table public.movimientos_stock drop constraint if exists movimientos_stock_pedido_fk;
alter table public.movimientos_stock add constraint movimientos_stock_pedido_fk
  foreign key (pedido_id) references public.pedidos(id) on delete set null;

-- ---------------------------------------------------------------------
-- Carrito (D-11). Solo por RPC: las tablas no tienen políticas para la API.
-- ---------------------------------------------------------------------
create table if not exists public.carritos (
  id            uuid primary key default gen_random_uuid(),
  usuario_id    uuid unique references auth.users(id) on delete cascade,
  token         uuid unique,
  cupon_codigo  text,
  creado        timestamptz not null default now(),
  actualizado   timestamptz not null default now(),
  check (usuario_id is not null or token is not null)
);

create table if not exists public.carrito_items (
  id               uuid primary key default gen_random_uuid(),
  carrito_id       uuid not null references public.carritos(id) on delete cascade,
  variante_id      uuid not null references public.variantes(id) on delete cascade,
  cantidad         int not null check (cantidad between 1 and 99),
  personalizacion  text not null default '' check (length(personalizacion) <= 500),
  creado           timestamptz not null default now(),
  unique (carrito_id, variante_id, personalizacion)
);

create or replace function public._carrito_id(p_token uuid, p_crear boolean)
returns uuid language plpgsql security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_id  uuid;
begin
  if v_uid is not null then
    select id into v_id from public.carritos where usuario_id = v_uid;
    if v_id is null and p_crear then
      insert into public.carritos (usuario_id) values (v_uid)
      on conflict (usuario_id) do update set actualizado = now()
      returning id into v_id;
    end if;
  elsif p_token is not null then
    select id into v_id from public.carritos where token = p_token and usuario_id is null;
    if v_id is null and p_crear then
      insert into public.carritos (token) values (p_token) on conflict (token) do nothing returning id into v_id;
      if v_id is null then
        raise exception 'Carrito inválido' using errcode = '22023';
      end if;
    end if;
  end if;
  return v_id;
end $$;

-- Evalúa un cupón para un subtotal (no lo consume)
create or replace function public._evaluar_cupon(p_codigo text, p_subtotal numeric, p_email text default null)
returns jsonb language plpgsql stable security definer
set search_path = ''
as $$
declare
  c public.cupones;
  v_desc numeric;
begin
  if nullif(trim(p_codigo), '') is null then return null; end if;
  select * into c from public.cupones where codigo = upper(trim(p_codigo));
  if not found or not c.activo then
    return jsonb_build_object('codigo', upper(trim(p_codigo)), 'valido', false, 'mensaje', 'El cupón no existe o no está activo');
  end if;
  if c.desde is not null and c.desde > now() then
    return jsonb_build_object('codigo', c.codigo, 'valido', false, 'mensaje', 'El cupón todavía no está vigente');
  end if;
  if c.hasta is not null and c.hasta <= now() then
    return jsonb_build_object('codigo', c.codigo, 'valido', false, 'mensaje', 'El cupón está vencido');
  end if;
  if c.usos_maximos is not null and c.usos >= c.usos_maximos then
    return jsonb_build_object('codigo', c.codigo, 'valido', false, 'mensaje', 'El cupón ya se agotó');
  end if;
  if p_subtotal < c.minimo_compra then
    return jsonb_build_object('codigo', c.codigo, 'valido', false,
      'mensaje', 'Válido para compras desde $' || to_char(c.minimo_compra, 'FM999G999G990'), 'minimo', c.minimo_compra);
  end if;
  if c.usos_por_cliente is not null and p_email is not null and (
       select count(*) from public.pedidos
       where cupon_codigo = c.codigo and lower(email) = lower(p_email) and estado <> 'cancelado') >= c.usos_por_cliente then
    return jsonb_build_object('codigo', c.codigo, 'valido', false, 'mensaje', 'Ya usaste este cupón');
  end if;
  v_desc := case c.tipo when 'porcentaje' then round(p_subtotal * c.valor / 100, 2) else least(c.valor, p_subtotal) end;
  return jsonb_build_object('codigo', c.codigo, 'valido', true, 'id', c.id, 'descuento', v_desc,
    'envio_gratis', c.envio_gratis, 'descripcion', c.descripcion, 'tipo', c.tipo, 'valor', c.valor,
    'mensaje', case when c.envio_gratis and v_desc = 0 then 'Envío gratis' else null end);
end $$;

create or replace function public._carrito_json(p_carrito uuid)
returns jsonb language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_items    jsonb;
  v_subtotal numeric;
  v_cant     int;
  v_cupon    jsonb;
  v_codigo   text;
  v_email    text;
  v_minimo   numeric;
begin
  if p_carrito is null then
    return jsonb_build_object('items', '[]'::jsonb, 'subtotal', 0, 'cantidad', 0, 'descuento', 0, 'total', 0, 'cupon', null);
  end if;
  select c.cupon_codigo, u.email into v_codigo, v_email
  from public.carritos c left join auth.users u on u.id = c.usuario_id where c.id = p_carrito;

  with lineas as (
    select ci.id, ci.variante_id, ci.cantidad, ci.personalizacion, ci.creado,
           v.nombre as variante, v.stock, v.activa, pr.id as producto_id, pr.nombre as producto, pr.slug,
           pr.estado, pr.modo_stock, pr.dias_elaboracion,
           (select count(*) from public.variantes v2 where v2.producto_id = pr.id and v2.activa) as n_variantes,
           pv.precio_lista, pv.precio_final, pv.promocion_nombre,
           coalesce((select i.url from public.producto_imagenes i where i.id = v.imagen_id),
                    (select i.url from public.producto_imagenes i where i.producto_id = pr.id
                     order by i.principal desc, i.orden limit 1)) as imagen
    from public.carrito_items ci
    join public.variantes v on v.id = ci.variante_id
    join public.productos pr on pr.id = v.producto_id
    cross join lateral public.precio_variante(v.id) pv
    where ci.carrito_id = p_carrito
  ),
  evaluadas as (
    select l.*,
      case when l.estado <> 'publicado' or not l.activa then 'no_disponible'
           when l.modo_stock = 'inmediato' and l.cantidad > l.stock then 'stock_insuficiente'
           else null end as problema,
      case when l.modo_stock = 'inmediato' then least(l.stock, 99) else 99 end as maximo,
      case when l.modo_stock = 'bajo_pedido' then l.cantidad
           when l.modo_stock = 'mixto' then greatest(l.cantidad - l.stock, 0) else 0 end as a_fabricar
    from lineas l
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', e.id, 'variante_id', e.variante_id, 'producto_id', e.producto_id, 'slug', e.slug,
           'producto', e.producto, 'variante', case when e.n_variantes > 1 then e.variante end,
           'imagen', e.imagen, 'precio_lista', e.precio_lista, 'precio_unitario', e.precio_final,
           'promocion', e.promocion_nombre, 'cantidad', e.cantidad,
           'subtotal', round(e.precio_final * e.cantidad, 2), 'personalizacion', nullif(e.personalizacion, ''),
           'maximo', e.maximo, 'problema', e.problema, 'a_fabricar', e.a_fabricar,
           'dias_elaboracion', e.dias_elaboracion) order by e.creado), '[]'::jsonb),
         coalesce(sum(round(e.precio_final * e.cantidad, 2)) filter (where e.problema is null), 0),
         coalesce(sum(e.cantidad), 0)
    into v_items, v_subtotal, v_cant
  from evaluadas e;

  v_cupon := public._evaluar_cupon(v_codigo, v_subtotal, v_email);
  select pedido_minimo into v_minimo from public.configuracion where id = 1;

  return jsonb_build_object(
    'items', v_items, 'cantidad', v_cant, 'subtotal', v_subtotal, 'cupon', v_cupon,
    'descuento', coalesce(case when (v_cupon ->> 'valido')::boolean then (v_cupon ->> 'descuento')::numeric end, 0),
    'total', v_subtotal - coalesce(case when (v_cupon ->> 'valido')::boolean then (v_cupon ->> 'descuento')::numeric end, 0),
    'pedido_minimo', coalesce(v_minimo, 0));
end $$;

create or replace function public.carrito_ver(p_token uuid default null)
returns jsonb language sql security definer
set search_path = ''
as $$ select public._carrito_json(public._carrito_id(p_token, false)) $$;

create or replace function public.carrito_agregar(p_token uuid, p_variante uuid, p_cantidad int default 1, p_personalizacion text default '')
returns jsonb language plpgsql security definer
set search_path = ''
as $$
declare
  v_carrito uuid;
  v record;
  v_pers    text := left(coalesce(trim(p_personalizacion), ''), 500);
  v_en_carrito int;
begin
  if p_cantidad is null or p_cantidad < 1 or p_cantidad > 99 then
    raise exception 'Cantidad inválida' using errcode = '22023';
  end if;
  select va.id, va.activa, va.stock, pr.estado, pr.modo_stock, pr.personalizable, pr.nombre
    into v
  from public.variantes va join public.productos pr on pr.id = va.producto_id where va.id = p_variante;
  if not found or not v.activa or v.estado <> 'publicado' then
    raise exception 'Este producto no está disponible' using errcode = 'P0002';
  end if;
  if not v.personalizable then v_pers := ''; end if;

  v_carrito := public._carrito_id(p_token, true);
  if (select count(*) from public.carrito_items where carrito_id = v_carrito) >= 50 then
    raise exception 'El carrito admite hasta 50 productos distintos' using errcode = '22023';
  end if;
  select coalesce(sum(cantidad), 0) into v_en_carrito
  from public.carrito_items where carrito_id = v_carrito and variante_id = p_variante;
  if v.modo_stock = 'inmediato' and v_en_carrito + p_cantidad > v.stock then
    if v.stock = 0 then
      raise exception '«%» está agotado', v.nombre using errcode = '23514';
    end if;
    raise exception 'Solo hay % unidades disponibles de «%»', v.stock, v.nombre using errcode = '23514';
  end if;

  insert into public.carrito_items (carrito_id, variante_id, cantidad, personalizacion)
  values (v_carrito, p_variante, p_cantidad, v_pers)
  on conflict (carrito_id, variante_id, personalizacion)
  do update set cantidad = least(public.carrito_items.cantidad + excluded.cantidad, 99);
  update public.carritos set actualizado = now() where id = v_carrito;
  return public._carrito_json(v_carrito);
end $$;

create or replace function public.carrito_cambiar(p_token uuid, p_item uuid, p_cantidad int)
returns jsonb language plpgsql security definer
set search_path = ''
as $$
declare
  v_carrito uuid := public._carrito_id(p_token, false);
  v record;
  v_otras int;
begin
  if v_carrito is null then return public._carrito_json(null); end if;
  if p_cantidad is null or p_cantidad < 0 or p_cantidad > 99 then
    raise exception 'Cantidad inválida' using errcode = '22023';
  end if;
  if p_cantidad = 0 then
    delete from public.carrito_items where id = p_item and carrito_id = v_carrito;
    return public._carrito_json(v_carrito);
  end if;
  select ci.variante_id, va.stock, pr.modo_stock, pr.nombre into v
  from public.carrito_items ci join public.variantes va on va.id = ci.variante_id
  join public.productos pr on pr.id = va.producto_id
  where ci.id = p_item and ci.carrito_id = v_carrito;
  if not found then return public._carrito_json(v_carrito); end if;
  select coalesce(sum(cantidad), 0) into v_otras from public.carrito_items
  where carrito_id = v_carrito and variante_id = v.variante_id and id <> p_item;
  if v.modo_stock = 'inmediato' and v_otras + p_cantidad > v.stock then
    raise exception 'Solo hay % unidades disponibles de «%»', v.stock, v.nombre using errcode = '23514';
  end if;
  update public.carrito_items set cantidad = p_cantidad where id = p_item;
  update public.carritos set actualizado = now() where id = v_carrito;
  return public._carrito_json(v_carrito);
end $$;

create or replace function public.carrito_cupon(p_token uuid, p_codigo text)
returns jsonb language plpgsql security definer
set search_path = ''
as $$
declare
  v_carrito uuid := public._carrito_id(p_token, true);
  v_json jsonb;
begin
  update public.carritos set cupon_codigo = nullif(upper(trim(p_codigo)), ''), actualizado = now() where id = v_carrito;
  v_json := public._carrito_json(v_carrito);
  -- Un cupón inexistente no queda guardado (sí uno válido que todavía no alcanza el mínimo)
  if v_json -> 'cupon' is not null and (v_json -> 'cupon' ->> 'mensaje') = 'El cupón no existe o no está activo' then
    update public.carritos set cupon_codigo = null where id = v_carrito;
  end if;
  return v_json;
end $$;

-- Al iniciar sesión: pasa el carrito de invitado al de la cuenta
create or replace function public.carrito_fusionar(p_token uuid)
returns jsonb language plpgsql security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_invitado uuid;
  v_cuenta uuid;
begin
  if v_uid is null then
    raise exception 'Iniciá sesión' using errcode = '42501';
  end if;
  v_cuenta := public._carrito_id(null, true);
  select id into v_invitado from public.carritos where token = p_token and usuario_id is null;
  if v_invitado is not null then
    insert into public.carrito_items (carrito_id, variante_id, cantidad, personalizacion)
    select v_cuenta, variante_id, cantidad, personalizacion from public.carrito_items where carrito_id = v_invitado
    on conflict (carrito_id, variante_id, personalizacion)
    do update set cantidad = least(greatest(public.carrito_items.cantidad, excluded.cantidad), 99);
    update public.carritos c set cupon_codigo = coalesce(c.cupon_codigo, (select cupon_codigo from public.carritos where id = v_invitado))
    where c.id = v_cuenta;
    delete from public.carritos where id = v_invitado;
  end if;
  return public._carrito_json(v_cuenta);
end $$;

-- ---------------------------------------------------------------------
-- Crear pedido (D-08, D-09): precios, stock, cupón y total se calculan acá
-- p: {nombre, apellido, email, telefono, documento, metodo_entrega, metodo_pago,
--     direccion: {destinatario, calle, numero, piso_depto, ciudad, provincia, codigo_postal, referencias} | direccion_id,
--     notas, acepta_novedades}
-- ---------------------------------------------------------------------
create or replace function public.crear_pedido(p_token uuid, p jsonb)
returns jsonb language plpgsql security definer
set search_path = ''
as $$
declare
  v_uid       uuid := auth.uid();
  v_carrito   uuid;
  v_codigo    text;
  v_email     text := lower(trim(p ->> 'email'));
  v_nombre    text := trim(p ->> 'nombre');
  v_apellido  text := nullif(trim(p ->> 'apellido'), '');
  v_tel       text := trim(p ->> 'telefono');
  v_doc       text := nullif(trim(p ->> 'documento'), '');
  v_notas     text := nullif(left(trim(p ->> 'notas'), 1000), '');
  v_entrega   public.metodos_entrega;
  v_pago      public.metodos_pago;
  v_dir       jsonb;
  v_item      record;
  v_lineas    jsonb := '[]';
  v_l         jsonb;
  v_usado     jsonb := '{}';
  v_libre     int;
  v_descontar int;
  v_subtotal  numeric := 0;
  v_cupon     jsonb;
  v_desc      numeric := 0;
  v_envio     numeric := 0;
  v_recargo   numeric := 0;
  v_total     numeric;
  v_cliente   uuid;
  v_estado    text;
  v_pedido    uuid;
  v_numero    bigint;
  v_token     uuid;
  v_minimo    numeric;
begin
  -- Contacto
  if v_nombre is null or length(v_nombre) < 2 or length(v_nombre) > 80 then
    raise exception 'Ingresá tu nombre' using errcode = '22023';
  end if;
  if v_email is null or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(v_email) > 254 then
    raise exception 'Ingresá un email válido' using errcode = '22023';
  end if;
  if v_tel is null or v_tel !~ '^[0-9 +()-]{6,25}$' then
    raise exception 'Ingresá un teléfono válido' using errcode = '22023';
  end if;
  if v_apellido is not null and length(v_apellido) > 80 then
    raise exception 'El apellido es demasiado largo' using errcode = '22023';
  end if;
  if v_doc is not null and v_doc !~ '^[0-9A-Za-z.-]{6,20}$' then
    raise exception 'El documento no es válido' using errcode = '22023';
  end if;
  if (select count(*) from public.pedidos where lower(email) = v_email and creado > now() - interval '1 hour') >= 5 then
    raise exception 'Hiciste varios pedidos seguidos. Esperá unos minutos o escribinos por WhatsApp.' using errcode = '54000';
  end if;

  -- Entrega y pago
  select * into v_entrega from public.metodos_entrega where codigo = p ->> 'metodo_entrega' and activo;
  if not found then
    raise exception 'Elegí una forma de entrega' using errcode = '22023';
  end if;
  select * into v_pago from public.metodos_pago where codigo = p ->> 'metodo_pago' and activo;
  if not found then
    raise exception 'Elegí un medio de pago' using errcode = '22023';
  end if;
  -- Los proveedores online (Mercado Pago) necesitan su integración: hasta entonces no se aceptan (ver docs/05)
  if v_pago.proveedor <> 'manual' then
    raise exception '«%» todavía no está disponible. Elegí otro medio de pago.', v_pago.nombre using errcode = '22023';
  end if;
  if v_pago.solo_retiro and v_entrega.tipo <> 'retiro' then
    raise exception '«%» solo está disponible para retiro', v_pago.nombre using errcode = '22023';
  end if;
  if v_entrega.tipo = 'envio' then
    if nullif(p ->> 'direccion_id', '') is not null and v_uid is not null then
      select jsonb_build_object('destinatario', d.destinatario, 'telefono', d.telefono, 'calle', d.calle, 'numero', d.numero,
                                'piso_depto', d.piso_depto, 'ciudad', d.ciudad, 'provincia', d.provincia,
                                'codigo_postal', d.codigo_postal, 'referencias', d.referencias)
        into v_dir
      from public.direcciones d join public.clientes c on c.id = d.cliente_id
      where d.id = (p ->> 'direccion_id')::uuid and c.usuario_id = v_uid;
    else
      v_dir := p -> 'direccion';
    end if;
    if v_dir is null
       or coalesce(length(trim(v_dir ->> 'calle')), 0) < 2 or coalesce(length(trim(v_dir ->> 'calle')), 0) > 120
       or coalesce(length(trim(v_dir ->> 'numero')), 0) < 1 or coalesce(length(trim(v_dir ->> 'numero')), 0) > 10
       or coalesce(length(trim(v_dir ->> 'ciudad')), 0) < 2 or coalesce(length(trim(v_dir ->> 'ciudad')), 0) > 80
       or coalesce(length(trim(v_dir ->> 'provincia')), 0) < 2 or coalesce(length(trim(v_dir ->> 'provincia')), 0) > 80
       or coalesce(trim(v_dir ->> 'codigo_postal'), '') !~ '^[A-Za-z0-9 ]{4,10}$'
       or coalesce(length(v_dir ->> 'piso_depto'), 0) > 20 or coalesce(length(v_dir ->> 'referencias'), 0) > 300 then
      raise exception 'Completá la dirección de entrega (calle, número, ciudad, provincia y código postal)' using errcode = '22023';
    end if;
    v_dir := jsonb_build_object(
      'destinatario', coalesce(nullif(trim(v_dir ->> 'destinatario'), ''), v_nombre || coalesce(' ' || v_apellido, '')),
      'telefono', coalesce(nullif(trim(v_dir ->> 'telefono'), ''), v_tel),
      'calle', trim(v_dir ->> 'calle'), 'numero', trim(v_dir ->> 'numero'),
      'piso_depto', nullif(trim(v_dir ->> 'piso_depto'), ''), 'ciudad', trim(v_dir ->> 'ciudad'),
      'provincia', trim(v_dir ->> 'provincia'), 'codigo_postal', upper(trim(v_dir ->> 'codigo_postal')),
      'referencias', nullif(trim(v_dir ->> 'referencias'), ''));
  end if;

  -- Carrito: se bloquean las variantes en orden fijo (evita bloqueos cruzados)
  v_carrito := public._carrito_id(p_token, false);
  if v_carrito is null or not exists (select 1 from public.carrito_items where carrito_id = v_carrito) then
    raise exception 'Tu carrito está vacío' using errcode = '22023';
  end if;
  select cupon_codigo into v_codigo from public.carritos where id = v_carrito;

  for v_item in
    select ci.id, ci.variante_id, ci.cantidad, ci.personalizacion,
           va.nombre as variante, va.sku, va.stock, va.activa, va.imagen_id,
           pr.id as producto_id, pr.nombre as producto, pr.estado, pr.modo_stock, pr.personalizacion_obligatoria,
           (select count(*) from public.variantes v2 where v2.producto_id = pr.id and v2.activa) as n_variantes
    from public.carrito_items ci
    join public.variantes va on va.id = ci.variante_id
    join public.productos pr on pr.id = va.producto_id
    where ci.carrito_id = v_carrito
    order by ci.variante_id, ci.creado
    for update of va
  loop
    if v_item.estado <> 'publicado' or not v_item.activa then
      raise exception '«%» ya no está disponible. Quitalo del carrito para continuar.', v_item.producto using errcode = '23514';
    end if;
    if v_item.personalizacion_obligatoria and v_item.personalizacion = '' then
      raise exception 'Falta la personalización de «%»', v_item.producto using errcode = '22023';
    end if;
    v_libre := greatest(v_item.stock - coalesce((v_usado ->> v_item.variante_id::text)::int, 0), 0);
    if v_item.modo_stock = 'inmediato' then
      if v_item.cantidad > v_libre then
        raise exception 'Solo quedan % unidades de «%». Ajustá la cantidad para continuar.', v_libre, v_item.producto using errcode = '23514';
      end if;
      v_descontar := v_item.cantidad;
    elsif v_item.modo_stock = 'mixto' then
      v_descontar := least(v_item.cantidad, v_libre);
    else
      v_descontar := 0;
    end if;
    v_usado := v_usado || jsonb_build_object(v_item.variante_id::text,
                 coalesce((v_usado ->> v_item.variante_id::text)::int, 0) + v_descontar);

    select v_lineas || jsonb_build_array(jsonb_build_object(
             'variante_id', v_item.variante_id, 'producto_id', v_item.producto_id,
             'producto', v_item.producto, 'variante', case when v_item.n_variantes > 1 then v_item.variante end,
             'sku', v_item.sku, 'cantidad', v_item.cantidad, 'descontar', v_descontar,
             'a_fabricar', v_item.cantidad - v_descontar,
             'personalizacion', nullif(v_item.personalizacion, ''),
             'precio_lista', pv.precio_lista, 'precio', pv.precio_final, 'promocion', pv.promocion_nombre,
             'subtotal', round(pv.precio_final * v_item.cantidad, 2),
             'imagen', coalesce((select i.url from public.producto_imagenes i where i.id = v_item.imagen_id),
                                (select i.url from public.producto_imagenes i where i.producto_id = v_item.producto_id
                                 order by i.principal desc, i.orden limit 1)))),
           v_subtotal + round(pv.precio_final * v_item.cantidad, 2)
      into v_lineas, v_subtotal
    from public.precio_variante(v_item.variante_id) pv;
  end loop;

  select pedido_minimo into v_minimo from public.configuracion where id = 1;
  if coalesce(v_minimo, 0) > 0 and v_subtotal < v_minimo then
    raise exception 'El pedido mínimo es de $%', to_char(v_minimo, 'FM999G999G990') using errcode = '23514';
  end if;

  -- Cupón
  if v_codigo is not null then
    v_cupon := public._evaluar_cupon(v_codigo, v_subtotal, v_email);
    if not (v_cupon ->> 'valido')::boolean then
      raise exception 'Cupón %: %', v_codigo, v_cupon ->> 'mensaje' using errcode = '23514';
    end if;
    v_desc := (v_cupon ->> 'descuento')::numeric;
    update public.cupones set usos = usos + 1
    where id = (v_cupon ->> 'id')::uuid and (usos_maximos is null or usos < usos_maximos);
    if not found then
      raise exception 'El cupón % ya se agotó', v_codigo using errcode = '23514';
    end if;
  end if;

  -- Envío, recargo o descuento del medio de pago, total
  if v_entrega.tipo = 'envio' then
    v_envio := v_entrega.costo;
    if (v_entrega.gratis_desde is not null and v_subtotal - v_desc >= v_entrega.gratis_desde)
       or coalesce((v_cupon ->> 'envio_gratis')::boolean, false) then
      v_envio := 0;
    end if;
  end if;
  v_recargo := round((v_subtotal - v_desc) * v_pago.recargo_porcentaje / 100, 2);
  v_total := greatest(v_subtotal - v_desc + v_recargo + v_envio, 0);

  -- Cliente
  if v_uid is not null then
    v_cliente := public._vincular_cliente(v_uid);
  end if;
  if v_cliente is null then
    select id into v_cliente from public.clientes where lower(email) = v_email;
  end if;
  if v_cliente is null then
    insert into public.clientes (email, nombre, apellido, telefono, documento, acepta_novedades)
    values (v_email, v_nombre, v_apellido, v_tel, v_doc, coalesce((p ->> 'acepta_novedades')::boolean, false))
    returning id into v_cliente;
  end if;
  if coalesce((p ->> 'acepta_novedades')::boolean, false) then
    insert into public.suscriptores (email, origen) values (v_email, 'checkout') on conflict do nothing;
  end if;

  v_estado := case when v_pago.requiere_pago_previo then 'esperando_pago' else 'pendiente' end;

  insert into public.pedidos (cliente_id, usuario_id, estado, metodo_pago, metodo_pago_nombre, metodo_entrega,
    metodo_entrega_nombre, tipo_entrega, nombre, apellido, email, telefono, documento, direccion,
    subtotal, descuento, recargo, costo_envio, total, cupon_codigo, notas_cliente)
  values (v_cliente, v_uid, v_estado, v_pago.codigo, v_pago.nombre, v_entrega.codigo, v_entrega.nombre, v_entrega.tipo,
    v_nombre, v_apellido, v_email, v_tel, v_doc, v_dir, v_subtotal, v_desc, v_recargo, v_envio, v_total,
    case when v_cupon is not null then v_cupon ->> 'codigo' end, v_notas)
  returning id, numero, token_seguimiento into v_pedido, v_numero, v_token;

  for v_l in select * from jsonb_array_elements(v_lineas) loop
    insert into public.pedido_items (pedido_id, producto_id, variante_id, producto_nombre, variante_nombre, sku, imagen_url,
      precio_lista, precio_unitario, cantidad, cantidad_a_fabricar, subtotal, personalizacion, promocion_nombre)
    values (v_pedido, (v_l ->> 'producto_id')::uuid, (v_l ->> 'variante_id')::uuid, v_l ->> 'producto', v_l ->> 'variante',
      v_l ->> 'sku', v_l ->> 'imagen', (v_l ->> 'precio_lista')::numeric, (v_l ->> 'precio')::numeric,
      (v_l ->> 'cantidad')::int, (v_l ->> 'a_fabricar')::int, (v_l ->> 'subtotal')::numeric,
      v_l ->> 'personalizacion', v_l ->> 'promocion');
    if (v_l ->> 'descontar')::int > 0 then
      perform public._mover_stock((v_l ->> 'variante_id')::uuid, -((v_l ->> 'descontar')::int), 'venta',
                                  'Pedido #' || v_numero, v_pedido);
    end if;
    update public.productos set ventas = ventas + (v_l ->> 'cantidad')::int where id = (v_l ->> 'producto_id')::uuid;
  end loop;

  insert into public.pagos (pedido_id, metodo, proveedor, monto) values (v_pedido, v_pago.codigo, v_pago.proveedor, v_total);
  insert into public.envios (pedido_id, tipo, costo, direccion) values (v_pedido, v_entrega.tipo, v_envio, v_dir);
  insert into public.pedido_historial (pedido_id, estado_anterior, estado_nuevo, nota, usuario_id)
  values (v_pedido, null, v_estado, 'Pedido recibido', v_uid);

  delete from public.carrito_items where carrito_id = v_carrito;
  update public.carritos set cupon_codigo = null, actualizado = now() where id = v_carrito;

  return jsonb_build_object('id', v_pedido, 'numero', v_numero, 'token', v_token, 'total', v_total,
                            'estado', v_estado, 'email', v_email);
end $$;

-- ---------------------------------------------------------------------
-- Estados del pedido
-- ---------------------------------------------------------------------
create or replace function public.transiciones_pedido(p_estado text, p_tipo_entrega text)
returns text[] language sql immutable
set search_path = ''
as $$
  select case p_estado
    when 'pendiente'          then array['esperando_pago', 'pago_confirmado', 'en_preparacion', 'cancelado']
    when 'esperando_pago'     then array['pago_confirmado', 'cancelado']
    when 'pago_confirmado'    then array['en_preparacion'] ||
                                   case when p_tipo_entrega = 'retiro' then array['listo_para_retirar'] else array['enviado'] end ||
                                   array['cancelado']
    when 'en_preparacion'     then case when p_tipo_entrega = 'retiro' then array['listo_para_retirar'] else array['enviado'] end ||
                                   array['cancelado']
    when 'listo_para_retirar' then array['entregado', 'cancelado']
    when 'enviado'            then array['entregado']
    else array[]::text[] end
$$;

create or replace function public.cambiar_estado_pedido(p_pedido uuid, p_estado text, p_nota text default null)
returns jsonb language plpgsql security definer
set search_path = ''
as $$
declare
  v public.pedidos;
  v_item record;
  v_devolver int;
begin
  if not public.tiene_permiso('pedidos.gestionar') then
    raise exception 'No tenés permiso para gestionar pedidos' using errcode = '42501';
  end if;
  select * into v from public.pedidos where id = p_pedido for update;
  if not found then
    raise exception 'El pedido no existe' using errcode = 'P0002';
  end if;
  if not (p_estado = any (public.transiciones_pedido(v.estado, v.tipo_entrega))) then
    raise exception 'No se puede pasar de «%» a «%»', v.estado, p_estado using errcode = '23514';
  end if;
  if p_estado = 'cancelado' and nullif(trim(p_nota), '') is null then
    raise exception 'Indicá el motivo de la cancelación' using errcode = '22023';
  end if;

  if p_estado = 'cancelado' then
    for v_item in select * from public.pedido_items where pedido_id = p_pedido and variante_id is not null loop
      v_devolver := v_item.cantidad - v_item.cantidad_a_fabricar;
      if v_devolver > 0 then
        perform public._mover_stock(v_item.variante_id, v_devolver, 'devolucion', 'Cancelación del pedido #' || v.numero, p_pedido);
      end if;
      update public.productos set ventas = greatest(ventas - v_item.cantidad, 0) where id = v_item.producto_id;
    end loop;
    if v.cupon_codigo is not null then
      update public.cupones set usos = greatest(usos - 1, 0) where codigo = v.cupon_codigo;
    end if;
    update public.pagos set estado = 'cancelado' where pedido_id = p_pedido and estado = 'pendiente';
  elsif p_estado = 'pago_confirmado' then
    update public.pedidos set estado_pago = 'aprobado' where id = p_pedido;
    update public.pagos set estado = 'aprobado', confirmado_por = auth.uid(), confirmado_en = now()
    where pedido_id = p_pedido and estado = 'pendiente';
  elsif p_estado = 'enviado' then
    update public.envios set despachado_en = now() where pedido_id = p_pedido;
  elsif p_estado = 'entregado' then
    update public.envios set entregado_en = now(), despachado_en = coalesce(despachado_en, now()) where pedido_id = p_pedido;
    -- Pago contra entrega: se cobra al entregar
    if v.estado_pago = 'pendiente' then
      update public.pedidos set estado_pago = 'aprobado' where id = p_pedido;
      update public.pagos set estado = 'aprobado', confirmado_por = auth.uid(), confirmado_en = now()
      where pedido_id = p_pedido and estado = 'pendiente';
    end if;
  end if;

  update public.pedidos set estado = p_estado where id = p_pedido;
  insert into public.pedido_historial (pedido_id, estado_anterior, estado_nuevo, nota, usuario_id)
  values (p_pedido, v.estado, p_estado, nullif(left(trim(p_nota), 1000), ''), auth.uid());
  return jsonb_build_object('id', p_pedido, 'estado', p_estado);
end $$;

-- ---------------------------------------------------------------------
-- Lo que ve el cliente de sus pedidos (sin notas internas)
-- ---------------------------------------------------------------------
create or replace function public._pedido_cliente_json(p_pedido uuid)
returns jsonb language sql stable security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', pe.id, 'numero', pe.numero, 'token', pe.token_seguimiento, 'estado', pe.estado, 'estado_pago', pe.estado_pago,
    'creado', pe.creado, 'nombre', pe.nombre, 'apellido', pe.apellido, 'email', pe.email, 'telefono', pe.telefono,
    'metodo_pago', pe.metodo_pago_nombre, 'metodo_entrega', pe.metodo_entrega_nombre, 'tipo_entrega', pe.tipo_entrega,
    'direccion', pe.direccion, 'subtotal', pe.subtotal, 'descuento', pe.descuento, 'recargo', pe.recargo,
    'costo_envio', pe.costo_envio, 'total', pe.total, 'cupon', pe.cupon_codigo, 'notas', pe.notas_cliente,
    'instrucciones_pago', mp.instrucciones, 'direccion_retiro', me.direccion_retiro, 'tiempo_estimado', me.tiempo_estimado,
    'envio', (select jsonb_build_object('transportista', e.transportista, 'codigo', e.codigo_seguimiento,
                                        'url', e.url_seguimiento, 'despachado_en', e.despachado_en, 'entregado_en', e.entregado_en)
              from public.envios e where e.pedido_id = pe.id),
    'items', (select coalesce(jsonb_agg(jsonb_build_object('producto', i.producto_nombre, 'variante', i.variante_nombre,
                'imagen', i.imagen_url, 'precio_unitario', i.precio_unitario, 'precio_lista', i.precio_lista,
                'cantidad', i.cantidad, 'subtotal', i.subtotal, 'personalizacion', i.personalizacion,
                'a_fabricar', i.cantidad_a_fabricar,
                'slug', (select pr.slug from public.productos pr where pr.id = i.producto_id and pr.estado = 'publicado'))
              order by i.producto_nombre), '[]') from public.pedido_items i where i.pedido_id = pe.id),
    'historial', (select coalesce(jsonb_agg(jsonb_build_object('estado', h.estado_nuevo, 'fecha', h.creado) order by h.creado), '[]')
                  from public.pedido_historial h where h.pedido_id = pe.id)
  )
  from public.pedidos pe
  join public.metodos_pago mp on mp.codigo = pe.metodo_pago
  join public.metodos_entrega me on me.codigo = pe.metodo_entrega
  where pe.id = p_pedido
$$;

-- Seguimiento con el enlace del email (invitados y clientes)
create or replace function public.pedido_por_token(p_token uuid)
returns jsonb language sql stable security definer
set search_path = ''
as $$
  select public._pedido_cliente_json(id) from public.pedidos where token_seguimiento = p_token
$$;

create or replace function public.mis_pedidos()
returns jsonb language sql stable security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', pe.id, 'numero', pe.numero, 'token', pe.token_seguimiento,
           'estado', pe.estado, 'creado', pe.creado, 'total', pe.total,
           'cantidad', (select coalesce(sum(cantidad), 0) from public.pedido_items i where i.pedido_id = pe.id),
           'imagen', (select i.imagen_url from public.pedido_items i where i.pedido_id = pe.id and i.imagen_url is not null limit 1))
         order by pe.creado desc), '[]'::jsonb)
  from public.pedidos pe join public.clientes c on c.id = pe.cliente_id
  where auth.uid() is not null and c.usuario_id = auth.uid()
$$;

create or replace function public.mi_pedido(p_pedido uuid)
returns jsonb language sql stable security definer
set search_path = ''
as $$
  select public._pedido_cliente_json(pe.id)
  from public.pedidos pe join public.clientes c on c.id = pe.cliente_id
  where pe.id = p_pedido and auth.uid() is not null and c.usuario_id = auth.uid()
$$;

create or replace function public.mi_cuenta()
returns jsonb language plpgsql security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_cliente uuid;
begin
  if v_uid is null then return null; end if;
  v_cliente := public._vincular_cliente(v_uid);
  return (
    select jsonb_build_object(
      'id', p.id, 'email', p.email, 'nombre', p.nombre, 'apellido', p.apellido, 'telefono', p.telefono, 'rol', p.rol,
      'documento', c.documento, 'acepta_novedades', coalesce(c.acepta_novedades, false),
      'direcciones', coalesce((select jsonb_agg(to_jsonb(d) - 'cliente_id' order by d.predeterminada desc, d.creado)
                               from public.direcciones d where d.cliente_id = v_cliente), '[]'::jsonb))
    from public.perfiles p left join public.clientes c on c.id = v_cliente
    where p.id = v_uid);
end $$;

create or replace function public.actualizar_mi_cuenta(p jsonb)
returns void language plpgsql security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_nombre text := nullif(trim(p ->> 'nombre'), '');
  v_apellido text := nullif(trim(p ->> 'apellido'), '');
  v_tel text := nullif(trim(p ->> 'telefono'), '');
  v_doc text := nullif(trim(p ->> 'documento'), '');
begin
  if v_uid is null then
    raise exception 'Iniciá sesión' using errcode = '42501';
  end if;
  if v_nombre is null or length(v_nombre) > 80 or coalesce(length(v_apellido), 0) > 80 then
    raise exception 'Revisá nombre y apellido' using errcode = '22023';
  end if;
  if v_tel is not null and v_tel !~ '^[0-9 +()-]{6,25}$' then
    raise exception 'Ingresá un teléfono válido' using errcode = '22023';
  end if;
  if v_doc is not null and v_doc !~ '^[0-9A-Za-z.-]{6,20}$' then
    raise exception 'El documento no es válido' using errcode = '22023';
  end if;
  update public.perfiles set nombre = v_nombre, apellido = v_apellido, telefono = v_tel where id = v_uid;
  perform public._vincular_cliente(v_uid);
  update public.clientes set nombre = v_nombre, apellido = v_apellido, telefono = v_tel, documento = v_doc,
         acepta_novedades = coalesce((p ->> 'acepta_novedades')::boolean, acepta_novedades)
  where usuario_id = v_uid;
end $$;

-- Las direcciones se crean desde la cuenta; esto asegura la ficha de cliente y una sola predeterminada
create or replace function public.guardar_direccion(p jsonb)
returns uuid language plpgsql security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_cliente uuid;
  v_id uuid := nullif(p ->> 'id', '')::uuid;
  v_pred boolean := coalesce((p ->> 'predeterminada')::boolean, false);
begin
  if v_uid is null then
    raise exception 'Iniciá sesión' using errcode = '42501';
  end if;
  v_cliente := public._vincular_cliente(v_uid);
  if v_cliente is null then
    raise exception 'Verificá tu email para guardar direcciones' using errcode = '42501';
  end if;
  if not exists (select 1 from public.direcciones where cliente_id = v_cliente) then v_pred := true; end if;
  if v_id is null then
    insert into public.direcciones (cliente_id, alias, destinatario, telefono, calle, numero, piso_depto, ciudad,
                                    provincia, codigo_postal, referencias, predeterminada)
    values (v_cliente, nullif(trim(p ->> 'alias'), ''), trim(p ->> 'destinatario'), nullif(trim(p ->> 'telefono'), ''),
            trim(p ->> 'calle'), trim(p ->> 'numero'), nullif(trim(p ->> 'piso_depto'), ''), trim(p ->> 'ciudad'),
            trim(p ->> 'provincia'), upper(trim(p ->> 'codigo_postal')), nullif(trim(p ->> 'referencias'), ''), v_pred)
    returning id into v_id;
  else
    update public.direcciones set alias = nullif(trim(p ->> 'alias'), ''), destinatario = trim(p ->> 'destinatario'),
      telefono = nullif(trim(p ->> 'telefono'), ''), calle = trim(p ->> 'calle'), numero = trim(p ->> 'numero'),
      piso_depto = nullif(trim(p ->> 'piso_depto'), ''), ciudad = trim(p ->> 'ciudad'), provincia = trim(p ->> 'provincia'),
      codigo_postal = upper(trim(p ->> 'codigo_postal')), referencias = nullif(trim(p ->> 'referencias'), ''),
      predeterminada = v_pred or predeterminada
    where id = v_id and cliente_id = v_cliente;
    if not found then
      raise exception 'La dirección no existe' using errcode = 'P0002';
    end if;
  end if;
  if v_pred then
    update public.direcciones set predeterminada = (id = v_id) where cliente_id = v_cliente;
  end if;
  return v_id;
end $$;

-- ---------------------------------------------------------------------
-- Vistas del panel (security_invoker: respetan la RLS de quien consulta)
-- ---------------------------------------------------------------------
create or replace view public.v_clientes with (security_invoker = true) as
select c.id, c.usuario_id, c.email, c.nombre, c.apellido, c.telefono, c.documento, c.notas_internas,
       c.acepta_novedades, c.creado, (c.usuario_id is not null) as registrado,
       count(pe.id) filter (where pe.estado <> 'cancelado') as pedidos,
       coalesce(sum(pe.total) filter (where pe.estado in ('pago_confirmado', 'en_preparacion', 'listo_para_retirar',
                                                          'enviado', 'entregado')), 0) as total_comprado,
       max(pe.creado) as ultimo_pedido,
       public.normalizar_busqueda(c.nombre || ' ' || coalesce(c.apellido, '') || ' ' || c.email || ' ' || coalesce(c.telefono, '')) as busqueda
from public.clientes c left join public.pedidos pe on pe.cliente_id = c.id
group by c.id;

-- ---------------------------------------------------------------------
-- Resumen del panel
-- ---------------------------------------------------------------------
create or replace function public.dashboard_resumen()
returns jsonb language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_tz text;
  v_hoy date;
  v_ventas boolean := public.tiene_permiso('reportes.ver');
  v_res jsonb;
  c_confirmados constant text[] := array['pago_confirmado', 'en_preparacion', 'listo_para_retirar', 'enviado', 'entregado'];
begin
  if not public.tiene_permiso('panel.ver') then
    raise exception 'No tenés acceso al panel' using errcode = '42501';
  end if;
  select coalesce(zona_horaria, 'America/Argentina/Buenos_Aires') into v_tz from public.configuracion where id = 1;
  v_tz := coalesce(v_tz, 'America/Argentina/Buenos_Aires');
  v_hoy := (now() at time zone v_tz)::date;

  select jsonb_build_object(
    'pedidos_total', (select count(*) from public.pedidos where estado <> 'cancelado'),
    'pedidos_por_estado', (select coalesce(jsonb_object_agg(estado, n), '{}') from
                             (select estado, count(*) n from public.pedidos group by estado) x),
    'pedidos_pendientes', (select count(*) from public.pedidos where estado in ('pendiente', 'esperando_pago')),
    'pedidos_para_preparar', (select count(*) from public.pedidos where estado in ('pago_confirmado', 'en_preparacion')),
    'productos_activos', (select count(*) from public.productos where estado = 'publicado'),
    'productos_sin_stock', (select count(*) from public.productos pr where pr.estado = 'publicado' and pr.modo_stock = 'inmediato'
                              and coalesce((select sum(stock) from public.variantes v where v.producto_id = pr.id and v.activa), 0) = 0),
    'variantes_stock_bajo', (select count(*) from public.variantes v join public.productos pr on pr.id = v.producto_id
                               where v.activa and pr.estado = 'publicado' and pr.modo_stock <> 'bajo_pedido'
                                 and v.stock <= v.stock_minimo),
    'clientes_registrados', (select count(*) from public.clientes where usuario_id is not null),
    'clientes_total', (select count(*) from public.clientes),
    'mensajes_sin_leer', (select count(*) from public.mensajes_contacto where not leido),
    'mas_vendidos', (select coalesce(jsonb_agg(x order by x.unidades desc), '[]') from (
                       select i.producto_nombre as nombre, i.producto_id, sum(i.cantidad)::int as unidades,
                              sum(i.subtotal) as importe
                       from public.pedido_items i join public.pedidos pe on pe.id = i.pedido_id
                       where pe.estado <> 'cancelado' and pe.creado > now() - interval '90 days'
                       group by i.producto_nombre, i.producto_id order by 3 desc limit 5) x),
    'ultimos_pedidos', (select coalesce(jsonb_agg(x order by x.creado desc), '[]') from (
                          select id, numero, nombre, apellido, estado, total, creado from public.pedidos
                          order by creado desc limit 6) x),
    'ventas', case when v_ventas then jsonb_build_object(
       'total', (select coalesce(sum(total), 0) from public.pedidos where estado = any (c_confirmados)),
       'hoy', (select coalesce(sum(total), 0) from public.pedidos
               where estado = any (c_confirmados) and (creado at time zone v_tz)::date = v_hoy),
       'mes', (select coalesce(sum(total), 0) from public.pedidos
               where estado = any (c_confirmados) and date_trunc('month', creado at time zone v_tz) = date_trunc('month', v_hoy::timestamp)),
       'pedidos_mes', (select count(*) from public.pedidos
               where estado = any (c_confirmados) and date_trunc('month', creado at time zone v_tz) = date_trunc('month', v_hoy::timestamp)),
       'ticket_promedio', (select coalesce(round(avg(total), 2), 0) from public.pedidos where estado = any (c_confirmados)),
       'serie', (select jsonb_agg(jsonb_build_object('fecha', d::date, 'total', coalesce(t.total, 0), 'pedidos', coalesce(t.n, 0)) order by d)
                 from generate_series(v_hoy - 29, v_hoy, interval '1 day') d
                 left join (select (creado at time zone v_tz)::date as dia, sum(total) as total, count(*) as n
                            from public.pedidos where estado = any (c_confirmados)
                              and creado > now() - interval '31 days' group by 1) t on t.dia = d::date)
     ) end
  ) into v_res;
  return v_res;
end $$;

select public.auditar_tabla('public.clientes');
select public.auditar_tabla('public.metodos_pago');
select public.auditar_tabla('public.metodos_entrega');
select public.auditar_tabla('public.cupones');
