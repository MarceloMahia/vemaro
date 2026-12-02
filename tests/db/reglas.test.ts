/**
 * Pruebas de seguridad (RLS) y reglas de negocio en el Postgres real de Supabase local.
 * Cada prueba corre dentro de una transacción que se revierte: la base queda como estaba.
 *
 *   npx supabase start && npx supabase db reset   (carga migraciones + datos de demo)
 *   npm run test:db
 */
import { Client } from "pg";
import { afterAll, beforeAll, beforeEach, afterEach, describe, expect, it } from "vitest";

const URL_DB = process.env.SUPABASE_DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
const ID = {
  admin: "00000000-0000-4000-a000-000000000001",
  gestor: "00000000-0000-4000-a000-000000000002",
  cliente: "00000000-0000-4000-a000-000000000003",
};

// ¿Está levantada la base local con las migraciones y los datos de demo?
const disponible = await (async () => {
  const c = new Client({ connectionString: URL_DB });
  try {
    await c.connect();
    const r = await c.query("select count(*)::int as n from public.perfiles where id = $1", [ID.admin]);
    return r.rows[0].n === 1;
  } catch {
    return false;
  } finally {
    await c.end().catch(() => {});
  }
})();

let db: Client;

beforeAll(async () => {
  if (!disponible) return;
  db = new Client({ connectionString: URL_DB });
  await db.connect();
});
afterAll(async () => {
  await db?.end().catch(() => {});
});
beforeEach(async () => {
  if (!disponible) return;
  await db.query("begin");
  // Stock suficiente para las pruebas, aunque otras corridas lo hayan consumido (se revierte al final)
  await db.query(
    "select public._mover_stock(id, greatest(20 - stock, 0), 'ingreso', 'Reposición para pruebas') from public.variantes where sku = any($1)",
    [["NAV-CANELA", "BAN-BLANCO", "VFB-FLORES", "VFB-VAINILLA", "MAC-CH"]],
  );
});
afterEach(async () => {
  if (disponible) await db.query("rollback");
});

/** Ejecuta SQL como lo haría la API de Supabase con la sesión de `usuario` (o como visitante anónimo). */
async function como<T = Record<string, unknown>>(usuario: string | null, sql: string, params: unknown[] = []): Promise<T[]> {
  await db.query("savepoint paso");
  try {
    await db.query("select set_config('request.jwt.claims', $1, true)", [usuario ? JSON.stringify({ sub: usuario, role: "authenticated" }) : ""]);
    await db.query(`set local role ${usuario ? "authenticated" : "anon"}`);
    const r = await db.query(sql, params);
    await db.query("reset role");
    await db.query("release savepoint paso");
    return r.rows as T[];
  } catch (e) {
    await db.query("rollback to savepoint paso");
    await db.query("reset role");
    throw e;
  }
}
const uno = async <T = Record<string, unknown>>(u: string | null, sql: string, p: unknown[] = []) => (await como<T>(u, sql, p))[0];
const sinRol = async (sql: string, p: unknown[] = []) => (await db.query(sql, p)).rows;

async function variante(sku: string) {
  return (await sinRol("select id, stock from public.variantes where sku = $1", [sku]))[0] as { id: string; stock: number };
}

/** Arma un carrito de invitado y confirma el pedido (todo con el rol anónimo, como la tienda). */
async function pedidoInvitado(items: [string, number][], extra: Record<string, unknown> = {}, cupon?: string) {
  const token = (await sinRol("select gen_random_uuid() as t"))[0].t as string;
  for (const [vid, n] of items) await como(null, "select public.carrito_agregar($1, $2, $3, '')", [token, vid, n]);
  if (cupon) await como(null, "select public.carrito_cupon($1, $2)", [token, cupon]);
  const datos = { nombre: "Prueba", email: "prueba@ejemplo.test", telefono: "11 5555-0000", metodo_entrega: "retiro", metodo_pago: "efectivo", ...extra };
  return (await uno<{ r: { id: string; numero: number; total: number; estado: string } }>(null, "select public.crear_pedido($1, $2) as r", [token, datos])).r;
}

