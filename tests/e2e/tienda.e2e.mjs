// Tienda: catálogo, filtros, compra como invitado, móvil.  npm run test:e2e
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { BASE, abrirNavegador, paginaNueva, sql } from "./utilidades.mjs";

let navegador;
before(async () => (navegador = await abrirNavegador()));
after(async () => navegador?.close());

test("las categorías filtran (la categoría padre incluye sus subcategorías)", async () => {
  const p = await paginaNueva(navegador);
  await p.goto(`${BASE}/categoria/artesanias-de-yeso`, { waitUntil: "networkidle" });
  const nombres = await p.locator("article h3").allTextContents();
  assert.ok(nombres.includes("Bandeja de yeso redonda"));
  assert.ok(nombres.includes("Maceta facetada de yeso"));
  assert.ok(!nombres.includes("Vela de soja Flores Blancas"), "una vela no es una artesanía de yeso");
  await p.goto(`${BASE}/productos?aroma=lavanda`, { waitUntil: "networkidle" });
  assert.deepEqual(await p.locator("article h3").allTextContents(), ["Vela de soja Flores Blancas"]);
  assert.deepEqual(p.errores, []);
});

test("compra completa como invitado: ficha → carrito → cupón → checkout → seguimiento", async () => {
  const p = await paginaNueva(navegador);
  // Repone stock si corridas anteriores lo agotaron (queda en el kardex como ingreso)
  sql("select public._mover_stock(id, greatest(5 - stock, 0), 'ingreso', 'Reposición para pruebas') from variantes where sku = 'VFB-LAVANDA'");
  const stockAntes = Number(sql("select stock from variantes where sku = 'VFB-LAVANDA'"));
  await p.goto(`${BASE}/producto/vela-de-soja-flores-blancas`, { waitUntil: "networkidle" });
  await p.getByRole("button", { name: "Lavanda" }).click();
  await p.getByRole("button", { name: /Agregar al carrito/ }).click();
  await p.getByText("¡Listo! Lo agregamos a tu carrito.").waitFor();
  await p.goto(`${BASE}/carrito`, { waitUntil: "networkidle" });
  await p.getByRole("button", { name: "Sumar uno" }).click();
  await p.waitForFunction(() => document.body.innerText.includes("$ 25.000") || document.body.innerText.includes("$ 25.000"));
  await p.getByLabel("¿Tenés un cupón?").fill("NOEXISTE");
  await p.getByRole("button", { name: "Aplicar" }).click();
  await p.getByText("El cupón no existe o no está activo").waitFor();
  await p.getByRole("link", { name: "Finalizar compra" }).click();
  await p.waitForURL("**/checkout");
  const email = `e2e-${Date.now()}@ejemplo.test`;
  await p.locator("#nombre").fill("Prueba");
  await p.locator("#email").fill(email);
  await p.locator("#telefono").fill("11 4444-5555");
  await p.getByText("Envío a domicilio", { exact: true }).click();
  await p.getByRole("button", { name: "Confirmar pedido" }).click();
  await p.getByText("Completá la calle").first().waitFor();
  await p.locator("#calle").fill("Corrientes");
  await p.locator("#numero").fill("1234");
  await p.locator("#ciudad").fill("CABA");
  await p.locator("#provincia").selectOption("CABA");
  await p.locator("#codigo_postal").fill("C1043");
  await p.getByRole("button", { name: "Confirmar pedido" }).click();
  await p.waitForURL("**/pedido/**", { timeout: 20000 }).catch(async (e) => {
    const alerta = await p.locator('[role="alert"]').allTextContents();
    throw new Error(`No se creó el pedido. Avisos en pantalla: ${alerta.join(" | ")}`, { cause: e });
  });
  await p.getByText("Recibimos tu pedido").waitFor();
  const fila = sql(`select total || '|' || estado || '|' || costo_envio from pedidos where email = '${email}'`);
  assert.equal(fila, "29500.00|esperando_pago|4500.00");
  assert.equal(Number(sql("select stock from variantes where sku = 'VFB-LAVANDA'")), stockAntes - 2, "el stock bajó");
  assert.deepEqual(p.errores, []);
});

for (const [ancho, alto] of [[375, 740], [768, 1024], [1280, 900]]) {
  test(`se ve bien y sin desbordes a ${ancho}px`, async () => {
    const p = await paginaNueva(navegador, { viewport: { width: ancho, height: alto } });
    for (const ruta of ["/", "/productos", "/categoria/velas", "/producto/vela-escultura-conejito", "/carrito", "/contacto", "/preguntas-frecuentes", "/nosotros", "/ingresar"]) {
      const r = await p.goto(`${BASE}${ruta}`, { waitUntil: "networkidle" });
      assert.equal(r.status(), 200, ruta);
      const desborde = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      assert.ok(desborde <= 0, `${ruta} desborda ${desborde}px a ${ancho}px`);
      assert.equal(await p.locator("h1").count(), 1, `${ruta}: un solo h1`);
    }
    if (ancho < 1024) {
      await p.goto(`${BASE}/`);
      await p.getByRole("button", { name: "Abrir menú" }).click();
      await p.locator("#menu-movil").getByRole("link", { name: "Toda la tienda", exact: true }).click();
      await p.waitForURL("**/productos");
    }
    assert.deepEqual(p.errores, []);
  });
}

test("SEO: metadatos, canonical, Open Graph, JSON-LD, sitemap y robots", async () => {
  const p = await paginaNueva(navegador);
  await p.goto(`${BASE}/producto/vela-de-soja-flores-blancas`);
  assert.match(await p.title(), /Vela de soja Flores Blancas/);
  assert.ok((await p.locator('meta[name="description"]').getAttribute("content")).length > 20);
  assert.match(await p.locator('link[rel="canonical"]').getAttribute("href"), /\/producto\/vela-de-soja-flores-blancas$/);
  assert.ok(await p.locator('meta[property="og:image"]').count());
  const ld = (await p.locator('script[type="application/ld+json"]').allTextContents()).map((t) => JSON.parse(t)).flat();
  const producto = ld.find((x) => x["@type"] === "Product");
  assert.equal(producto.offers["@type"], "AggregateOffer");
  assert.ok(ld.find((x) => x["@type"] === "BreadcrumbList"));
  const sitemap = await (await fetch(`${BASE}/sitemap.xml`)).text();
  assert.match(sitemap, /\/producto\/vela-de-soja-flores-blancas/);
  assert.doesNotMatch(sitemap, /difusor-de-varillas/, "los borradores no van al sitemap");
  const robots = await (await fetch(`${BASE}/robots.txt`)).text();
  assert.match(robots, /Disallow: \/admin/);
  const encabezados = (await fetch(`${BASE}/`)).headers;
  assert.match(encabezados.get("content-security-policy"), /frame-ancestors 'none'/);
  assert.equal(encabezados.get("x-content-type-options"), "nosniff");
});
