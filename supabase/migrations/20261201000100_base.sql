-- =====================================================================
-- 01 · Base: extensiones, utilidades, roles, permisos, perfiles y auditoría
--
-- Reglas generales del esquema (ver docs/03-modelo-de-datos.md):
--   * Montos numeric(12,2); nunca float.
--   * Los textos que vienen del navegador tienen límite de largo en la base.
--   * La seguridad vive acá: RLS en todas las tablas + funciones security definer
--     con search_path vacío para las operaciones con reglas.
-- =====================================================================

create extension if not exists unaccent with schema extensions;
create extension if not exists pg_trgm with schema extensions;

-- ---------------------------------------------------------------------
-- Utilidades
-- ---------------------------------------------------------------------

-- unaccent() no es immutable; este envoltorio sí, para usarlo en índices y slugs.
create or replace function public.f_unaccent(texto text)
returns text language sql immutable parallel safe strict
set search_path = ''
as $$ select extensions.unaccent('extensions.unaccent'::regdictionary, texto) $$;

create or replace function public.slugificar(texto text)
returns text language sql immutable parallel safe
set search_path = ''
as $$
  select left(trim(both '-' from regexp_replace(lower(public.f_unaccent(coalesce(texto, ''))), '[^a-z0-9]+', '-', 'g')), 80)
$$;

create or replace function public.normalizar_busqueda(texto text)
returns text language sql immutable parallel safe
set search_path = ''
as $$ select lower(public.f_unaccent(coalesce(texto, ''))) $$;

create or replace function public.tg_actualizado()
returns trigger language plpgsql
set search_path = ''
as $$
begin
  new.actualizado := now();
  return new;
end $$;

-- ---------------------------------------------------------------------
-- Roles y permisos (D-04)
-- ---------------------------------------------------------------------

create table if not exists public.roles (
  codigo       text primary key check (codigo ~ '^[a-z][a-z0-9_]{1,30}$'),
  nombre       text not null check (length(trim(nombre)) between 2 and 60),
  descripcion  text check (length(descripcion) <= 300),
  es_sistema   boolean not null default false,
  creado       timestamptz not null default now()
);

create table if not exists public.permisos (
  codigo       text primary key,
  nombre       text not null,
  grupo        text not null,
  descripcion  text,
  orden        int not null default 0
);

create table if not exists public.rol_permisos (
  rol      text not null references public.roles(codigo) on delete cascade on update cascade,
  permiso  text not null references public.permisos(codigo) on delete cascade,
  primary key (rol, permiso)
);

insert into public.roles (codigo, nombre, descripcion, es_sistema) values
  ('admin',   'Administrador',     'Acceso completo al sistema.', true),
  ('gestor',  'Gestor de tienda',  'Productos, categorías, pedidos y stock.', true),
  ('cliente', 'Cliente',           'Su perfil, carrito e historial de compras.', true)
on conflict (codigo) do nothing;

insert into public.permisos (codigo, nombre, grupo, descripcion, orden) values
  ('panel.ver',               'Entrar al panel',                 'General',   'Acceso al panel y al resumen operativo.', 10),
  ('reportes.ver',            'Ver ventas y reportes',           'General',   'Montos de ventas y gráficos del resumen.', 20),
  ('productos.gestionar',     'Gestionar productos',             'Catálogo',  'Productos, variantes, atributos e imágenes.', 30),
  ('categorias.gestionar',    'Gestionar categorías',            'Catálogo',  'Categorías y subcategorías.', 40),
  ('inventario.gestionar',    'Gestionar inventario',            'Catálogo',  'Ingresos, egresos y ajustes de stock.', 50),
  ('pedidos.gestionar',       'Gestionar pedidos',               'Ventas',    'Estados, pagos y envíos de los pedidos.', 60),
  ('clientes.ver',            'Ver clientes',                    'Ventas',    'Clientes, mensajes de contacto y suscriptores.', 70),
  ('clientes.gestionar',      'Editar clientes',                 'Ventas',    'Datos y observaciones internas de clientes.', 80),
  ('promociones.gestionar',   'Gestionar promociones',           'Ventas',    'Promociones automáticas y cupones.', 90),
  ('contenido.gestionar',     'Gestionar contenido',             'Sitio',     'Banners, textos, galería, testimonios, preguntas y políticas.', 100),
  ('configuracion.gestionar', 'Gestionar configuración',         'Sitio',     'Datos del negocio, marca, pagos y entregas.', 110),
  ('usuarios.gestionar',      'Gestionar usuarios y permisos',   'Sistema',   'Roles, permisos y cuentas del equipo.', 120),
  ('auditoria.ver',           'Ver auditoría',                   'Sistema',   'Historial de cambios administrativos.', 130)