describe.runIf(disponible)("seguridad por rol (RLS)", () => {
  it("un visitante no puede leer pedidos, clientes, cupones, carritos ni auditoría", async () => {
    for (const tabla of ["pedidos", "clientes", "cupones", "carritos", "auditoria", "movimientos_stock"]) {
      await expect(como(null, `select * from public.${tabla} limit 1`), tabla).rejects.toThrow(/permission denied/);
    }
  });

  it("un visitante solo ve productos publicados", async () => {
    const r = await uno<{ r: { items: { nombre: string }[] } }>(null, "select public.catalogo_buscar('{\"por_pagina\":48}') as r");
    const nombres = r.r.items.map((i) => i.nombre);
    expect(nombres).toContain("Vela de soja Flores Blancas");
    expect(nombres).not.toContain("Difusor de varillas (en desarrollo)");
    const filas = await como(null, "select nombre from public.productos where estado <> 'publicado'");
    expect(filas).toHaveLength(0);
  });

  it("un cliente no puede tocar el catálogo ni su propio rol", async () => {
    await expect(como(ID.cliente, "update public.productos set precio = 1")).rejects.toThrow(/permission denied/);
    const actualizados = await como(ID.cliente, "update public.productos set destacado = true returning id");
    expect(actualizados).toHaveLength(0);
    await expect(como(ID.cliente, "update public.perfiles set rol = 'admin' where id = $1", [ID.cliente])).rejects.toThrow(/permission denied/);
    await expect(como(ID.cliente, "select public.guardar_producto('{\"variantes\":[{}]}')")).rejects.toThrow(/No tenés permiso/);
    await expect(como(ID.cliente, "select public.asignar_rol($1, 'admin')", [ID.cliente])).rejects.toThrow(/No tenés permiso/);
  });

  it("el stock no se puede editar directo: solo por el kardex", async () => {
    await expect(como(ID.admin, "update public.variantes set stock = 999")).rejects.toThrow(/permission denied/);
    const v = await variante("VFB-FLORES");
    const nuevo = await uno<{ s: number }>(ID.gestor, "select public.registrar_movimiento_stock($1, 'ingreso', 5, 'Nueva tanda') as s", [v.id]);
    expect(nuevo.s).toBe(v.stock + 5);
    const mov = (await sinRol("select tipo, cantidad, usuario_id from public.movimientos_stock where variante_id = $1 order by id desc limit 1", [v.id]))[0];
    expect(mov).toMatchObject({ tipo: "ingreso", cantidad: 5, usuario_id: ID.gestor });
    await expect(como(ID.gestor, "select public.registrar_movimiento_stock($1, 'egreso', 9999, 'rotura')", [v.id])).rejects.toThrow(/Stock insuficiente/);
  });

  it("el gestor gestiona productos y pedidos pero no la configuración ni los usuarios", async () => {
    const r = await uno<{ r: { id: string } }>(ID.gestor, `select public.guardar_producto('{"nombre":"Prueba gestor","precio":100,"variantes":[{"stock":2}]}') as r`);
    expect(r.r.id).toBeTruthy();
    expect(await como(ID.gestor, "update public.configuracion set nombre_comercial = 'Otra' returning id")).toHaveLength(0);
    expect(await como(ID.gestor, "update public.bloques_contenido set titulo = 'x' returning clave")).toHaveLength(0);
    await expect(como(ID.gestor, "select * from public.cupones")).resolves.toHaveLength(0);
    await expect(como(ID.gestor, "select public.guardar_permisos_rol('gestor', array['usuarios.gestionar'])")).rejects.toThrow(/No tenés permiso/);
  });

  it("nunca se queda sin administradores y nadie cambia su propio rol", async () => {
    await expect(como(ID.admin, "select public.asignar_rol($1, 'cliente')", [ID.admin])).rejects.toThrow(/al menos un administrador|propio rol/);
    await como(ID.admin, "select public.asignar_rol($1, 'admin')", [ID.gestor]);
    await expect(como(ID.admin, "select public.asignar_rol($1, 'cliente')", [ID.admin])).rejects.toThrow(/propio rol/);
  });

  it("cada cliente ve solo sus pedidos", async () => {
    const pedidos = await uno<{ r: unknown[] }>(ID.cliente, "select public.mis_pedidos() as r");
    expect(pedidos.r).toEqual([]);
    const ajeno = (await sinRol("select id from public.pedidos limit 1"))[0].id;
    expect((await uno<{ r: unknown }>(ID.cliente, "select public.mi_pedido($1) as r", [ajeno])).r).toBeNull();
  });

  it("solo el equipo puede subir imágenes al bucket", async () => {
    await expect(como(null, "insert into storage.objects (bucket_id, name) values ('catalogo', 'x.webp')")).rejects.toThrow();
    await expect(como(ID.cliente, "insert into storage.objects (bucket_id, name) values ('catalogo', 'x.webp')")).rejects.toThrow(/row-level security/);
  });
});

