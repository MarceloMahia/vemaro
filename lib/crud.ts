import { z } from "zod";
import type { Permiso } from "@/lib/auth/permisos";
import {
  casilla, colorHex, entero, enteroOpcional, fechaOpcional, precio, precioOpcional, slug, texto, textoOpcional, urlOpcional,
} from "@/lib/validaciones/comunes";

/**
 * Registro de tablas editables con el CRUD genérico del panel. Solo estas tablas se pueden tocar por esta vía,
 * cada una con su permiso, su esquema (DTO) y la etiqueta de caché que se invalida al guardar.
 * La RLS de cada tabla vuelve a exigir el permiso en la base.
 */
export type DefinicionTabla = {
  permiso: Permiso;
  esquema: z.ZodType<Record<string, unknown>>;
  etiqueta: "catalogo" | "contenido" | "config";
  clave: "id" | "codigo";
  orden?: boolean;
  relaciones?: { campo: string; tabla: string; columnaPropia: string; columnaOtra: string }[];
};

const urlImagen = z.string().trim().min(1, "Subí una imagen").max(1000).refine((v) => /^(https:\/\/|http:\/\/127\.0\.0\.1|http:\/\/localhost|\/(?!\/))/.test(v), "Imagen inválida");
const idsUuid = z.preprocess((v) => (v === undefined || v === "" ? [] : Array.isArray(v) ? v : [v]), z.array(z.string().uuid()).max(500));
const codigo = z.string().trim().toLowerCase().regex(/^[a-z][a-z0-9_]{1,30}$/, "Código: minúsculas, números y guion bajo (empieza con letra)");

