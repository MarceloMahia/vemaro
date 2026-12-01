// Permisos del sistema (los mismos códigos que la tabla `permisos`). Única fuente para el código.

export const PERMISOS = {
  panel: "panel.ver",
  reportes: "reportes.ver",
  productos: "productos.gestionar",
  categorias: "categorias.gestionar",
  inventario: "inventario.gestionar",
  pedidos: "pedidos.gestionar",
  clientesVer: "clientes.ver",
  clientesGestionar: "clientes.gestionar",
  promociones: "promociones.gestionar",
  contenido: "contenido.gestionar",
  configuracion: "configuracion.gestionar",
  usuarios: "usuarios.gestionar",
  auditoria: "auditoria.ver",
} as const;

export type Permiso = (typeof PERMISOS)[keyof typeof PERMISOS];

export type ItemMenu = { href: string; nombre: string; icono: string; permiso: Permiso; exacto?: boolean };
export type GrupoMenu = { nombre: string; items: ItemMenu[] };

/** Menú del panel. Cada ítem se muestra solo si la sesión tiene el permiso (y el servidor lo vuelve a verificar). */
export const MENU_PANEL: GrupoMenu[] = [
  {
    nombre: "General",
    items: [{ href: "/admin", nombre: "Resumen", icono: "inicio", permiso: PERMISOS.panel, exacto: true }],
  },
  {
    nombre: "Ventas",
    items: [
      { href: "/admin/pedidos", nombre: "Pedidos", icono: "pedidos", permiso: PERMISOS.pedidos },
      { href: "/admin/clientes", nombre: "Clientes", icono: "clientes", permiso: PERMISOS.clientesVer },
      { href: "/admin/mensajes", nombre: "Mensajes", icono: "mensajes", permiso: PERMISOS.clientesVer },
    ],
  },
  {
    nombre: "Catálogo",
    items: [
      { href: "/admin/productos", nombre: "Productos", icono: "productos", permiso: PERMISOS.productos },
      { href: "/admin/categorias", nombre: "Categorías", icono: "categorias", permiso: PERMISOS.categorias },
      { href: "/admin/atributos", nombre: "Atributos", icono: "atributos", permiso: PERMISOS.productos },
      { href: "/admin/inventario", nombre: "Inventario", icono: "inventario", permiso: PERMISOS.inventario },
    ],
  },
  {
    nombre: "Marketing",
    items: [
      { href: "/admin/promociones", nombre: "Promociones", icono: "promociones", permiso: PERMISOS.promociones },
      { href: "/admin/cupones", nombre: "Cupones", icono: "cupones", permiso: PERMISOS.promociones },
      { href: "/admin/suscriptores", nombre: "Suscriptores", icono: "suscriptores", permiso: PERMISOS.clientesVer },
    ],
  },
  {
    nombre: "Sitio",
    items: [
      { href: "/admin/contenido", nombre: "Contenido", icono: "contenido", permiso: PERMISOS.contenido },
      { href: "/admin/configuracion", nombre: "Configuración", icono: "configuracion", permiso: PERMISOS.configuracion },
    ],
  },
  {
    nombre: "Sistema",
    items: [
      { href: "/admin/usuarios", nombre: "Usuarios y permisos", icono: "usuarios", permiso: PERMISOS.usuarios },
      { href: "/admin/auditoria", nombre: "Auditoría", icono: "auditoria", permiso: PERMISOS.auditoria },
    ],
  },
];

export function menuPara(permisos: readonly string[]): GrupoMenu[] {
  return MENU_PANEL.map((g) => ({ ...g, items: g.items.filter((i) => permisos.includes(i.permiso)) })).filter(
    (g) => g.items.length > 0,
  );
}