describe.runIf(disponible)("reglas de negocio", () => {
  it("el precio lo calcula la base: el mejor entre promocional y promoción automática", async () => {
    // Conejito: precio 6800, promocional 5900, sin promoción automática → 5900
    const v = await variante("VEC-ROSA");
    const p1 = await uno<{ precio_final: string; precio_lista: string }>(ID.admin, "select * from public.precio_variante($1)", [v.id]);
    expect(Number(p1.precio_lista)).toBe(6800);
    expect(Number(p1.precio_final)).toBe(5900);
    // Una promoción del 20 % para toda la tienda gana (5440 < 5900)
    await sinRol("insert into public.promociones (nombre, tipo, valor, alcance) values ('Test 20', 'porcentaje', 20, 'todo')");
    const p2 = await uno<{ precio_final: string; promocion_nombre: string }>(ID.admin, "select * from public.precio_variante($1)", [v.id]);
    expect(Number(p2.precio_final)).toBe(5440);
    expect(p2.promocion_nombre).toBe("Test 20");
  });

  it("crear_pedido usa el precio vigente, descuenta stock y registra la venta", async () => {
    const v = await variante("NAV-CANELA");
    const pedido = await pedidoInvitado([[v.id, 2]]);
    expect(Number(pedido.total)).toBe(27000);
    expect(pedido.estado).toBe("pendiente");
    expect((await variante("NAV-CANELA")).stock).toBe(v.stock - 2);
    const item = (await sinRol("select precio_unitario, cantidad from public.pedido_items where pedido_id = $1", [pedido.id]))[0];
    expect(item).toMatchObject({ precio_unitario: "13500.00", cantidad: 2 });
    const mov = (await sinRol("select tipo, cantidad from public.movimientos_stock where pedido_id = $1", [pedido.id]))[0];
    expect(mov).toMatchObject({ tipo: "venta", cantidad: -2 });
  });

  it("no se vende más stock del que hay (productos con stock inmediato)", async () => {
    const v = await variante("VFB-VAINILLA");
    const token = (await sinRol("select gen_random_uuid() as t"))[0].t;
    await expect(como(null, "select public.carrito_agregar($1, $2, $3, '')", [token, v.id, v.stock + 1])).rejects.toThrow(/Solo hay|agotado/);
  });

  it("los productos mixtos venden el stock y fabrican el resto", async () => {
    const v = await variante("VEC-ROSA");
    const pedido = await pedidoInvitado([[v.id, v.stock + 2]]);
    const item = (await sinRol("select cantidad, cantidad_a_fabricar from public.pedido_items where pedido_id = $1", [pedido.id]))[0];
    expect(item.cantidad_a_fabricar).toBe(2);
    expect((await variante("VEC-ROSA")).stock).toBe(0);
  });

  it("cancelar devuelve el stock y exige motivo; las transiciones inválidas se rechazan", async () => {
    const v = await variante("BAN-BLANCO");
    const pedido = await pedidoInvitado([[v.id, 3]]);
    await expect(como(ID.gestor, "select public.cambiar_estado_pedido($1, 'entregado')", [pedido.id])).rejects.toThrow(/No se puede pasar/);
    await expect(como(ID.gestor, "select public.cambiar_estado_pedido($1, 'cancelado')", [pedido.id])).rejects.toThrow(/motivo/);
    await expect(como(ID.cliente, "select public.cambiar_estado_pedido($1, 'cancelado', 'x')", [pedido.id])).rejects.toThrow(/No tenés permiso/);
    await como(ID.gestor, "select public.cambiar_estado_pedido($1, 'cancelado', 'Prueba')", [pedido.id]);
    expect((await variante("BAN-BLANCO")).stock).toBe(v.stock);
    const hist = await sinRol("select estado_nuevo from public.pedido_historial where pedido_id = $1 order by id", [pedido.id]);
    expect(hist.map((h) => h.estado_nuevo)).toEqual(["pendiente", "cancelado"]);
  });

  it("cupones: mínimo de compra y un uso por cliente", async () => {
    const v = await variante("NAV-CANELA");
    const conCupon = await pedidoInvitado([[v.id, 1]], {}, "BIENVENIDA10");
    expect(Number(conCupon.total)).toBe(12150);
    await expect(pedidoInvitado([[v.id, 1]], {}, "BIENVENIDA10")).rejects.toThrow(/Ya usaste este cupón/);
    const mac = await variante("MAC-CH");
    await expect(pedidoInvitado([[mac.id, 1]], { email: "otra@ejemplo.test" }, "BIENVENIDA10")).rejects.toThrow(/Válido para compras desde/);
  });

  it("el envío exige dirección y respeta el envío gratis desde un monto", async () => {
    const v = await variante("NAV-CANELA");
    await expect(pedidoInvitado([[v.id, 1]], { metodo_entrega: "envio_domicilio", metodo_pago: "transferencia" })).rejects.toThrow(/dirección/);
    const dir = { calle: "Corrientes", numero: "1234", ciudad: "CABA", provincia: "CABA", codigo_postal: "C1043" };
    const conEnvio = await pedidoInvitado([[v.id, 1]], { metodo_entrega: "envio_domicilio", metodo_pago: "transferencia", direccion: dir });
    expect(Number(conEnvio.total)).toBe(13500 + 4500);
    expect(conEnvio.estado).toBe("esperando_pago");
    const gratis = await pedidoInvitado([[v.id, 5]], { metodo_entrega: "envio_domicilio", metodo_pago: "transferencia", direccion: dir, email: "otro@ejemplo.test" });
    expect(Number(gratis.total)).toBe(67500);
  });

  it("el efectivo es solo para retiro", async () => {
    const v = await variante("NAV-CANELA");
    const dir = { calle: "Corrientes", numero: "1234", ciudad: "CABA", provincia: "CABA", codigo_postal: "C1043" };
    await expect(pedidoInvitado([[v.id, 1]], { metodo_entrega: "envio_domicilio", metodo_pago: "efectivo", direccion: dir })).rejects.toThrow(/solo está disponible para retiro/);
  });

  it("las categorías no forman ciclos y las promociones por categoría alcanzan a las subcategorías", async () => {
    const velas = (await sinRol("select id from public.categorias where slug = 'velas'"))[0].id;
    const aromaticas = (await sinRol("select id from public.categorias where slug = 'velas-aromaticas'"))[0].id;
    await expect(como(ID.admin, "update public.categorias set padre_id = $1 where id = $2", [aromaticas, velas])).rejects.toThrow(/subcategorías/);
    const promo = (await sinRol("insert into public.promociones (nombre, tipo, valor, alcance) values ('Velas 50', 'porcentaje', 50, 'categorias') returning id"))[0].id;
    await sinRol("insert into public.promocion_categorias values ($1, $2)", [promo, velas]);
    const v = await variante("VFB-FLORES");
    expect(Number((await uno<{ precio_final: string }>(ID.admin, "select * from public.precio_variante($1)", [v.id])).precio_final)).toBe(6250);
  });

  it("la auditoría registra quién cambió qué", async () => {
    await como(ID.admin, "update public.configuracion set eslogan = 'Eslogan de prueba' where id = 1");
    const a = (await sinRol("select accion, usuario_email, despues from public.auditoria where tabla = 'configuracion' order by id desc limit 1"))[0];
    expect(a).toMatchObject({ accion: "UPDATE", usuario_email: "admin@vemaro.test" });
    expect(a.despues).toEqual({ eslogan: "Eslogan de prueba" });
  });

  it("un producto con pedidos no se puede eliminar (se archiva)", async () => {
    const id = (await sinRol("select v.producto_id from public.pedido_items pi join public.variantes v on v.id = pi.variante_id limit 1"))[0].producto_id;
    await expect(como(ID.admin, "select public.eliminar_producto($1)", [id])).rejects.toThrow(/archivalo/);
  });

  it("el formulario de contacto tiene tope por email y tope general (antispam)", async () => {
    const mensaje = (email: string) => JSON.stringify({ nombre: "Prueba", email, mensaje: "Hola, una consulta." });
    // Un visitante puede escribir, pero no más de 5 veces por hora con el mismo email
    for (let i = 0; i < 5; i++) await como(null, "select public.enviar_mensaje_contacto($1::jsonb)", [mensaje("repite@ejemplo.com")]);
    await expect(como(null, "select public.enviar_mensaje_contacto($1::jsonb)", [mensaje("repite@ejemplo.com")])).rejects.toThrow(/varios mensajes/);
    // Un bot que cambia de email choca con el tope general de 30 cada 10 minutos
    await sinRol(
      "insert into public.mensajes_contacto (nombre, email, mensaje) select 'Bot', 'bot' || g || '@ejemplo.com', 'spam spam' from generate_series(1, 30) g",
    );
    await expect(como(null, "select public.enviar_mensaje_contacto($1::jsonb)", [mensaje("nuevo@ejemplo.com")])).rejects.toThrow(/muchos mensajes/);
  });
});

describe.runIf(!disponible)("base de datos local", () => {
  it.skip("no disponible: levantá Supabase local para correr estas pruebas", () => {});
});
