# 07 · Pruebas

| Suite | Comando | Qué cubre |
|---|---|---|
| Tipos y estilo | `npm run typecheck` · `npm run lint` | TypeScript estricto, reglas de Next y del React Compiler |
| Unitarias | `npm test` | Formatos, parámetros del catálogo, DTO (producto, checkout, registro), registro del CRUD, Markdown seguro (sin HTML ni `javascript:`), JSON-LD escapado, redirecciones seguras |
| Base de datos | `npm run test:db` | RLS por rol (visitante, cliente, gestor, admin), stock solo por kardex, precios y promociones, sobreventa, modo mixto, cancelación con devolución, transiciones inválidas, cupones, envío gratis, auditoría, protección de administradores, topes antispam del contacto. Corre en el Postgres real de Supabase local y revierte cada prueba |
| Punta a punta | `npm run test:e2e` (con `npm run dev` o `npm start` corriendo) | Navegador real contra la app y Supabase local |

Las pruebas de punta a punta usan el Chromium de Playwright; para usar otro: `PW_CHROMIUM=/ruta/a/chrome`.

## Integración continua (GitHub Actions)

`.github/workflows/ci.yml` corre en cada PR y en cada cambio de `main`: tipos, lint, unitarias, Supabase local
con migraciones y datos de demo, pruebas de base de datos, build de producción y punta a punta en Chromium.
También informa (sin frenar) si alguna dependencia de producción tiene vulnerabilidades conocidas. Un PR con
la verificación en rojo no debería mergearse.

## Verificaciones pedidas → prueba que las cubre

| Verificación | Prueba |
|---|---|
| Los productos creados aparecen en el catálogo | `panel.e2e.mjs` › el gestor crea un producto con foto… (categoría padre y ficha) |
| Los cambios de precios se reflejan | mismo test: cambia el precio y lo lee en la tienda |
| Las categorías filtran | `tienda.e2e.mjs` › las categorías filtran; `reglas.test.ts` › promociones por categoría |
| Las imágenes se cargan | `panel.e2e.mjs`: sube una foto real, la imagen de la ficha termina de cargar |
| Los pedidos se registran | `tienda.e2e.mjs` › compra completa; `reglas.test.ts` › crear_pedido… |
| Los permisos funcionan | `panel.e2e.mjs` › los permisos se validan en el servidor; `reglas.test.ts` › seguridad por rol |
| El stock se actualiza según las reglas | `reglas.test.ts` (kardex, sobreventa, mixto, cancelación); `panel.e2e.mjs` › ciclo de un pedido |
| Funciona en móvil | `tienda.e2e.mjs` › sin desbordes a 375, 768 y 1280 px + menú móvil |
| Autenticación completa | `cuentas.e2e.mjs`: registro, email de verificación, recuperación y nuevo ingreso (correo local) |
| SEO técnico | `tienda.e2e.mjs` › metadatos, canonical, OG, JSON-LD, sitemap, robots y encabezados de seguridad |
