// Tienda: catálogo, filtros, compra como invitado, móvil.  npm run test:e2e
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { BASE, abrirNavegador, ir, paginaNueva, sql } from "./utilidades.mjs";

let navegador;
before(async () => (navegador = await abrirNavegador()));
after(async () => navegador?.close());

test("las categorías filtran (la categoría padre incluye sus subcategorías)", async () => {
  const p = await paginaNueva(navegador);
  await ir(p, `${BASE}/categoria/artesanias-de-yeso`);
  const nombres = await p.locator("article h3").allTextContents();
  assert.ok(nombres.includes("Bandeja de yeso redonda"));
  assert.ok(nombres.includes("Maceta facetada de yeso"));
  assert.ok(!nombres.includes("Vela de soja Flores Blancas"), "una vela no es una artesanía de yeso");
  await ir(p, `${BASE}/productos?aroma=lavanda`);
  assert.deepEqual(await p.locator("article h3").allTextContents(), ["Vela de soja Flores Blancas"]);
  assert.deepEqual(p.errores, []);
});

test("compra completa como invitado: ficha → carrito → cupón → checkout → seguimiento", async () => {
  const p = await paginaNueva(navegador);
  // Repone stock si corridas anteriores lo agotaron (queda en el kardex como ingreso)
  sql("select public._mover_stock(id, greatest(5 - stock, 0), 'ingreso', 'Reposición para pruebas') from variantes where sku = 'VFB-LAVANDA'");
  const stockAntes = Number(sql("select stock from variantes where sku = 'VFB-LAVANDA'"));
  await ir(p, `${BASE}/producto/vela-de-soja-flores-blancas`);
  await p.getByRole("button", { name: "Lavanda" }).click();
  await p.getByRole("button", { name: /Agregar al carrito/ }).click();
  // Se abre el mini carrito lateral con lo agregado; desde ahí se va al carrito
  const lateral = p.getByRole("dialog", { name: /Tu carrito/ });
  await lateral.getByText(/Agregaste Vela de soja Flores Blancas/).waitFor();
  await lateral.getByRole("link", { name: "Ver carrito" }).click();
  await p.waitForURL("**/carrito");
  await p.getByRole("button", { name: "Sumar uno" }).click();
  await p.waitForFunction(() => document.body.innerText.includes("$ 25.000") || document.body.innerText.includes("$ 25.000"));
  await p.getByLabel("¿Tenés un cupón?").fill("NOEXISTE");
  await p.getByRole("button", { name: "Aplicar" }).click();
  await p.getByText("El cupón no existe o no está activo").waitFor();
  await p.getByRole("link", { name: "Finalizar compra" }).click();
  await p.waitForURL("**/checkout");
  // El progreso de la compra marca el paso actual
  await p.getByRole("navigation", { name: "Progreso de la compra" }).locator('[aria-current="step"]').getByText("Datos y pago").waitFor();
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
  await p.getByRole("navigation", { name: "Progreso de la compra" }).locator('[aria-current="step"]').getByText("Confirmación").waitFor();
  const fila = sql(`select total || '|' || estado || '|' || costo_envio from pedidos where email = '${email}'`);
  assert.equal(fila, "29500.00|esperando_pago|4500.00");
  assert.equal(Number(sql("select stock from variantes where sku = 'VFB-LAVANDA'")), stockAntes - 2, "el stock bajó");
  assert.deepEqual(p.errores, []);
});

