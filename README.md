# Vemaro · tienda online autoadministrable

Tienda de velas de soja, artesanías de yeso, regalos y productos personalizados, con un panel para
gestionar todo sin programar: productos, fotos, variantes, stock, pedidos, clientes, promociones,
contenido del sitio y configuración del negocio. La arquitectura sirve para otros rubros sin reconstruirla
(atributos, categorías, medios de pago y textos son configurables).

**Stack:** Next.js 16 (App Router, Cache Components) · Supabase (Postgres + RLS, Auth, Storage) ·
Tailwind CSS 4 · TypeScript · zod. Se publica en Netlify.

## Empezar

```bash
npm install
cp .env.example .env.local
npm run db:start && npm run db:reset
npm run dev
```

Tienda en http://localhost:3000 · Panel en http://localhost:3000/admin
(demo: `admin@vemaro.test` / `Vemaro2026!`). Guía completa en [docs/06-puesta-en-marcha.md](docs/06-puesta-en-marcha.md).

## Documentación

| | |
|---|---|
| [00 · Diagnóstico](docs/00-diagnostico.md) | Estado del sitio anterior y qué se reutiliza de Almacén, MesaLista y Abogados |
| [01 · Plan](docs/01-plan.md) | Arquitectura, capas y fases |
| [02 · Decisiones](docs/02-decisiones.md) | Registro de decisiones (por qué es como es) |
| [03 · Modelo de datos](docs/03-modelo-de-datos.md) | Entidades, reglas de negocio, estados, permisos y funciones |
| [04 · Manual de uso](docs/04-manual-de-uso.md) | Para quien administra la tienda |
| [05 · Pagos y envíos](docs/05-pagos-y-envios.md) | Qué hay y cómo sumar Mercado Pago y operadores logísticos |
| [06 · Puesta en marcha](docs/06-puesta-en-marcha.md) | Desarrollo local, producción y mantenimiento |
| [07 · Pruebas](docs/07-pruebas.md) | Suites y qué verifica cada una |
| [08 · Auditoría 360](docs/08-auditoria.md) | Estética, experiencia, accesibilidad, SEO, rendimiento y seguridad: hallazgos y cambios |
| [09 · Auditoría 2](docs/09-auditoria-2.md) | SEO, UX/UI, frontend y arquitectura: segunda ronda de mejoras e integración continua |
| [10 · Experiencia de compra](docs/10-experiencia.md) | Mini carrito, agregar rápido, buscador con sugerencias, transiciones, galería deslizable, vistos recientemente, preguntas con buscador y progreso de compra, con mediciones de rendimiento |

## Estructura

```
app/(tienda)/      tienda pública: portada, catálogo, ficha, carrito, checkout, cuenta, contenido
app/admin/         panel: resumen, pedidos, productos, inventario, clientes, promociones, contenido, configuración…
app/api/           subida de imágenes, exportación de suscriptores
lib/               capa de datos (repos), validaciones (DTO), auth, SEO, formatos
components/        tienda/, admin/, ui/
supabase/          migraciones (esquema, RLS, funciones), plantillas de email, datos de demo
tests/             unitarias, base de datos (RLS y reglas) y punta a punta (Playwright)
```

## Calidad

```bash
npm run typecheck && npm run lint
npm test               # unitarias
npm run test:db        # RLS y reglas de negocio en Postgres real
npm run test:e2e       # navegador real (con la app corriendo)
```
