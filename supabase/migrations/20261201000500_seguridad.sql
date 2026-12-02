-- =====================================================================
-- 05 · Seguridad: RLS, permisos explícitos de los roles de la API y Storage
--
-- Criterio (D-03): se niega todo por defecto y se concede lo mínimo.
--   * anon / authenticated: solo lectura de lo público + funciones RPC listadas.
--   * Escrituras directas solo donde no hay reglas de negocio (contenido, categorías…),
--     y siempre filtradas por tiene_permiso() en la política RLS.
--   * Productos, variantes, stock, carrito y pedidos: solo por funciones security definer.
-- Idempotente.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Denegar por defecto (también para lo que se cree en el futuro)
-- ---------------------------------------------------------------------
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- ---------------------------------------------------------------------
-- RLS en todas las tablas
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'roles', 'permisos', 'rol_permisos', 'perfiles', 'auditoria',
    'categorias', 'atributos', 'atributo_valores', 'productos', 'producto_categorias', 'producto_atributos',
    'producto_imagenes', 'variantes', 'variante_valores', 'movimientos_stock',
    'promociones', 'promocion_categorias', 'promocion_productos',
    'clientes', 'direcciones', 'metodos_pago', 'metodos_entrega', 'cupones',
    'pedidos', 'pedido_items', 'pedido_historial', 'pagos', 'envios', 'carritos', 'carrito_items',
    'configuracion', 'bloques_contenido', 'paginas', 'banners', 'galeria', 'testimonios',
    'preguntas_frecuentes', 'suscriptores', 'mensajes_contacto']
  loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- Helper para crear políticas de forma idempotente
create or replace function public._politica(p_nombre text, p_tabla text, p_comando text, p_roles text, p_using text, p_check text default null)
returns void language plpgsql
set search_path = ''
as $$
begin
  execute format('drop policy if exists %I on public.%I', p_nombre, p_tabla);
  execute format('create policy %I on public.%I for %s to %s %s %s', p_nombre, p_tabla, p_comando, p_roles,
                 case when p_using is not null then 'using (' || p_using || ')' else '' end,
                 case when p_check is not null then 'with check (' || p_check || ')' else '' end);
end $$;

-- ---------------------------------------------------------------------
-- Usuarios, roles y auditoría
-- ---------------------------------------------------------------------
select public._politica('roles_leer', 'roles', 'select', 'authenticated', '(select public.tiene_permiso(''panel.ver''))');
select public._politica('roles_crear', 'roles', 'insert', 'authenticated', null,
  '(select public.tiene_permiso(''usuarios.gestionar'')) and not es_sistema');
select public._politica('roles_editar', 'roles', 'update', 'authenticated',
  '(select public.tiene_permiso(''usuarios.gestionar''))', '(select public.tiene_permiso(''usuarios.gestionar''))');
select public._politica('roles_borrar', 'roles', 'delete', 'authenticated',
  '(select public.tiene_permiso(''usuarios.gestionar'')) and not es_sistema');
grant select, insert, delete on public.roles to authenticated;
grant update (nombre, descripcion) on public.roles to authenticated;

select public._politica('permisos_leer', 'permisos', 'select', 'authenticated', '(select public.tiene_permiso(''panel.ver''))');
grant select on public.permisos to authenticated;
select public._politica('rol_permisos_leer', 'rol_permisos', 'select', 'authenticated', '(select public.tiene_permiso(''panel.ver''))');
grant select on public.rol_permisos to authenticated;

select public._politica('perfiles_leer', 'perfiles', 'select', 'authenticated',
  'id = (select auth.uid()) or (select public.tiene_permiso(''usuarios.gestionar''))');
grant select on public.perfiles to authenticated;

select public._politica('auditoria_leer', 'auditoria', 'select', 'authenticated', '(select public.tiene_permiso(''auditoria.ver''))');
grant select on public.auditoria to authenticated;

-- ---------------------------------------------------------------------
-- Catálogo: lectura pública de lo publicado; escritura por RPC (productos) o RLS (categorías, atributos)
-- ---------------------------------------------------------------------
select public._politica('categorias_leer', 'categorias', 'select', 'anon, authenticated',
  'activa or (select public.tiene_permiso(''panel.ver''))');
select public._politica('categorias_crear', 'categorias', 'insert', 'authenticated', null, '(select public.tiene_permiso(''categorias.gestionar''))');
select public._politica('categorias_editar', 'categorias', 'update', 'authenticated',
  '(select public.tiene_permiso(''categorias.gestionar''))', '(select public.tiene_permiso(''categorias.gestionar''))');
select public._politica('categorias_borrar', 'categorias', 'delete', 'authenticated', '(select public.tiene_permiso(''categorias.gestionar''))');
grant select on public.categorias to anon, authenticated;
grant insert, update, delete on public.categorias to authenticated;

