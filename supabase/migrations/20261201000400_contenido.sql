-- =====================================================================
-- 04 · Configuración del negocio y contenido editable desde el panel
-- =====================================================================

create table if not exists public.configuracion (
  id                int primary key default 1 check (id = 1),
  nombre_comercial  text not null default 'Mi tienda' check (length(trim(nombre_comercial)) between 2 and 60),
  eslogan           text check (length(eslogan) <= 120),
  descripcion       text check (length(descripcion) <= 300),
  logo_url          text check (length(logo_url) <= 1000),
  favicon_url       text check (length(favicon_url) <= 1000),
  imagen_og_url     text check (length(imagen_og_url) <= 1000),
  color_primario    text not null default '#55664a' check (color_primario ~ '^#[0-9a-fA-F]{6}$'),
  color_secundario  text not null default '#b5653f' check (color_secundario ~ '^#[0-9a-fA-F]{6}$'),
  color_fondo       text not null default '#f7f2ea' check (color_fondo ~ '^#[0-9a-fA-F]{6}$'),
  moneda            text not null default 'ARS' check (moneda ~ '^[A-Z]{3}$'),
  locale            text not null default 'es-AR' check (locale ~ '^[a-z]{2}(-[A-Z]{2})?$'),
  zona_horaria      text not null default 'America/Argentina/Buenos_Aires',
  email             text check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  telefono          text check (length(telefono) <= 30),
  whatsapp          text check (whatsapp ~ '^[0-9]{8,15}$'),
  whatsapp_mensaje  text check (length(whatsapp_mensaje) <= 300),
  instagram         text check (instagram ~ '^[A-Za-z0-9._]{1,30}$'),
  facebook          text check (length(facebook) <= 200),
  tiktok            text check (tiktok ~ '^[A-Za-z0-9._]{1,30}$'),
  direccion         text check (length(direccion) <= 200),
  ciudad            text check (length(ciudad) <= 80),
  provincia         text check (length(provincia) <= 80),
  codigo_postal     text check (length(codigo_postal) <= 10),
  mapa_url          text check (mapa_url ~ '^https://' and length(mapa_url) <= 1000),
  horarios          text check (length(horarios) <= 300),
  pedido_minimo     numeric(12,2) not null default 0 check (pedido_minimo >= 0),
  mostrar_stock     boolean not null default true,
  palabras_clave    text check (length(palabras_clave) <= 300),
  actualizado       timestamptz not null default now()
);
drop trigger if exists configuracion_actualizado on public.configuracion;
create trigger configuracion_actualizado before update on public.configuracion
  for each row execute function public.tg_actualizado();
insert into public.configuracion (id) values (1) on conflict do nothing;

-- Bloques de texto e imagen de la portada y del sitio (clave fija, contenido libre)
create table if not exists public.bloques_contenido (
  clave         text primary key check (clave ~ '^[a-z0-9_]{2,40}$'),
  titulo        text check (length(titulo) <= 160),
  subtitulo     text check (length(subtitulo) <= 300),
  cuerpo        text check (length(cuerpo) <= 5000),
  imagen_url    text check (length(imagen_url) <= 1000),
  enlace_texto  text check (length(enlace_texto) <= 40),
  enlace_url    text check (length(enlace_url) <= 500),
  datos         jsonb not null default '{}',
  activo        boolean not null default true,
  actualizado   timestamptz not null default now()
);
drop trigger if exists bloques_actualizado on public.bloques_contenido;
create trigger bloques_actualizado before update on public.bloques_contenido
  for each row execute function public.tg_actualizado();

-- Páginas institucionales y políticas (nosotros, envíos, cambios, privacidad…)
create table if not exists public.paginas (
  slug             text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  titulo           text not null check (length(trim(titulo)) between 2 and 120),
  resumen          text check (length(resumen) <= 300),
  cuerpo           text not null default '' check (length(cuerpo) <= 30000),
  imagen_url       text check (length(imagen_url) <= 1000),
  publicada        boolean not null default true,
  en_pie           boolean not null default true,
  orden            int not null default 0,
  seo_titulo       text check (length(seo_titulo) <= 70),
  seo_descripcion  text check (length(seo_descripcion) <= 170),
  actualizado      timestamptz not null default now()
);
drop trigger if exists paginas_actualizado on public.paginas;
create trigger paginas_actualizado before update on public.paginas
  for each row execute function public.tg_actualizado();

create table if not exists public.banners (
  id            uuid primary key default gen_random_uuid(),
  titulo        text not null check (length(trim(titulo)) between 2 and 120),
  subtitulo     text check (length(subtitulo) <= 300),
  imagen_url    text not null check (length(imagen_url) <= 1000),
  imagen_movil_url text check (length(imagen_movil_url) <= 1000),
  enlace_texto  text check (length(enlace_texto) <= 40),
  enlace_url    text check (length(enlace_url) <= 500),
  orden         int not null default 0,
  activo        boolean not null default true,
  desde         timestamptz,
  hasta         timestamptz,
  creado        timestamptz not null default now()
);

