# 06 · Puesta en marcha

## Desarrollo local

Requisitos: Node 20.9+ y Docker.

```bash
npm install
cp .env.example .env.local
npm run db:start      # Supabase local (Postgres, Auth, Storage, correo de prueba en http://127.0.0.1:54324)
npm run db:reset      # migraciones + datos de demostración
npm run dev           # http://localhost:3000
```

`npx supabase status` muestra la clave publicable local para `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
Si Docker no puede bajar imágenes de GitHub Container Registry, usá
`SUPABASE_INTERNAL_IMAGE_REGISTRY=docker.io npm run db:start`.

Cuentas de demo (contraseña `Vemaro2026!`): `admin@vemaro.test`, `gestor@vemaro.test`, `cliente@vemaro.test`.
Los productos, precios, testimonios y pedidos de demo **solo existen en local** (`supabase/seed.sql`).

## Producción (Supabase + Netlify)

1. **Supabase:** crear el proyecto. Aplicar las migraciones con `npx supabase link` y `npx supabase db push`
   (crean tablas, reglas, bucket `catalogo`, categorías, atributos, textos y políticas de partida).
2. **Auth → URL configuration:** *Site URL* = `https://tudominio.com`; *Redirect URLs* = `https://tudominio.com/**`.
3. **Auth → Emails:** pegar el contenido de `supabase/templates/confirmacion.html`, `recuperacion.html` y
   `cambio-email.html` (enlaces con `token_hash`, funcionan aunque se abran en otro dispositivo) y configurar
   un SMTP propio (el de Supabase tiene un límite bajo de envíos).
4. **Netlify:** conectar el repositorio. Variables: `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_ANON_KEY` (la clave *anon* o la *publishable* `sb_publishable_…`; nunca la
   *service_role* ni la `sb_secret_…`), con el mismo valor en todos los contextos. Son públicas por diseño:
   `netlify.toml` las excluye del escaneo de secretos aunque se marquen como secretas. Netlify detecta
   Next.js solo (`netlify.toml` fija el comando). Después de cargarlas o cambiarlas, hace falta un deploy nuevo.
5. **Primer administrador:** registrarse en la tienda, verificar el email y en el SQL Editor de Supabase:
   ```sql
   update public.perfiles set rol = 'admin' where email = 'tu@email.com';
   ```
   Desde ahí, el resto del equipo se gestiona en **Usuarios y permisos**.
6. **Antes de abrir:** revisar en el panel la configuración (WhatsApp, email, dirección), los medios de pago
   (alias/CBU en las instrucciones), las formas de entrega (activar el envío con su costo) y las páginas de
   políticas (son borradores razonables, no asesoramiento legal).

## Actualizaciones de la base

Cada archivo nuevo en `supabase/migrations/` se aplica una sola vez, en orden: con `npx supabase db push` o
pegándolo en Supabase → SQL Editor (por ejemplo, `20261202000100_marca_oliva.sql` y `20261202000200_antispam.sql`). Las migraciones de datos no pisan
lo que ya se haya editado desde el panel.

## Mantenimiento

- **Respaldo:** el plan gratuito de Supabase no tiene backups descargables; programar un `pg_dump` diario
  (como en *almacen*, `docs/09-backups-y-keep-alive.md`) que además evita que el proyecto se pause.
- **Carritos de invitados viejos:** se pueden limpiar periódicamente
  (`delete from carritos where usuario_id is null and actualizado < now() - interval '60 days'`).