select public._politica('atributos_leer', 'atributos', 'select', 'anon, authenticated', 'true');
select public._politica('atributos_crear', 'atributos', 'insert', 'authenticated', null, '(select public.tiene_permiso(''productos.gestionar''))');
select public._politica('atributos_editar', 'atributos', 'update', 'authenticated',
  '(select public.tiene_permiso(''productos.gestionar''))', '(select public.tiene_permiso(''productos.gestionar''))');
select public._politica('atributos_borrar', 'atributos', 'delete', 'authenticated', '(select public.tiene_permiso(''productos.gestionar''))');
grant select on public.atributos to anon, authenticated;
grant insert, update, delete on public.atributos to authenticated;

select public._politica('atributo_valores_leer', 'atributo_valores', 'select', 'anon, authenticated', 'true');
select public._politica('atributo_valores_crear', 'atributo_valores', 'insert', 'authenticated', null, '(select public.tiene_permiso(''productos.gestionar''))');
select public._politica('atributo_valores_editar', 'atributo_valores', 'update', 'authenticated',
  '(select public.tiene_permiso(''productos.gestionar''))', '(select public.tiene_permiso(''productos.gestionar''))');
select public._politica('atributo_valores_borrar', 'atributo_valores', 'delete', 'authenticated', '(select public.tiene_permiso(''productos.gestionar''))');
grant select on public.atributo_valores to anon, authenticated;
grant insert, update, delete on public.atributo_valores to authenticated;

-- Productos: el público ve los publicados; el equipo, todos. Cambios rápidos (estado, destacado) por RLS.
select public._politica('productos_leer', 'productos', 'select', 'anon, authenticated',
  'estado = ''publicado'' or (select public.tiene_permiso(''panel.ver''))');
select public._politica('productos_editar', 'productos', 'update', 'authenticated',
  '(select public.tiene_permiso(''productos.gestionar''))', '(select public.tiene_permiso(''productos.gestionar''))');
grant select on public.productos to anon, authenticated;
grant update (estado, destacado) on public.productos to authenticated;

select public._politica('producto_categorias_leer', 'producto_categorias', 'select', 'anon, authenticated',
  'exists (select 1 from public.productos p where p.id = producto_id)');
select public._politica('producto_atributos_leer', 'producto_atributos', 'select', 'anon, authenticated',
  'exists (select 1 from public.productos p where p.id = producto_id)');
select public._politica('producto_imagenes_leer', 'producto_imagenes', 'select', 'anon, authenticated',
  'exists (select 1 from public.productos p where p.id = producto_id)');
select public._politica('variantes_leer', 'variantes', 'select', 'anon, authenticated',
  'exists (select 1 from public.productos p where p.id = producto_id)');
select public._politica('variantes_editar', 'variantes', 'update', 'authenticated',
  '(select public.tiene_permiso(''inventario.gestionar'')) or (select public.tiene_permiso(''productos.gestionar''))',
  '(select public.tiene_permiso(''inventario.gestionar'')) or (select public.tiene_permiso(''productos.gestionar''))');
select public._politica('variante_valores_leer', 'variante_valores', 'select', 'anon, authenticated',
  'exists (select 1 from public.variantes v where v.id = variante_id)');
grant select on public.producto_categorias, public.producto_atributos, public.producto_imagenes,
                public.variantes, public.variante_valores to anon, authenticated;
grant update (stock_minimo) on public.variantes to authenticated;

select public._politica('movimientos_leer', 'movimientos_stock', 'select', 'authenticated',
  '(select public.tiene_permiso(''inventario.gestionar'')) or (select public.tiene_permiso(''productos.gestionar''))');
grant select on public.movimientos_stock to authenticated;

grant select on public.v_productos_admin, public.v_inventario to authenticated;

-- ---------------------------------------------------------------------
-- Promociones y cupones (privados: los precios públicos ya los incluyen)
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['promociones', 'promocion_categorias', 'promocion_productos', 'cupones'] loop
    perform public._politica(t || '_leer', t, 'select', 'authenticated', '(select public.tiene_permiso(''promociones.gestionar''))');
    perform public._politica(t || '_crear', t, 'insert', 'authenticated', null, '(select public.tiene_permiso(''promociones.gestionar''))');
    perform public._politica(t || '_editar', t, 'update', 'authenticated',
      '(select public.tiene_permiso(''promociones.gestionar''))', '(select public.tiene_permiso(''promociones.gestionar''))');
    perform public._politica(t || '_borrar', t, 'delete', 'authenticated', '(select public.tiene_permiso(''promociones.gestionar''))');
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- Clientes y pedidos: el equipo por RLS; cada cliente por RPC (mi_cuenta, mis_pedidos…)
-- ---------------------------------------------------------------------
select public._politica('clientes_leer', 'clientes', 'select', 'authenticated',
  '(select public.tiene_permiso(''clientes.ver'')) or (select public.tiene_permiso(''pedidos.gestionar''))');
