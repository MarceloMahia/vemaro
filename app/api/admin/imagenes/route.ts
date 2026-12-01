import { type NextRequest, NextResponse } from "next/server";
import sharp, { type OutputInfo } from "sharp";
import { registrarError } from "@/lib/errores";
import { clienteServidor } from "@/lib/supabase/servidor";

const MAXIMO_BYTES = 8 * 1024 * 1024;
const CARPETAS = new Set(["productos", "categorias", "contenido", "marca"]);
const LADO_MAXIMO: Record<string, number> = { productos: 1600, categorias: 1200, contenido: 2000, marca: 800 };

/** Reconoce el formato por los primeros bytes del archivo (no por el nombre ni el tipo que declara el navegador). */
function formatoReal(b: Uint8Array): "jpeg" | "png" | "webp" | "avif" | "heic" | null {
  const ascii = (i: number, n: number) => String.fromCharCode(...b.slice(i, i + n));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpeg";
  if (b[0] === 0x89 && ascii(1, 3) === "PNG") return "png";
  if (ascii(0, 4) === "RIFF" && ascii(8, 4) === "WEBP") return "webp";
  if (ascii(4, 4) === "ftyp") {
    const marca = ascii(8, 4);
    if (marca === "avif" || marca === "avis") return "avif";
    if (["heic", "heix", "hevc", "mif1", "msf1"].includes(marca)) return "heic";
  }
  return null;
}

/**
 * Sube una imagen al bucket «catalogo» (D-13). Verifica permiso, tamaño y contenido real; la re-codifica a WEBP
 * (rotada según EXIF, sin metadatos ni ubicación) y la achica. La escritura en Storage pasa además por su RLS.
 */
export async function POST(request: NextRequest) {
  const supabase = await clienteServidor();
  const { data: puede } = await supabase.rpc("puede_subir_imagenes");
  if (!puede) return NextResponse.json({ error: "No tenés permiso para subir imágenes." }, { status: 403 });

  let formulario: FormData;
  try {
    formulario = await request.formData();
  } catch {
    return NextResponse.json({ error: "No recibimos el archivo." }, { status: 400 });
  }
  const archivo = formulario.get("archivo");
  const carpeta = String(formulario.get("carpeta") ?? "productos");
  if (!(archivo instanceof File)) return NextResponse.json({ error: "No recibimos el archivo." }, { status: 400 });
  if (!CARPETAS.has(carpeta)) return NextResponse.json({ error: "Destino inválido." }, { status: 400 });
  if (archivo.size === 0) return NextResponse.json({ error: "El archivo está vacío." }, { status: 400 });
  if (archivo.size > MAXIMO_BYTES) return NextResponse.json({ error: "La imagen supera los 8 MB." }, { status: 413 });

  const bytes = new Uint8Array(await archivo.arrayBuffer());
  const formato = formatoReal(bytes);
  if (formato === "heic") {
    return NextResponse.json({ error: "Las fotos HEIC del iPhone no se pueden procesar: exportala como JPG (o en Ajustes → Cámara → Formatos → Más compatible)." }, { status: 415 });
  }
  if (!formato) return NextResponse.json({ error: "Formato no permitido. Usá JPG, PNG, WEBP o AVIF." }, { status: 415 });

  let salida: { data: Buffer; info: OutputInfo };
  try {
    const lado = LADO_MAXIMO[carpeta];
    salida = await sharp(bytes, { limitInputPixels: 50_000_000 })
      .rotate()
      .resize({ width: lado, height: lado, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer({ resolveWithObject: true });
  } catch (e) {
    registrarError("imagenes.procesar", e);
    return NextResponse.json({ error: "No pudimos leer la imagen. Probá con otra." }, { status: 422 });
  }

  const hoy = new Date();
  const ruta = `${carpeta}/${hoy.getUTCFullYear()}/${String(hoy.getUTCMonth() + 1).padStart(2, "0")}/${crypto.randomUUID()}.webp`;
  const { error } = await supabase.storage.from("catalogo").upload(ruta, salida.data, {
    contentType: "image/webp",
    cacheControl: "31536000",
    upsert: false,
  });
  if (error) {
    registrarError("imagenes.subir", error);
    return NextResponse.json({ error: "No pudimos guardar la imagen. Probá de nuevo." }, { status: 500 });
  }
  const { data } = supabase.storage.from("catalogo").getPublicUrl(ruta);
  return NextResponse.json({ url: data.publicUrl, ruta, ancho: salida.info.width, alto: salida.info.height });
}
