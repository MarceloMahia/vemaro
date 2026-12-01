// Tipos de lo que devuelven las funciones de la base (modelos de lectura).

export type Imagen = { id?: string; url: string; alt: string; ancho?: number | null; alto?: number | null };

export type TarjetaProducto = {
  id: string;
  nombre: string;
  slug: string;
  descripcion_corta: string | null;
  precio_lista: number;
  precio_final: number;
  disponibilidad: "disponible" | "a_pedido" | "agotado";
  stock: number | null;
  modo_stock: "inmediato" | "bajo_pedido" | "mixto";
  dias_elaboracion: number | null;
  destacado: boolean;
  personalizable: boolean;
  es_nuevo: boolean;
  etiquetas: string[];
  variantes: number;
  ventas: number;
  imagenes: Imagen[];
  categoria: { nombre: string; slug: string } | null;
};

export type ResultadoCatalogo = {
  total: number;
  pagina: number;
  por_pagina: number;
  items: TarjetaProducto[];
  precio: { min: number | null; max: number | null };
};

export type FiltroAtributo = {
  slug: string;
  nombre: string;
  tipo: "seleccion" | "color" | "texto";
  valores: { slug: string; valor: string; color_hex: string | null; cantidad: number }[];
};

export type CategoriaPublica = {
  id: string;
  padre_id: string | null;
  nombre: string;
  slug: string;
  descripcion: string | null;
  imagen_url: string | null;
  icono: string | null;
  orden: number;
  seo_titulo: string | null;
  seo_descripcion: string | null;
  actualizado: string;
  cantidad: number;
};

export type OpcionVariante = {
  atributo_id: string;
  nombre: string;
  slug: string;
  tipo: "seleccion" | "color" | "texto";
  valores: { id: string; valor: string; slug: string; color_hex: string | null; orden: number }[];
};

export type VariantePublica = {
  id: string;
  nombre: string;
  sku: string | null;
  precio_lista: number;
  precio_final: number;
  promocion: string | null;
  stock: number | null;
  disponibilidad: "disponible" | "a_pedido" | "agotado";
  predeterminada: boolean;
  imagen_id: string | null;
  valores: Record<string, string>;
};

export type ProductoPublico = {
  id: string;
  nombre: string;
  slug: string;
  descripcion_corta: string | null;
  descripcion: string | null;
  modo_stock: "inmediato" | "bajo_pedido" | "mixto";
  dias_elaboracion: number | null;
  personalizable: boolean;
  personalizacion_instrucciones: string | null;
  personalizacion_obligatoria: boolean;
  etiquetas: string[];
  destacado: boolean;
  es_nuevo: boolean;
  seo_titulo: string | null;
  seo_descripcion: string | null;
  publicado_en: string | null;
  actualizado: string;
  precio_lista: number;
  precio_final: number;
  disponibilidad: "disponible" | "a_pedido" | "agotado";
  imagenes: Imagen[];
  ruta_categorias: { id: string; nombre: string; slug: string }[];
  atributos: { nombre: string; slug: string; unidad: string | null; valores: string[] }[];
  opciones: OpcionVariante[];
  variantes: VariantePublica[];
  relacionados: TarjetaProducto[];
};

export type ItemCarrito = {
  id: string;
  variante_id: string;
  producto_id: string;
  slug: string;
  producto: string;
  variante: string | null;
  imagen: string | null;
  precio_lista: number;
  precio_unitario: number;
  promocion: string | null;
  cantidad: number;
  subtotal: number;
  personalizacion: string | null;
  maximo: number;
  problema: "no_disponible" | "stock_insuficiente" | null;
  a_fabricar: number;
  dias_elaboracion: number | null;
};

export type Cupon = {
  codigo: string;
  valido: boolean;
  mensaje: string | null;
  descuento?: number;
  envio_gratis?: boolean;
  descripcion?: string | null;
};

export type Carrito = {
  items: ItemCarrito[];
  cantidad: number;
  subtotal: number;
  descuento: number;
  total: number;
  cupon: Cupon | null;
  pedido_minimo: number;
};

export type Configuracion = {
  nombre_comercial: string;
  eslogan: string | null;
  descripcion: string | null;
  logo_url: string | null;
  favicon_url: string | null;
  imagen_og_url: string | null;
  color_primario: string;
  color_secundario: string;
  color_fondo: string;
  moneda: string;
  locale: string;
  zona_horaria: string;
  email: string | null;
  telefono: string | null;
  whatsapp: string | null;
  whatsapp_mensaje: string | null;
  instagram: string | null;
  facebook: string | null;
  tiktok: string | null;
  direccion: string | null;
  ciudad: string | null;
  provincia: string | null;
  codigo_postal: string | null;
  mapa_url: string | null;
  horarios: string | null;
  pedido_minimo: number;
  mostrar_stock: boolean;
  palabras_clave: string | null;
  actualizado: string;
};

export type Bloque = {
  clave: string;
  titulo: string | null;
  subtitulo: string | null;
  cuerpo: string | null;
  imagen_url: string | null;
  enlace_texto: string | null;
  enlace_url: string | null;
  datos: Record<string, unknown>;
  activo: boolean;
};

export type Pagina = {
  slug: string;
  titulo: string;
  resumen: string | null;
  cuerpo: string;
  imagen_url: string | null;
  publicada: boolean;
  en_pie: boolean;
  orden: number;
  seo_titulo: string | null;
  seo_descripcion: string | null;
  actualizado: string;
};

export type MetodoPago = {
  codigo: string;
  nombre: string;
  descripcion: string | null;
  instrucciones: string | null;
  proveedor: "manual" | "mercadopago";
  requiere_pago_previo: boolean;
  recargo_porcentaje: number;
  solo_retiro: boolean;
  activo: boolean;
  orden: number;
};

export type MetodoEntrega = {
  codigo: string;
  nombre: string;
  descripcion: string | null;
  tipo: "retiro" | "envio";
  costo: number;
  gratis_desde: number | null;
  direccion_retiro: string | null;
  tiempo_estimado: string | null;
  activo: boolean;
  orden: number;
};

export type PedidoCliente = {
  id: string;
  numero: number;
  token: string;
  estado: import("./formato").EstadoPedido;
  estado_pago: string;
  creado: string;
  nombre: string;
  apellido: string | null;
  email: string;
  telefono: string;
  metodo_pago: string;
  metodo_entrega: string;
  tipo_entrega: "retiro" | "envio";
  direccion: Direccion | null;
  subtotal: number;
  descuento: number;
  recargo: number;
  costo_envio: number;
  total: number;
  cupon: string | null;
  notas: string | null;
  instrucciones_pago: string | null;
  direccion_retiro: string | null;
  tiempo_estimado: string | null;
  envio: { transportista: string | null; codigo: string | null; url: string | null; despachado_en: string | null; entregado_en: string | null } | null;
  items: {
    producto: string;
    variante: string | null;
    imagen: string | null;
    precio_unitario: number;
    precio_lista: number;
    cantidad: number;
    subtotal: number;
    personalizacion: string | null;
    a_fabricar: number;
    slug: string | null;
  }[];
  historial: { estado: import("./formato").EstadoPedido; fecha: string }[];
};

export type Direccion = {
  id?: string;
  alias?: string | null;
  destinatario?: string | null;
  telefono?: string | null;
  calle: string;
  numero: string;
  piso_depto?: string | null;
  ciudad: string;
  provincia: string;
  codigo_postal: string;
  referencias?: string | null;
  predeterminada?: boolean;
};

export type EstadoAccion = { ok?: boolean; error?: string; mensaje?: string; errores?: Record<string, string[] | undefined> };
