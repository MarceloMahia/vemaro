import { z } from "zod";

// DTO del formulario de producto. Lo valida el navegador (mensajes inmediatos) y el servidor; guardar_producto() vuelve a validar.

const dinero = z.number({ error: "Ingresá un número" }).min(0, "No puede ser negativo").max(99_999_999, "Demasiado alto");
const dineroOpcional = dinero.nullable();

export const esquemaVariante = z.object({
  id: z.string().uuid().nullable().optional(),
  nombre: z.string().trim().max(120).optional().default(""),
  sku: z
    .string()
    .trim()
    .max(40)
    .regex(/^([A-Za-z0-9._-]+)?$/, "SKU: solo letras, números, punto, guion y guion bajo")
    .optional()
    .default(""),
  precio: dineroOpcional.optional(),
  precio_promocional: dineroOpcional.optional(),
  stock: z.number().int("El stock debe ser entero").min(0, "El stock no puede ser negativo").max(100000).nullable().optional(),
  stock_minimo: z.number().int().min(0).max(100000).optional().default(0),
  activa: z.boolean().default(true),
  valores: z.array(z.object({ atributo_id: z.string().uuid(), valor_id: z.string().uuid() })).default([]),
  imagen_indice: z.number().int().min(0).nullable().optional(),
});

export const esquemaProducto = z
  .object({
    id: z.string().uuid().nullable().optional(),
    nombre: z.string().trim().min(2, "El nombre debe tener al menos 2 caracteres").max(120, "Máximo 120 caracteres"),
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .max(80)
      .regex(/^([a-z0-9]+(-[a-z0-9]+)*)?$/, "Dirección web: solo minúsculas, números y guiones")
      .optional()
      .default(""),
    descripcion_corta: z.string().trim().max(300, "Máximo 300 caracteres").optional().default(""),
    descripcion: z.string().trim().max(10000, "Máximo 10.000 caracteres").optional().default(""),
    precio: dinero,
    precio_promocional: dineroOpcional,
    estado: z.enum(["borrador", "publicado", "archivado"]),
    destacado: z.boolean(),
    modo_stock: z.enum(["inmediato", "bajo_pedido", "mixto"]),
    dias_elaboracion: z.number().int().min(0).max(365).nullable(),
    personalizable: z.boolean(),
    personalizacion_instrucciones: z.string().trim().max(500).optional().default(""),
    personalizacion_obligatoria: z.boolean(),
    etiquetas: z.array(z.string().trim().min(1).max(40)).max(20, "Máximo 20 etiquetas"),
    seo_titulo: z.string().trim().max(70, "El título SEO tiene un máximo de 70 caracteres").optional().default(""),
    seo_descripcion: z.string().trim().max(170, "La descripción SEO tiene un máximo de 170 caracteres").optional().default(""),
    categorias: z.array(z.string().uuid()).max(20),
    categoria_principal: z.string().uuid().nullable(),
    atributos: z.array(z.object({ atributo_id: z.string().uuid(), valor_ids: z.array(z.string().uuid()).default([]), valor_texto: z.string().trim().max(120).optional().default("") })),
    imagenes: z
      .array(z.object({ id: z.string().uuid().nullable().optional(), url: z.string().min(1).max(1000), ruta: z.string().max(500).nullable().optional(), alt: z.string().trim().max(200).optional().default(""), ancho: z.number().int().nullable().optional(), alto: z.number().int().nullable().optional() }))
      .max(20, "Máximo 20 fotos por producto"),
    variantes: z.array(esquemaVariante).min(1, "El producto necesita al menos una variante").max(100, "Máximo 100 variantes"),
  })
  .superRefine((p, ctx) => {
    if (p.precio_promocional !== null && p.precio_promocional >= p.precio) {
      ctx.addIssue({ code: "custom", path: ["precio_promocional"], message: "El precio promocional tiene que ser menor que el precio" });
    }
    if (p.estado === "publicado" && p.categorias.length === 0) {
      ctx.addIssue({ code: "custom", path: ["categorias"], message: "Elegí al menos una categoría para publicar" });
    }
    if (p.personalizacion_obligatoria && !p.personalizable) {
      ctx.addIssue({ code: "custom", path: ["personalizacion_obligatoria"], message: "Activá «personalizable» primero" });
    }
    p.variantes.forEach((v, i) => {
      if (v.precio_promocional != null && v.precio != null && v.precio_promocional >= v.precio) {
        ctx.addIssue({ code: "custom", path: ["variantes", i, "precio_promocional"], message: "Tiene que ser menor que el precio de la variante" });
      }
    });
    const skus = p.variantes.map((v) => v.sku).filter(Boolean);
    if (new Set(skus).size !== skus.length) ctx.addIssue({ code: "custom", path: ["variantes"], message: "Hay SKU repetidos entre variantes" });
  });

export type DatosProducto = z.infer<typeof esquemaProducto>;
export type DatosVariante = z.infer<typeof esquemaVariante>;