on conflict (codigo) do update set nombre = excluded.nombre, grupo = excluded.grupo,
  descripcion = excluded.descripcion, orden = excluded.orden;

-- El admin tiene todos los permisos siempre (tiene_permiso lo resuelve); igual se listan para el panel.
insert into public.rol_permisos (rol, permiso)
select 'admin', codigo from public.permisos
on conflict do nothing;

insert into public.rol_permisos (rol, permiso) values
  ('gestor', 'panel.ver'), ('gestor', 'productos.gestionar'), ('gestor', 'categorias.gestionar'),
  ('gestor', 'inventario.gestionar'), ('gestor', 'pedidos.gestionar'), ('gestor', 'clientes.ver')
on conflict do nothing;

-- ---------------------------------------------------------------------
-- Perfiles: una fila por cuenta de Supabase Auth
-- ---------------------------------------------------------------------

create table if not exists public.perfiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  email        text not null,
  nombre       text check (length(nombre) <= 80),
  apellido     text check (length(apellido) <= 80),
  telefono     text check (length(telefono) <= 30),
  rol          text not null default 'cliente' references public.roles(codigo) on update cascade,
  activo       boolean not null default true,
  creado       timestamptz not null default now(),
  actualizado  timestamptz not null default now()
);
create index if not exists perfiles_rol_idx on public.perfiles (rol);

drop trigger if exists perfiles_actualizado on public.perfiles;
create trigger perfiles_actualizado before update on public.perfiles
  for each row execute function public.tg_actualizado();

-- ¿La sesión actual tiene este permiso? (se usa en todas las políticas RLS)
create or replace function public.tiene_permiso(p_permiso text)
returns boolean language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.perfiles p
    where p.id = auth.uid() and p.activo
      and (p.rol = 'admin'
           or exists (select 1 from public.rol_permisos rp where rp.rol = p.rol and rp.permiso = p_permiso))
  )
$$;

create or replace function public.mis_permisos()
returns text[] language sql stable security definer
set search_path = ''
as $$
  select coalesce(array_agg(distinct x.codigo order by x.codigo), '{}')
  from (
    select pe.codigo from public.perfiles p cross join public.permisos pe
    where p.id = auth.uid() and p.activo and p.rol = 'admin'
    union
    select rp.permiso from public.perfiles p join public.rol_permisos rp on rp.rol = p.rol
    where p.id = auth.uid() and p.activo
  ) x
$$;

-- Asignar rol a una cuenta (solo usuarios.gestionar). Nunca deja el sistema sin administradores.
create or replace function public.asignar_rol(p_usuario uuid, p_rol text, p_activo boolean default true)
returns void language plpgsql security definer
set search_path = ''
as $$
declare
  v_actual record;
begin
  if not public.tiene_permiso('usuarios.gestionar') then
    raise exception 'No tenés permiso para gestionar usuarios' using errcode = '42501';
  end if;
  if not exists (select 1 from public.roles where codigo = p_rol) then
    raise exception 'El rol % no existe', p_rol using errcode = '22023';
  end if;
  select rol, activo into v_actual from public.perfiles where id = p_usuario for update;
  if not found then
    raise exception 'La cuenta no existe' using errcode = 'P0002';
  end if;
  if v_actual.rol = 'admin' and v_actual.activo and (p_rol <> 'admin' or not p_activo)
     and (select count(*) from public.perfiles where rol = 'admin' and activo) <= 1 then
    raise exception 'Tiene que quedar al menos un administrador activo' using errcode = '23514';
  end if;
  if p_usuario = auth.uid() and (p_rol <> v_actual.rol or not p_activo) then
    raise exception 'No podés cambiar tu propio rol ni desactivarte' using errcode = '23514';
  end if;
  update public.perfiles set rol = p_rol, activo = p_activo where id = p_usuario;