select public._politica('clientes_editar', 'clientes', 'update', 'authenticated',
  '(select public.tiene_permiso(''clientes.gestionar''))', '(select public.tiene_permiso(''clientes.gestionar''))');
grant select on public.clientes, public.v_clientes to authenticated;
grant update (nombre, apellido, telefono, documento, notas_internas, acepta_novedades) on public.clientes to authenticated;

select public._politica('direcciones_leer', 'direcciones', 'select', 'authenticated',
  'exists (select 1 from public.clientes c where c.id = cliente_id and c.usuario_id = (select auth.uid()))
   or (select public.tiene_permiso(''clientes.ver''))');
select public._politica('direcciones_borrar', 'direcciones', 'delete', 'authenticated',
  'exists (select 1 from public.clientes c where c.id = cliente_id and c.usuario_id = (select auth.uid()))');
grant select, delete on public.direcciones to authenticated;

select public._politica('metodos_pago_leer', 'metodos_pago', 'select', 'anon, authenticated',
  'activo or (select public.tiene_permiso(''panel.ver''))');
select public._politica('metodos_entrega_leer', 'metodos_entrega', 'select', 'anon, authenticated',
  'activo or (select public.tiene_permiso(''panel.ver''))');
do $$
declare t text;
begin
  foreach t in array array['metodos_pago', 'metodos_entrega'] loop
    perform public._politica(t || '_crear', t, 'insert', 'authenticated', null, '(select public.tiene_permiso(''configuracion.gestionar''))');
    perform public._politica(t || '_editar', t, 'update', 'authenticated',
      '(select public.tiene_permiso(''configuracion.gestionar''))', '(select public.tiene_permiso(''configuracion.gestionar''))');
    perform public._politica(t || '_borrar', t, 'delete', 'authenticated', '(select public.tiene_permiso(''configuracion.gestionar''))');
    execute format('grant select on public.%I to anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

do $$
declare t text;
begin
  foreach t in array array['pedidos', 'pedido_items', 'pedido_historial', 'pagos', 'envios'] loop
    perform public._politica(t || '_leer', t, 'select', 'authenticated',
      '(select public.tiene_permiso(''pedidos.gestionar'')) or (select public.tiene_permiso(''clientes.ver''))');
    execute format('grant select on public.%I to authenticated', t);
  end loop;
end $$;
select public._politica('pedidos_editar', 'pedidos', 'update', 'authenticated',
  '(select public.tiene_permiso(''pedidos.gestionar''))', '(select public.tiene_permiso(''pedidos.gestionar''))');
grant update (notas_internas) on public.pedidos to authenticated;
select public._politica('envios_editar', 'envios', 'update', 'authenticated',
  '(select public.tiene_permiso(''pedidos.gestionar''))', '(select public.tiene_permiso(''pedidos.gestionar''))');
grant update (transportista, codigo_seguimiento, url_seguimiento) on public.envios to authenticated;

-- carritos y carrito_items: RLS activa y sin políticas → solo por RPC.

-- ---------------------------------------------------------------------
-- Contenido y configuración
-- ---------------------------------------------------------------------
select public._politica('configuracion_leer', 'configuracion', 'select', 'anon, authenticated', 'true');
select public._politica('configuracion_editar', 'configuracion', 'update', 'authenticated',
  '(select public.tiene_permiso(''configuracion.gestionar''))', '(select public.tiene_permiso(''configuracion.gestionar''))');
grant select on public.configuracion to anon, authenticated;
grant update on public.configuracion to authenticated;

do $$
declare
  t text;
  visible text;
begin
  foreach t in array array['bloques_contenido', 'paginas', 'banners', 'galeria', 'testimonios', 'preguntas_frecuentes'] loop
    visible := case t when 'paginas' then 'publicada' else 'activo' end;
    perform public._politica(t || '_leer', t, 'select', 'anon, authenticated',
      visible || ' or (select public.tiene_permiso(''contenido.gestionar''))');
    perform public._politica(t || '_crear', t, 'insert', 'authenticated', null, '(select public.tiene_permiso(''contenido.gestionar''))');
    perform public._politica(t || '_editar', t, 'update', 'authenticated',
      '(select public.tiene_permiso(''contenido.gestionar''))', '(select public.tiene_permiso(''contenido.gestionar''))');
    perform public._politica(t || '_borrar', t, 'delete', 'authenticated', '(select public.tiene_permiso(''contenido.gestionar''))');
    execute format('grant select on public.%I to anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

select public._politica('suscriptores_leer', 'suscriptores', 'select', 'authenticated', '(select public.tiene_permiso(''clientes.ver''))');
select public._politica('suscriptores_editar', 'suscriptores', 'update', 'authenticated',
  '(select public.tiene_permiso(''clientes.gestionar''))', '(select public.tiene_permiso(''clientes.gestionar''))');
select public._politica('suscriptores_borrar', 'suscriptores', 'delete', 'authenticated', '(select public.tiene_permiso(''clientes.gestionar''))');
grant select, delete on public.suscriptores to authenticated;
grant update (activo) on public.suscriptores to authenticated;

select public._politica('mensajes_leer', 'mensajes_contacto', 'select', 'authenticated', '(select public.tiene_permiso(''clientes.ver''))');
select public._politica('mensajes_editar', 'mensajes_contacto', 'update', 'authenticated',
  '(select public.tiene_permiso(''clientes.ver''))', '(select public.tiene_permiso(''clientes.ver''))');
select public._politica('mensajes_borrar', 'mensajes_contacto', 'delete', 'authenticated', '(select public.tiene_permiso(''clientes.gestionar''))');
grant select, delete on public.mensajes_contacto to authenticated;
grant update (leido) on public.mensajes_contacto to authenticated;

-- ---------------------------------------------------------------------
-- Funciones que puede llamar la API
-- ---------------------------------------------------------------------
-- Usadas dentro de políticas y vistas (se evalúan con los permisos de quien consulta)
grant execute on function public.tiene_permiso(text), public.f_unaccent(text), public.normalizar_busqueda(text),
  public.slugificar(text) to anon, authenticated;

-- Tienda pública (con o sin sesión)
grant execute on function
  public.catalogo_buscar(jsonb), public.catalogo_filtros(text), public.categorias_publicas(),
  public.producto_publico(text), public.carrito_ver(uuid), public.carrito_agregar(uuid, uuid, int, text),
  public.carrito_cambiar(uuid, uuid, int), public.carrito_cupon(uuid, text), public.crear_pedido(uuid, jsonb),
  public.pedido_por_token(uuid), public.suscribir_newsletter(text), public.enviar_mensaje_contacto(jsonb),
  public.transiciones_pedido(text, text)
to anon, authenticated;

-- Con sesión (cada función verifica su permiso adentro)
grant execute on function
  public.mis_permisos(), public.asignar_rol(uuid, text, boolean), public.guardar_permisos_rol(text, text[]),
  public.registrar_movimiento_stock(uuid, text, int, text), public.guardar_producto(jsonb),
  public.duplicar_producto(uuid), public.eliminar_producto(uuid), public.carrito_fusionar(uuid),
  public.cambiar_estado_pedido(uuid, text, text), public.mis_pedidos(), public.mi_pedido(uuid),
  public.mi_cuenta(), public.actualizar_mi_cuenta(jsonb), public.guardar_direccion(jsonb),
  public.dashboard_resumen(), public.precio_variante(uuid), public.categoria_ruta(uuid)
to authenticated;

-- ---------------------------------------------------------------------
-- Storage: bucket público «catalogo» para fotos (D-13)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('catalogo', 'catalogo', true, 8388608, array['image/webp', 'image/jpeg', 'image/png', 'image/avif'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.puede_subir_imagenes()
returns boolean language sql stable security definer
set search_path = ''
as $$
  select public.tiene_permiso('productos.gestionar') or public.tiene_permiso('categorias.gestionar')
      or public.tiene_permiso('contenido.gestionar') or public.tiene_permiso('configuracion.gestionar')
$$;
grant execute on function public.puede_subir_imagenes() to authenticated;

drop policy if exists "catalogo: el equipo lee" on storage.objects;
create policy "catalogo: el equipo lee" on storage.objects for select to authenticated
  using (bucket_id = 'catalogo' and (select public.puede_subir_imagenes()));
drop policy if exists "catalogo: el equipo sube" on storage.objects;
create policy "catalogo: el equipo sube" on storage.objects for insert to authenticated
  with check (bucket_id = 'catalogo' and (select public.puede_subir_imagenes()));
drop policy if exists "catalogo: el equipo reemplaza" on storage.objects;
create policy "catalogo: el equipo reemplaza" on storage.objects for update to authenticated
  using (bucket_id = 'catalogo' and (select public.puede_subir_imagenes()))
  with check (bucket_id = 'catalogo' and (select public.puede_subir_imagenes()));
drop policy if exists "catalogo: el equipo borra" on storage.objects;
create policy "catalogo: el equipo borra" on storage.objects for delete to authenticated
  using (bucket_id = 'catalogo' and (select public.puede_subir_imagenes()));
