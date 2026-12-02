# 01 · Plan de implementación

## Arquitectura objetivo

```
                 ┌──────────────────────────── Netlify ─────────────────────────────┐
 Navegador ────► │ proxy.ts         refresca la sesión; /admin y /cuenta piden login │
 (cliente,       │                                                                   │
  gestor,        │ app/(tienda)/**  Tienda pública. Datos públicos cacheados          │
  admin)         │                  ('use cache' + cacheTag), sesión y carrito en     │
                 │                  <Suspense> (Cache Components de Next 16)          │
                 │ app/admin/**     Panel. Server Components leen; Server Actions     │
                 │                  validan (zod) + verifican permiso + escriben      │
                 │ app/api/**       Subida de imágenes, webhooks de pago (futuro)    │
                 └──────────┬────────────────────────────────────────────────────────┘
                            │ supabase-js (clave pública + sesión del usuario)
                 ┌──────────▼──────────────────────── Supabase ──────────────────────┐
                 │ Auth: email + contraseña, verificación de email, recuperación      │
                 │ Postgres + RLS: cada tabla dice quién lee y quién escribe          │
                 │ RPC security definer: carrito, crear_pedido, stock, cupones,       │
                 │   cambio de estado, catálogo con filtros, dashboard                │
                 │ Triggers: auditoría, historial de pedidos, slugs, updated_at       │
                 │ Storage: bucket público «catalogo» (5 MB, solo imágenes)           │
                 └────────────────────────────────────────────────────────────────────┘
```

### Capas (separación pedida)

| Capa | Dónde | Responsabilidad |
|---|---|---|
| Modelos | `supabase/migrations/*.sql` + `lib/tipos.ts` | Tablas, claves, restricciones, tipos TS |
| DTO + Validaciones | `lib/validaciones/*.ts` (zod) | Forma y reglas de cada entrada; se usan en el navegador y en el servidor |
| Repositorios | `lib/repos/*.ts` | Única capa que arma consultas a Supabase; traduce errores (`lib/errores.ts`) |
| Servicios | `lib/servicios/*.ts` + funciones SQL | Reglas de negocio (precios, estados de pedido, stock, cupones) |
| Controladores | Server Actions (`app/**/acciones.ts`) y Route Handlers (`app/api/**`) | Reciben, validan, autorizan, llaman al servicio/repositorio, revalidan caché |
| Seguridad | `proxy.ts`, `lib/auth/*`, RLS, permisos de columnas, `next.config.ts` | Sesión, roles, permisos, encabezados |

## Fases

| Fase | Entregable | Criterio de terminado |
|---|---|---|
| 1 · Auditoría | `docs/00-diagnostico.md`, este plan, `docs/02-decisiones.md` | Inventario de funcionalidades y destino de cada una |
| 2 · Modelo de datos | `supabase/migrations/`, `supabase/seed.sql`, `docs/03-modelo-de-datos.md` | Migraciones aplican limpias; pruebas de RLS y RPC pasan |
| 3 · Tienda pública | Inicio, catálogo con filtros/orden/paginación, ficha, páginas de contenido, contacto, newsletter, WhatsApp | Todo lo que se ve sale de la base; nada hardcodeado |
| 4 · Autenticación | Registro, ingreso, salida, recuperación, verificación de email, perfil, direcciones, historial | Flujo completo probado con el servidor de correo local |
| 5 · Panel | Layout con sidebar, dashboard con KPIs y gráfico, usuarios y permisos, auditoría | Gestor y admin ven solo lo que su rol permite (servidor + RLS) |
| 6 · Catálogo e inventario | CRUD de productos (fotos, variantes, atributos, duplicar), categorías jerárquicas, atributos, stock con kardex y alertas | Un producto creado aparece en la tienda sin intervención técnica |
| 7 · Carrito y pedidos | Carrito persistente, cupones, checkout con pago/entrega configurables, estados con historial, gestión de pedidos y clientes, promociones | Pedido registrado con precio calculado en la base y stock actualizado |
| 8 · SEO, seguridad, rendimiento | Metadatos dinámicos, OG, sitemap, robots, JSON-LD, canonical, breadcrumbs, CSP, validación de archivos, caché | Verificación automática de SEO y encabezados |
| 9 · Pruebas integrales | Unitarias (vitest), RLS/RPC (Postgres real), e2e (Playwright, 3 anchos) | Los 8 puntos de verificación del pedido original pasan |

## Verificaciones finales (del pedido original)

| Verificación | Cómo se prueba |
|---|---|
| Los productos creados aparecen en el catálogo | e2e: admin crea producto → visitante lo ve en `/productos` y en su categoría |
| Los cambios de precios se reflejan | e2e: admin cambia precio → ficha y carrito muestran el nuevo |
| Las categorías filtran | e2e + RPC `catalogo_buscar` con categoría padre (incluye subcategorías) |
| Las imágenes se cargan | e2e: subida real a Storage y `<img>` visible en la ficha |
| Los pedidos se registran | e2e: checkout completo → pedido en el panel |
| Los permisos funcionan | pruebas de RLS por rol + e2e: cliente no entra a `/admin`, gestor no ve Configuración |
| El stock se actualiza | RPC: venta descuenta, cancelación devuelve, kardex coherente |
| Funciona en móvil | e2e en 375 px: menú, filtros, ficha, carrito, checkout y panel |

## Fuera de alcance de esta etapa (arquitectura preparada)
- Cobro online con Mercado Pago: método de pago, tabla `pagos`, interfaz de proveedor y webhook previstos;
  se activa cargando credenciales (ver `docs/05-pagos-y-envios.md`).
- Cotización automática con operadores logísticos: tabla `envios` con transportista y seguimiento; hoy el
  costo de envío es fijo por modalidad (con envío gratis desde un monto).
- Envío real de newsletters (se guardan los suscriptores y se exportan).
