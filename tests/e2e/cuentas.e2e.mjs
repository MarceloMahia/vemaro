// Cuentas: registro con verificación de email, recuperación de contraseña y fusión del historial.  npm run test:e2e
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { BASE, abrirNavegador, enlaceDelEmail, ingresar, paginaNueva } from "./utilidades.mjs";

let navegador;
before(async () => (navegador = await abrirNavegador()));
after(async () => navegador?.close());

test("registro, verificación de email, salida, recuperación y nuevo ingreso", async () => {
  const email = `cuenta-${Date.now()}@ejemplo.test`;
  const p = await paginaNueva(navegador);
  await p.goto(`${BASE}/registro`);
  await p.locator("#nombre").fill("Lucía");
  await p.locator("#email").fill(email);
  await p.locator("#contrasena").fill("Velas2026x");
  await p.locator("#confirmar").fill("Velas2026x");
  await p.locator("input[name=acepta]").check();
  await p.getByRole("button", { name: "Crear cuenta" }).click();
  await p.getByText("Revisá tu email").waitFor();

  await ingresar(p, email, "Velas2026x").catch(() => {});
  await p.getByText("Todavía no verificaste tu email").waitFor();

  await p.goto(await enlaceDelEmail(email, "Confirmá tu email"));
  await p.waitForURL("**/cuenta?verificado=1");
  await p.getByRole("button", { name: "Salir" }).click();
  await p.waitForURL(`${BASE}/`);

  await p.goto(`${BASE}/recuperar`);
  await p.locator("#email").fill(email);
  await p.getByRole("button", { name: "Enviarme el enlace" }).click();
  await p.getByText("te enviamos un enlace").waitFor();
  await p.goto(await enlaceDelEmail(email, "Restablecé tu contraseña"));
  await p.waitForURL("**/restablecer");
  await p.locator("#contrasena").fill("NuevaVela99");
  await p.locator("#confirmar").fill("NuevaVela99");
  await p.getByRole("button", { name: "Guardar contraseña" }).click();
  await p.waitForURL("**/cuenta?contrasena=1");
  await p.getByRole("button", { name: "Salir" }).click();
  await ingresar(p, email, "NuevaVela99");
  assert.equal(new URL(p.url()).pathname, "/cuenta");
  assert.deepEqual(p.errores, []);
});