for (const [ancho, alto] of [[375, 740], [768, 1024], [1280, 900]]) {
  test(`se ve bien y sin desbordes a ${ancho}px`, async () => {
    const p = await paginaNueva(navegador, { viewport: { width: ancho, height: alto } });
    for (const ruta of ["/", "/productos", "/categoria/velas", "/producto/vela-escultura-conejito", "/carrito", "/contacto", "/preguntas-frecuentes", "/nosotros", "/ingresar"]) {
      const r = await ir(p, `${BASE}${ruta}`);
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

test("catálogo: agregar rápido abre el mini carrito y la vista rápida deja elegir opciones", async () => {
  const p = await paginaNueva(navegador);
  await ir(p, `${BASE}/productos`);
  // Una sola opción: se agrega directo desde la tarjeta
  await p.getByRole("button", { name: "Agregar Kit Margarita: vela flor y bandeja de yeso al carrito" }).click();
  const lateral = p.getByRole("dialog", { name: /Tu carrito/ });
  await lateral.getByText(/Agregaste Kit Margarita/).waitFor();
  await lateral.getByRole("button", { name: "Seguir comprando" }).click();
  await lateral.waitFor({ state: "hidden" });
  // Con variantes: abre la vista rápida, se agrega desde ahí y aparece el mini carrito
  await p.getByRole("button", { name: "Elegir opciones de Vela escultura Conejito" }).click();
  const vista = p.getByRole("dialog", { name: "Vela escultura Conejito" });
  await vista.getByRole("button", { name: /Agregar al carrito/ }).click();
  await lateral.getByText(/Agregaste Vela escultura Conejito/).waitFor();
  assert.equal(await vista.count(), 0, "la vista rápida se cierra al agregar");
  assert.deepEqual(p.errores, []);
  await p.context().close();
});

test("galería: carrusel deslizable con puntos en el celular", async () => {
  const p = await paginaNueva(navegador, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ir(p, `${BASE}/producto/kit-margarita-vela-flor-y-bandeja-de-yeso`);
  const carrusel = p.getByRole("region", { name: /Fotos de Kit Margarita/ });
  // Tocar el tercer punto lleva el carrusel a la tercera foto
  await p.getByRole("button", { name: "Ver foto 3 de 3" }).click();
  await p.waitForFunction(() => {
    const el = document.querySelector('[aria-roledescription="carrusel"]');
    return el && el.scrollLeft > el.clientWidth * 1.5;
  });
  assert.equal(await p.getByRole("button", { name: "Ver foto 3 de 3" }).getAttribute("aria-current"), "true");
  // Deslizar (desplazamiento del carrusel) actualiza el punto activo
  await carrusel.evaluate((el) => el.scrollTo({ left: 0 }));
  await p.waitForFunction(() => document.querySelector('[aria-label="Ver foto 1 de 3"]')?.getAttribute("aria-current") === "true");
  assert.deepEqual(p.errores, []);
  await p.context().close();
});

test("vistos recientemente: en la ficha (sin el producto actual) y en el carrito", async () => {
  const p = await paginaNueva(navegador);
  await ir(p, `${BASE}/producto/vela-de-soja-flores-blancas`);
  await ir(p, `${BASE}/producto/kit-margarita-vela-flor-y-bandeja-de-yeso`);
  await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const seccion = p.locator("section", { has: p.getByRole("heading", { name: "Vistos recientemente" }) });
  await seccion.getByRole("link", { name: "Vela de soja Flores Blancas" }).first().waitFor();
  assert.equal(await seccion.getByRole("link", { name: /Kit Margarita/ }).count(), 0, "no muestra el producto que se está viendo");
  await ir(p, `${BASE}/carrito`);
  await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await p.getByRole("heading", { name: "Vistos recientemente" }).waitFor();
  assert.deepEqual(p.errores, []);
  await p.context().close();
});

test("preguntas frecuentes: el buscador filtra sin importar tildes y abre las que coinciden", async () => {
  const p = await paginaNueva(navegador);
  await ir(p, `${BASE}/preguntas-frecuentes`);
  const todas = p.locator("details[data-pregunta]");
  const total = await todas.count();
  const buscador = p.getByLabel("Buscar en las preguntas");
  // Sin tilde encuentra «¿Cuánto tarda un pedido por encargo?»
  await buscador.fill("cuanto tarda");
  await p.getByText(/(pregunta coincide|preguntas coinciden)/).waitFor();
  const visibles = p.locator("details[data-pregunta]:not([hidden])");
  const n = await visibles.count();
  assert.ok(n > 0 && n < total, `filtra (${n} de ${total})`);
  assert.ok(await visibles.first().evaluate((d) => d.open), "abre las que coinciden");
  await buscador.fill("xyzxyz");
  await p.getByText("No encontramos «xyzxyz»", { exact: false }).waitFor();
  assert.deepEqual(p.errores, []);
  await p.context().close();
});

test("buscador: sugerencias mientras se escribe y navegación con el teclado", async () => {
  const p = await paginaNueva(navegador);
  await ir(p, `${BASE}/`);
  await p.getByRole("button", { name: "Buscar productos" }).click();
  const caja = p.getByRole("combobox", { name: "Buscar productos" });
  await caja.fill("flores");
  await p.getByRole("option", { name: /Vela de soja Flores Blancas/ }).waitFor();
  await p.getByRole("option", { name: /Ver (el resultado|los \d+ resultados) de «flores»/ }).waitFor();
  // Flecha abajo elige la primera sugerencia y Enter la abre
  await caja.press("ArrowDown");
  assert.ok(await caja.getAttribute("aria-activedescendant"), "la flecha marca una sugerencia");
  await caja.press("Enter");
  await p.waitForURL((u) => /^\/(producto|categoria)\//.test(u.pathname));
  assert.deepEqual(p.errores, []);
  await p.context().close();
});

test("de la portada a la ficha con transición, sin errores (nombres de transición únicos)", async () => {
  const p = await paginaNueva(navegador);
  await ir(p, `${BASE}/`);
  const tarjeta = p.locator("#titulo-destacados").locator("xpath=ancestor::section").locator("article h3 a").first();
  const nombre = (await tarjeta.innerText()).trim();
  await tarjeta.click();
  await p.waitForURL("**/producto/**");
  await p.getByRole("heading", { level: 1, name: nombre }).waitFor();
  assert.deepEqual(p.errores, []);
  await p.context().close();
});

test("zonas privadas sin sesión: la precarga del router no da error y la navegación termina en ingresar", async () => {
  // Precarga parcial como la hace el router de Next (pide el segmento de la página) hacia una zona privada,
  // sin sesión: pasa al salir de la cuenta con los enlaces de «Mis pedidos» todavía en pantalla. Antes el
  // proxy la redirigía a /ingresar, que no tiene ese segmento, y la respuesta final era un 404.
  for (const ruta of ["/cuenta/pedidos", "/cuenta/direcciones"]) {
    const segmento = `/!${Buffer.from("(tienda)").toString("base64url")}${ruta}/__PAGE__`;
    const r = await fetch(`${BASE}${ruta}?_rsc=prueba`, { headers: { RSC: "1", "Next-Router-Prefetch": "1", "Next-Router-Segment-Prefetch": segmento } });
    assert.ok(r.status < 400, `${ruta}: la precarga respondió ${r.status} (${r.url.replace(BASE, "")})`);
  }
  // Navegación dentro de la app (sin recargar): la página exige la sesión y lleva a ingresar
  const p = await paginaNueva(navegador);
  await ir(p, `${BASE}/productos`);
  const enlace = p.locator("footer").getByRole("link", { name: "Mis pedidos" });
  await enlace.scrollIntoViewIfNeeded();
  await enlace.click();
  await p.waitForURL((u) => u.pathname === "/ingresar", { timeout: 15000 });
  assert.equal(new URL(p.url()).searchParams.get("siguiente"), "/cuenta/pedidos");
  assert.deepEqual(p.errores, []);
  await p.context().close();
});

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
