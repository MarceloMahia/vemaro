import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Tabla } from "@/components/admin/Ui";
import { Insignia } from "@/components/ui/Insignia";
import { requierePermiso } from "@/lib/auth/sesion";
import { fecha } from "@/lib/formato";
import { clienteServidor } from "@/lib/supabase/servidor";
import { BorrarPagina } from "./BorrarPagina";

export const metadata: Metadata = { title: "Páginas" };

export default function PaginaPaginas() {
  return <Suspense fallback={<div className="esqueleto h-96" />}><Lista /></Suspense>;
}

async function Lista() {
  await requierePermiso("contenido.gestionar");
  const supabase = await clienteServidor();
  const { data } = await supabase.from("paginas").select("slug, titulo, publicada, en_pie, actualizado").order("orden");
  return (
    <>
      <div className="mb-3 flex justify-end"><Link href="/admin/contenido/paginas/nueva" className="btn btn-primario btn-chico">+ Nueva página</Link></div>
      <Tabla vacia={!data?.length}>
        <thead><tr><th>Página</th><th>Dirección</th><th>Estado</th><th>Actualizada</th><th className="text-right">Acciones</th></tr></thead>
        <tbody>{(data ?? []).map((p) => (
          <tr key={p.slug}>
            <td><Link href={`/admin/contenido/paginas/${p.slug}`} className="font-medium hover:text-salvia">{p.titulo}</Link></td>
            <td className="text-tinta-suave">/{p.slug}</td>
            <td><Insignia tono={p.publicada ? "verde" : "gris"}>{p.publicada ? "Publicada" : "Oculta"}</Insignia>{p.en_pie && <span className="ml-2 text-xs text-tinta-suave">en el pie</span>}</td>
            <td className="text-tinta-suave">{fecha(p.actualizado)}</td>
            <td><div className="flex justify-end gap-1"><Link href={`/admin/contenido/paginas/${p.slug}`} className="btn btn-fantasma btn-chico">Editar</Link><BorrarPagina slug={p.slug} /></div></td>
          </tr>
        ))}</tbody>
      </Tabla>
    </>
  );
}
