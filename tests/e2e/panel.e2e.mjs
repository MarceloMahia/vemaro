// Panel: alta de producto con foto, precio, permisos y ciclo de un pedido.  npm run test:e2e
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { after, before, test } from "node:test";
import { BASE, abrirNavegador, crearPedidoDePrueba, ingresar, paginaNueva, sql } from "./utilidades.mjs";

const FOTO = fileURLToPath(new URL("./foto-prueba.jpg", import.meta.url));
let navegador;
before(async () => (navegador = await abrirNavegador()));
after(async () => navegador?.close());

test("el gestor crea un producto con foto, aparece en la tienda y el cambio de precio se refleja", async () => {
  const p = await paginaNueva(navegador);
  await ingresar(p, "gestor@vemaro.test");
  await p.goto(`${BASE}/admin/productos/nuevo`, { waitUntil: "networkidle" });
  const nombre = `Vela E2E ${Date.now().toString().slice(-6)}`;
  await p.getByPlaceholder("Ej.: Vela de soja Flores Blancas").fill(nombre);
  await p.locator('input[type="file"]').setInputFiles(FOTO);
  await p.getByText("Principal", { exact: true }).waitFor({ timeout: 20000 });
  await p.getByLabel("Texto alternativo de la foto 1").fill("Vela de prueba");
  await p.locator('label:has-text("Precio") input[type=number]').first().fill("9900");
  await p.getByLabel("Aromáticas").check();
  await p.locator('label:has-text("Stock inicial") input').fill("4");
  await p.getByRole("button", { name: "Guardar y publicar" }).click();
  await p.waitForURL("**/admin/productos/*?guardado=1", { timeout: 20000 });
  const slug = (await p.getByRole("link", { name: /Ver en la tienda/ }).getAttribute("href")).split("/producto/")[1];

  const visitante = await paginaNueva(navegador);
  await visitante.goto(`${BASE}/categoria/velas`, { waitUntil: "networkidle" });
  assert.ok(await visitante.getByRole("link", { name: nombre }).count(), "aparece en la categoría padre");
  await visitante.goto(`${BASE}/producto/${slug}`, { waitUntil: "networkidle" });
  assert.match(await visitante.locator("main").textContent(), /\$\s?9\.900/);
  const img = visitante.locator('main img[alt="Vela de prueba"]').first();
  assert.ok(await img.evaluate((el) => el.complete && el.naturalWidth > 0), "la imagen subida se carga");

  await p.locator('label:has-text("Precio") input[type=number]').first().fill("11200");
  await p.getByRole("button", { name: "Guardar cambios" }).click();
  await p.getByText("Cambios guardados. Ya se ven en la tienda.").waitFor({ timeout: 15000 });
  await visitante.goto(`${BASE}/producto/${slug}`, { waitUntil: "networkidle" });
  assert.match(await visitante.locator("main").textContent(), /\$\s?11\.200/);
  assert.equal(sql(`select v.stock from variantes v join productos p on p.id = v.producto_id where p.slug = '${slug}'`), "4");
  assert.deepEqual(p.errores, []);
});

test("los permisos se validan en el servidor", async () => {
  const cliente = await paginaNueva(navegador);
  await ingresar(cliente, "cliente@vemaro.test");
  await cliente.goto(`${BASE}/admin`);
  assert.equal(new URL(cliente.url()).pathname, "/cuenta", "un cliente no entra al panel");
  const respuesta = await cliente.request.post(`${BASE}/api/admin/imagenes`, { multipart: { carpeta: "productos" } });
  assert.equal(respuesta.status(), 403, "ni puede subir imágenes");

  const gestor = await paginaNueva(navegador);
  await ingresar(gestor, "gestor@vemaro.test");
  for (const ruta of ["/admin/configuracion", "/admin/usuarios", "/admin/contenido", "/admin/cupones"]) {
    await gestor.goto(`${BASE}${ruta}`, { waitUntil: "networkidle" });
    assert.equal(new URL(gestor.url()).search, "?sin_permiso=1", `${ruta} está vedada al gestor`);
  }
  assert.equal(await gestor.getByRole("link", { name: "Configuración" }).count(), 0, "ni aparece en su menú");

  const anonimo = await paginaNueva(navegador);
  await anonimo.goto(`${BASE}/admin/productos`);
  assert.equal(new URL(anonimo.url()).pathname, "/ingresar");
});

test("ciclo de un pedido: pago confirmado, preparación, envío, entrega y cancelación con devolución de stock", async () => {
  const p = await paginaNueva(navegador);
  await ingresar(p, "admin@vemaro.test");
  const id = crearPedidoDePrueba({ envio: true });
  assert.equal(sql(`select estado from pedidos where id = '${id}'`), "esperando_pago");
  const pasar = async (estado, nota) => {
    await p.goto(`${BASE}/admin/pedidos/${id}`, { waitUntil: "networkidle" });
    await p.getByRole("radio", { name: new RegExp(estado) }).check();
    if (nota) await p.locator("input[name=nota]").fill(nota);
    await p.getByRole("button", { name: new RegExp(`Pasar a «${estado}»`) }).click();
    await p.getByText("Estado actualizado.").first().waitFor({ timeout: 15000 });
  };
  await pasar("Pago confirmado", "Transferencia recibida");
  await pasar("En preparación");
  await pasar("Enviado");
  await pasar("Entregado");
  assert.equal(sql(`select estado || '/' || estado_pago from pedidos where id = '${id}'`), "entregado/aprobado");

  const stockAntes = Number(sql("select stock from variantes where sku = 'NAV-CANELA'"));
  const otro = crearPedidoDePrueba({ cantidad: 2 });
  assert.equal(Number(sql("select stock from variantes where sku = 'NAV-CANELA'")), stockAntes - 2, "el pedido descontó stock");
  await p.goto(`${BASE}/admin/pedidos/${otro}`, { waitUntil: "networkidle" });
  await p.getByRole("radio", { name: /Cancelado/ }).check();
  await p.locator("input[name=nota]").fill("Prueba automática");
  await p.getByRole("button", { name: /Pasar a «Cancelado»/ }).click();
  await p.getByText("Estado actualizado.").first().waitFor({ timeout: 15000 });
  assert.equal(Number(sql("select stock from variantes where sku = 'NAV-CANELA'")), stockAntes, "el stock vuelve al cancelar");
  assert.deepEqual(p.errores, []);
});
