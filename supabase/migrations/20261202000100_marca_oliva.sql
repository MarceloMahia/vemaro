-- =====================================================================
-- 07 · Marca Vemaro: paleta verde oliva, textos de la bio y cinta de frases (D-17)
--
-- Solo cambia lo que sigue con los valores de partida de la migración 06:
-- lo que el negocio ya editó desde el panel no se toca. Se puede correr más de una vez.
-- =====================================================================

-- Colores por defecto para instalaciones nuevas
alter table public.configuracion
  alter column color_primario set default '#5b6a2e',
  alter column color_secundario set default '#a3561f',
  alter column color_fondo set default '#f5f3e9';

update public.configuracion set
  color_primario = case when lower(color_primario) = '#55664a' then '#5b6a2e' else color_primario end,
  color_secundario = case when lower(color_secundario) = '#b5653f' then '#a3561f' else color_secundario end,
  color_fondo = case when lower(color_fondo) = '#f7f2ea' then '#f5f3e9' else color_fondo end,
  eslogan = case
    when eslogan is null or eslogan = 'Velas de soja y artesanías de yeso, hechas a mano' then 'Regalos, souvenirs y decohome'
    else eslogan end,
  descripcion = case
    when descripcion is null or descripcion = 'Velas aromáticas de soja, velas decorativas, figuras y objetos de yeso hechos a mano. Regalos, souvenirs y piezas personalizadas.'
      then 'Decoración para el hogar, souvenirs y velas aromáticas hechas a mano. Entregas a coordinar y consultas por DM o WhatsApp.'
    else descripcion end,
  palabras_clave = case
    when palabras_clave is null or palabras_clave = 'velas artesanales, velas aromáticas, velas de soja, artesanías de yeso, decoración artesanal, souvenirs, regalos'
      then 'regalos, souvenirs, decohome, decoración para el hogar, velas aromáticas, velas de soja, artesanías de yeso, regalos personalizados'
    else palabras_clave end
where id = 1;

-- Barra de aviso: lo que dice la bio
update public.bloques_contenido
set titulo = 'Entregas a coordinar · Consultas por DM o WhatsApp'
where clave = 'aviso_superior' and titulo = 'Hecho a mano en pequeñas tandas · Retiro y envíos';

-- Portada: regalos, souvenirs y deco (antes: solo velas y yeso)
update public.bloques_contenido
set titulo = 'Regalos, souvenirs y deco para tu hogar',
    subtitulo = 'Velas aromáticas y piezas decorativas hechas a mano, para regalar o para darle calidez a tu casa.',
    datos = datos || '{"etiqueta": "Tienda Vemaro"}'::jsonb
where clave = 'portada' and titulo = 'Velas de soja y piezas de yeso, hechas a mano';

-- Beneficios: entregas a coordinar y consultas por DM o WhatsApp, como en la bio
update public.bloques_contenido
set datos = '{"items": [
      {"icono": "hand", "titulo": "Hecho a mano", "texto": "Cada pieza se hace a mano, en tandas chicas y con tiempo."},
      {"icono": "vela", "titulo": "Velas aromáticas", "texto": "Cera de soja y aromas suaves que se sienten sin invadir."},
      {"icono": "truck", "titulo": "Entregas a coordinar", "texto": "Retiro o envío: coordinamos el día y el lugar con vos."},
      {"icono": "whatsapp", "titulo": "Consultas por DM o WhatsApp", "texto": "Te ayudamos a elegir y a armar tu regalo."}
   ]}'::jsonb
where clave = 'beneficios'
  and datos -> 'items' -> 3 ->> 'titulo' = 'Compra segura';

-- Cinta de frases debajo de la portada (una por línea; se edita en Contenido)
insert into public.bloques_contenido (clave, titulo, cuerpo, datos) values
  ('cinta', 'Cinta de frases', E'Decoración\nHogar\nSouvenirs\nVelas aromáticas\nRegalos con intención\nEntregas a coordinar\nConsultas por DM o WhatsApp', '{}')
on conflict (clave) do nothing;
