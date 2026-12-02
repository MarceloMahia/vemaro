import { NextResponse } from "next/server";
import { clienteServidor } from "@/lib/supabase/servidor";

/** Exporta los suscriptores activos en CSV (solo con permiso; la RLS vuelve a filtrar). */
export async function GET() {
  const supabase = await clienteServidor();
  const { data: puede } = await supabase.rpc("tiene_permiso", { p_permiso: "clientes.ver" });
  if (!puede) return NextResponse.json({ error: "Sin permiso" }, { status: 403 });
  const { data, error } = await supabase.from("suscriptores").select("email, origen, creado").eq("activo", true).order("creado");
  if (error) return NextResponse.json({ error: "No se pudo exportar" }, { status: 500 });
  // Evita inyección de fórmulas al abrir el CSV en una planilla
  const celda = (v: string) => `"${(/^[=+\-@]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;
  const csv = ["email,origen,fecha_alta", ...(data ?? []).map((s) => [celda(s.email), celda(s.origen), celda(s.creado)].join(","))].join("\n");
  return new NextResponse(`﻿${csv}`, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="suscriptores.csv"', "Cache-Control": "no-store" },
  });
}