create table if not exists public.galeria (
  id           uuid primary key default gen_random_uuid(),
  imagen_url   text not null check (length(imagen_url) <= 1000),
  titulo       text check (length(titulo) <= 120),
  descripcion  text check (length(descripcion) <= 300),
  orden        int not null default 0,
  activo       boolean not null default true,
  creado       timestamptz not null default now()
);

create table if not exists public.testimonios (
  id            uuid primary key default gen_random_uuid(),
  nombre        text not null check (length(trim(nombre)) between 2 and 80),
  ubicacion     text check (length(ubicacion) <= 80),
  texto         text not null check (length(trim(texto)) between 5 and 600),
  calificacion  int not null default 5 check (calificacion between 1 and 5),
  imagen_url    text check (length(imagen_url) <= 1000),
  orden         int not null default 0,
  activo        boolean not null default true,
  creado        timestamptz not null default now()
);

create table if not exists public.preguntas_frecuentes (
  id         uuid primary key default gen_random_uuid(),
  pregunta   text not null check (length(trim(pregunta)) between 5 and 200),
  respuesta  text not null check (length(trim(respuesta)) between 2 and 3000),
  grupo      text check (length(grupo) <= 40),
  orden      int not null default 0,
  activo     boolean not null default true,
  creado     timestamptz not null default now()
);

create table if not exists public.suscriptores (
  id      uuid primary key default gen_random_uuid(),
  email   text not null check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 254),
  origen  text not null default 'pie' check (origen in ('pie', 'checkout', 'cuenta', 'panel')),
  activo  boolean not null default true,
  creado  timestamptz not null default now()
);
create unique index if not exists suscriptores_email_idx on public.suscriptores (lower(email));

create table if not exists public.mensajes_contacto (
  id        uuid primary key default gen_random_uuid(),
  nombre    text not null check (length(trim(nombre)) between 2 and 80),
  email     text not null check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 254),
  telefono  text check (length(telefono) <= 30),
  asunto    text check (length(asunto) <= 120),
  mensaje   text not null check (length(trim(mensaje)) between 5 and 3000),
  leido     boolean not null default false,
  creado    timestamptz not null default now()
);
create index if not exists mensajes_creado_idx on public.mensajes_contacto (creado desc);

-- Alta pública con límites (sin exponer las tablas)
create or replace function public.suscribir_newsletter(p_email text)
returns void language plpgsql security definer
set search_path = ''
as $$
declare
  v_email text := lower(trim(p_email));
begin
  if v_email is null or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(v_email) > 254 then
    raise exception 'Ingresá un email válido' using errcode = '22023';
  end if;
  if (select count(*) from public.suscriptores where creado > now() - interval '1 minute') > 30 then
    raise exception 'Demasiadas solicitudes. Probá en un rato.' using errcode = '54000';
  end if;
  insert into public.suscriptores (email, origen) values (v_email, 'pie')
  on conflict (lower(email)) do update set activo = true;
end $$;

create or replace function public.enviar_mensaje_contacto(p jsonb)
returns void language plpgsql security definer
set search_path = ''
as $$
declare
  v_email text := lower(trim(p ->> 'email'));
begin
  if coalesce(length(trim(p ->> 'nombre')), 0) < 2 or length(trim(p ->> 'nombre')) > 80 then
    raise exception 'Ingresá tu nombre' using errcode = '22023';
  end if;
  if v_email is null or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(v_email) > 254 then
    raise exception 'Ingresá un email válido' using errcode = '22023';
  end if;
  if coalesce(length(trim(p ->> 'mensaje')), 0) < 5 or length(p ->> 'mensaje') > 3000 then
    raise exception 'Escribí tu mensaje (entre 5 y 3000 caracteres)' using errcode = '22023';
  end if;
  if (select count(*) from public.mensajes_contacto where lower(email) = v_email and creado > now() - interval '1 hour') >= 5 then
    raise exception 'Ya recibimos varios mensajes tuyos. Te respondemos pronto.' using errcode = '54000';
  end if;
  insert into public.mensajes_contacto (nombre, email, telefono, asunto, mensaje)
  values (trim(p ->> 'nombre'), v_email, nullif(left(trim(p ->> 'telefono'), 30), ''),
          nullif(left(trim(p ->> 'asunto'), 120), ''), trim(p ->> 'mensaje'));
end $$;

select public.auditar_tabla('public.configuracion');
select public.auditar_tabla('public.bloques_contenido');
select public.auditar_tabla('public.paginas');
select public.auditar_tabla('public.banners');
select public.auditar_tabla('public.galeria');
select public.auditar_tabla('public.testimonios');
select public.auditar_tabla('public.preguntas_frecuentes');
