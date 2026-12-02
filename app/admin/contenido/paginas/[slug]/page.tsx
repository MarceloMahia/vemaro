import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FormPagina } from "@/components/admin/contenido/Formularios";
import { requierePermiso } from "@/lib/auth/sesion";
import { clienteServidor } from "@/lib/supabase/servidor";
import type { Pagina } from "@/lib/tipos";

export const metadata: Metadata = { title: "Editar página" };

export default function EditarPagina(props: PageProps<"/admin/contenido/paginas/[slug]">) {
  return <Suspense fallback={<div className="esqueleto h-96" />}><Editor params={props.params} /></Suspense>;
}

async function Editor({ params }: { params: Promise<{ slug: string }> }) {
  await requierePermiso("contenido.gestionar");
  const { slug } = await params;
  let pagina: Pagina | undefined;
  if (slug !== "nueva") {
    const supabase = await clienteServidor();
    const { data } = await supabase.from("paginas").select("*").eq("slug", slug).maybeSingle();
    if (!data) notFound();
    pagina = data as Pagina;
  }
  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <Link href="/admin/contenido/paginas" className="text-sm text-tinta-suave hover:text-tinta">← Páginas</Link>
        {pagina?.publicada && <a href={`/${pagina.slug}`} target="_blank" rel="noopener noreferrer" className="text-sm text-salvia hover:underline">Ver en la tienda ↗</a>}
      </div>
      <FormPagina pagina={pagina} key={pagina?.slug ?? "nueva"} />
    </>
  );
}
