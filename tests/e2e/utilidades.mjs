// Utilidades compartidas por las pruebas de punta a punta (node:test + Playwright).
import { execSync } from "node:child_process";
import { chromium } from "playwright";

export const BASE = process.env.BASE_URL ?? "http://localhost:3000";
export const MAILPIT = process.env.MAILPIT_URL ?? "http://127.0.0.1:54324/api/v1";
export const DB_URL = process.env.SUPABASE_DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
export const CLAVE_DEMO = "Vemaro2026!";

/** Navegador: el de Playwright o, si se indica, un Chromium instalado aparte (PW_CHROMIUM). */
export function abrirNavegador() {
  return chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
}

/** Página nueva que junta los errores de JavaScript y de consola para afirmar que no hubo. */
export async function paginaNueva(navegador, opciones = {}) {
  const ctx = await navegador.newContext({ viewport: { width: 1280, height: 900 }, ...opciones });
  const pagina = await ctx.newPage();
  pagina.errores = [];
  pagina.on("pageerror", (e) => pagina.errores.push(String(e)));
  // Los errores de carga se registran con su URL (más útil que el «Failed to load resource» de la consola)
  pagina.on("console", (m) => m.type() === "error" && !m.text().startsWith("Failed to load resource") && pagina.errores.push(m.text()));
  pagina.on("response", (r) => r.status() >= 400 && pagina.errores.push(`HTTP ${r.status()} ${r.request().method()} ${r.url().replace(BASE, "")}`));
  return pagina;
}

/**
 * Navega y espera a que la página esté lista. Espera la red en calma (hidratación) con un tope corto:
 * Next precarga en segundo plano los enlaces visibles, y eso no debe hacer fallar la prueba.
 */
export async function ir(pagina, url) {
  const respuesta = await pagina.goto(url, { waitUntil: "load" });
  await pagina.waitForLoadState("networkidle", { timeout: 4000 }).catch(() => {});
  return respuesta;
}

export async function ingresar(pagina, email, clave = CLAVE_DEMO) {
  await pagina.goto(`${BASE}/ingresar`);
  await pagina.locator("#email").fill(email);
  await pagina.locator("#contrasena").fill(clave);
  await pagina.getByRole("button", { name: "Ingresar" }).click();
  await pagina.waitForURL((u) => !u.pathname.startsWith("/ingresar"), { timeout: 20000 });
}

export function sql(consulta) {
  return execSync(`psql "${DB_URL}" -tAc ${JSON.stringify(consulta)}`).toString().trim();
}

/** Busca en el servidor de correo local el último enlace de confirmación enviado a `email`. */
export async function enlaceDelEmail(email, asunto) {
  for (let i = 0; i < 40; i++) {
    const r = await (await fetch(`${MAILPIT}/search?query=${encodeURIComponent(`to:${email}`)}`)).json();
    const m = (r.messages ?? []).find((x) => x.Subject.includes(asunto));
    if (m) {
      const d = await (await fetch(`${MAILPIT}/message/${m.ID}`)).json();
      return d.HTML.replace(/&amp;/g, "&").match(/href="([^"]*auth\/confirmar[^"]*)"/)[1];
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`No llegó el email «${asunto}» a ${email}`);
}

/** Crea un pedido de invitado directamente con las funciones de la base (como lo hace la tienda). */
export function crearPedidoDePrueba({ sku = "NAV-CANELA", cantidad = 1, envio = false } = {}) {
  const token = crypto.randomUUID();
  sql(`select public.carrito_agregar('${token}', (select id from public.variantes where sku = '${sku}'), ${cantidad}, '')`);
  const datos = envio
    ? { metodo_entrega: "envio_domicilio", metodo_pago: "transferencia", direccion: { calle: "Corrientes", numero: "1234", ciudad: "CABA", provincia: "CABA", codigo_postal: "C1043" } }
    : { metodo_entrega: "retiro", metodo_pago: "efectivo" };
  const p = { nombre: "Prueba", email: `pedido-${token.slice(0, 8)}@ejemplo.test`, telefono: "11 5555-0000", ...datos };
  return sql(`select public.crear_pedido('${token}', '${JSON.stringify(p)}'::jsonb) ->> 'id'`);
}