end $$;

-- Reemplaza los permisos de un rol (el admin no se toca: siempre tiene todos)
create or replace function public.guardar_permisos_rol(p_rol text, p_permisos text[])
returns void language plpgsql security definer
set search_path = ''
as $$
begin
  if not public.tiene_permiso('usuarios.gestionar') then
    raise exception 'No tenés permiso para gestionar usuarios' using errcode = '42501';
  end if;
  if p_rol = 'admin' then
    raise exception 'El rol Administrador siempre tiene todos los permisos' using errcode = '23514';
  end if;
  if p_rol = 'cliente' and coalesce(array_length(p_permisos, 1), 0) > 0 then
    raise exception 'El rol Cliente no puede tener permisos del panel' using errcode = '23514';
  end if;
  if not exists (select 1 from public.roles where codigo = p_rol) then
    raise exception 'El rol % no existe', p_rol using errcode = '22023';
  end if;
  delete from public.rol_permisos where rol = p_rol;
  insert into public.rol_permisos (rol, permiso)
  select p_rol, x from unnest(coalesce(p_permisos, '{}')) x
  where exists (select 1 from public.permisos where codigo = x)
  on conflict do nothing;
end $$;

-- ---------------------------------------------------------------------
-- Auditoría (D-14)
-- ---------------------------------------------------------------------

create table if not exists public.auditoria (
  id            bigint generated always as identity primary key,
  tabla         text not null,
  registro_id   text,
  accion        text not null check (accion in ('INSERT', 'UPDATE', 'DELETE')),
  usuario_id    uuid,
  usuario_email text,
  antes         jsonb,
  despues       jsonb,
  creado        timestamptz not null default now()
);
create index if not exists auditoria_creado_idx on public.auditoria (creado desc);
create index if not exists auditoria_tabla_idx on public.auditoria (tabla, registro_id);

create or replace function public.tg_auditar()
returns trigger language plpgsql security definer
set search_path = ''
as $$
declare
  v_antes   jsonb;
  v_despues jsonb;
  v_a       jsonb;
  v_d       jsonb;
  v_uid     uuid := auth.uid();
  v_fila    jsonb;
  v_id      text;
begin
  if tg_op in ('UPDATE', 'DELETE') then v_antes := to_jsonb(old); end if;
  if tg_op in ('INSERT', 'UPDATE') then v_despues := to_jsonb(new); end if;
  v_fila := coalesce(v_despues, v_antes);
  v_id := coalesce(v_fila ->> 'id', v_fila ->> 'codigo', v_fila ->> 'clave', v_fila ->> 'slug',
                   v_fila ->> 'producto_id', v_fila ->> 'rol');

  if tg_op = 'UPDATE' then
    -- Solo los campos que cambiaron (sin las marcas de tiempo ni columnas derivadas)
    select jsonb_object_agg(k, v_antes -> k), jsonb_object_agg(k, v_despues -> k)
      into v_a, v_d
    from jsonb_object_keys(v_despues) k
    where k not in ('actualizado', 'busqueda', 'stock', 'ventas') and (v_antes -> k) is distinct from (v_despues -> k);
    if v_a is null then return null; end if;
    v_antes := v_a; v_despues := v_d;
  end if;

  insert into public.auditoria (tabla, registro_id, accion, usuario_id, usuario_email, antes, despues)
  values (
    tg_table_name, v_id, tg_op, v_uid,
    (select email from public.perfiles where id = v_uid),
    v_antes, v_despues
  );
  return null;
end $$;

-- Engancha la auditoría a una tabla (se llama al final de cada migración)
create or replace function public.auditar_tabla(p_tabla regclass)
returns void language plpgsql
set search_path = ''
as $$
begin
  execute format('drop trigger if exists auditoria on %s', p_tabla);
  execute format('create trigger auditoria after insert or update or delete on %s
                  for each row execute function public.tg_auditar()', p_tabla);
end $$;

select public.auditar_tabla('public.roles');
select public.auditar_tabla('public.rol_permisos');
select public.auditar_tabla('public.perfiles');
