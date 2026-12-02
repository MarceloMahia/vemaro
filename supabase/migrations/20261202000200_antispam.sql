-- =====================================================================
-- 08 · Antispam en el formulario de contacto
--
-- El límite era solo por email (5 por hora): un bot que cambia de email en cada envío lo
-- esquivaba. Se suma un tope general (30 mensajes cada 10 minutos entre todos), como ya tenía
-- la suscripción al newsletter. El resto de la función queda igual.
-- =====================================================================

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
  if (select count(*) from public.mensajes_contacto where creado > now() - interval '10 minutes') >= 30 then
    raise exception 'Estamos recibiendo muchos mensajes. Probá en unos minutos o escribinos por WhatsApp.' using errcode = '54000';
  end if;
  if (select count(*) from public.mensajes_contacto where lower(email) = v_email and creado > now() - interval '1 hour') >= 5 then
    raise exception 'Ya recibimos varios mensajes tuyos. Te respondemos pronto.' using errcode = '54000';
  end if;
  insert into public.mensajes_contacto (nombre, email, telefono, asunto, mensaje)
  values (trim(p ->> 'nombre'), v_email, nullif(left(trim(p ->> 'telefono'), 30), ''),
          nullif(left(trim(p ->> 'asunto'), 120), ''), trim(p ->> 'mensaje'));
end $$;