export const TABLAS = {
  banners: {
    permiso: "contenido.gestionar", etiqueta: "contenido", clave: "id", orden: true,
    esquema: z.object({
      titulo: texto(2, 120, "el título"), subtitulo: textoOpcional(300), imagen_url: urlImagen, imagen_movil_url: urlOpcional,
      enlace_texto: textoOpcional(40), enlace_url: urlOpcional, activo: casilla, desde: fechaOpcional, hasta: fechaOpcional,
    }),
  },
  galeria: {
    permiso: "contenido.gestionar", etiqueta: "contenido", clave: "id", orden: true,
    esquema: z.object({ imagen_url: urlImagen, titulo: textoOpcional(120), descripcion: textoOpcional(300), activo: casilla }),
  },
  testimonios: {
    permiso: "contenido.gestionar", etiqueta: "contenido", clave: "id", orden: true,
    esquema: z.object({
      nombre: texto(2, 80, "el nombre"), ubicacion: textoOpcional(80), texto: texto(5, 600, "el testimonio"),
      calificacion: entero(1, 5, "la calificación"), imagen_url: urlOpcional, activo: casilla,
    }),
  },
  preguntas_frecuentes: {
    permiso: "contenido.gestionar", etiqueta: "contenido", clave: "id", orden: true,
    esquema: z.object({ pregunta: texto(5, 200, "la pregunta"), respuesta: texto(2, 3000, "la respuesta"), grupo: textoOpcional(40), activo: casilla }),
  },
  cupones: {
    permiso: "promociones.gestionar", etiqueta: "catalogo", clave: "id",
    esquema: z
      .object({
        codigo: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,30}$/, "Código: 3 a 30 letras, números, guion o guion bajo"),
        descripcion: textoOpcional(200), tipo: z.enum(["porcentaje", "monto"]), valor: precio("el valor"),
        minimo_compra: precio("el mínimo de compra"), envio_gratis: casilla, usos_maximos: enteroOpcional(1, 1_000_000, "los usos máximos"),
        usos_por_cliente: enteroOpcional(1, 1000, "los usos por cliente"), desde: fechaOpcional, hasta: fechaOpcional, activo: casilla,
      })
      .refine((d) => d.tipo !== "porcentaje" || (d.valor > 0 && d.valor <= 100), { path: ["valor"], message: "El porcentaje va de 1 a 100" })
      .refine((d) => d.valor > 0, { path: ["valor"], message: "El valor tiene que ser mayor a 0" })
      .refine((d) => !d.desde || !d.hasta || d.hasta > d.desde, { path: ["hasta"], message: "La fecha de fin tiene que ser posterior al inicio" }),
  },
  promociones: {
    permiso: "promociones.gestionar", etiqueta: "catalogo", clave: "id",
    relaciones: [
      { campo: "categorias", tabla: "promocion_categorias", columnaPropia: "promocion_id", columnaOtra: "categoria_id" },
      { campo: "productos", tabla: "promocion_productos", columnaPropia: "promocion_id", columnaOtra: "producto_id" },
    ],
    esquema: z
      .object({
        nombre: texto(2, 80, "el nombre"), descripcion: textoOpcional(300), tipo: z.enum(["porcentaje", "monto"]), valor: precio("el valor"),
        alcance: z.enum(["todo", "categorias", "productos"]), desde: fechaOpcional, hasta: fechaOpcional, activa: casilla,
        categorias: idsUuid, productos: idsUuid,
      })
      .refine((d) => d.valor > 0 && (d.tipo !== "porcentaje" || d.valor <= 90), { path: ["valor"], message: "Porcentaje entre 1 y 90, o un monto mayor a 0" })
      .refine((d) => d.alcance !== "categorias" || d.categorias.length > 0, { path: ["categorias"], message: "Elegí al menos una categoría" })
      .refine((d) => d.alcance !== "productos" || d.productos.length > 0, { path: ["productos"], message: "Elegí al menos un producto" })
      .refine((d) => !d.desde || !d.hasta || d.hasta > d.desde, { path: ["hasta"], message: "La fecha de fin tiene que ser posterior al inicio" }),
  },
  metodos_pago: {
    permiso: "configuracion.gestionar", etiqueta: "config", clave: "codigo", orden: true,
    esquema: z.object({
      codigo, nombre: texto(2, 60, "el nombre"), descripcion: textoOpcional(300), instrucciones: textoOpcional(1000, "las instrucciones"),
      proveedor: z.enum(["manual", "mercadopago"]), requiere_pago_previo: casilla,
      recargo_porcentaje: z.coerce.number().min(-50, "Mínimo −50 %").max(50, "Máximo 50 %"), solo_retiro: casilla, activo: casilla,
    }),
  },
  metodos_entrega: {
    permiso: "configuracion.gestionar", etiqueta: "config", clave: "codigo", orden: true,
    esquema: z.object({
      codigo, nombre: texto(2, 60, "el nombre"), descripcion: textoOpcional(300), tipo: z.enum(["retiro", "envio"]),
      costo: precio("el costo"), gratis_desde: precioOpcional("el monto para envío gratis"), direccion_retiro: textoOpcional(300),
      tiempo_estimado: textoOpcional(80), activo: casilla,
    }),
  },
  categorias: {
    permiso: "categorias.gestionar", etiqueta: "catalogo", clave: "id", orden: true,
    esquema: z.object({
      nombre: texto(1, 80, "el nombre"), slug, padre_id: z.string().optional().transform((v) => (v ? v : null)).pipe(z.string().uuid().nullable()),
      descripcion: textoOpcional(2000), imagen_url: urlOpcional, icono: textoOpcional(40), activa: casilla,
      seo_titulo: textoOpcional(70), seo_descripcion: textoOpcional(170),
    }),
  },
  atributos: {
    permiso: "productos.gestionar", etiqueta: "catalogo", clave: "id", orden: true,
    esquema: z.object({ nombre: texto(1, 40, "el nombre"), slug, tipo: z.enum(["seleccion", "color", "texto"]), unidad: textoOpcional(10), filtrable: casilla }),
  },
  atributo_valores: {
    permiso: "productos.gestionar", etiqueta: "catalogo", clave: "id", orden: true,
    esquema: z.object({
      atributo_id: z.string().uuid(), valor: texto(1, 60, "el valor"), slug,
      color_hex: z.string().optional().transform((v) => (v ? v : null)).pipe(colorHex.nullable()),
    }),
  },
} satisfies Record<string, DefinicionTabla>;

export type NombreTabla = keyof typeof TABLAS;
