"use client";

import { cambiarProducto, duplicarProducto, eliminarProducto } from "@/app/admin/productos/acciones";
import { Icono } from "@/components/ui/Icono";
import { BotonAccion } from "./BotonAccion";

export function AccionesProducto({ id, nombre, estado, destacado }: { id: string; nombre: string; estado: string; destacado: boolean }) {
  return (
    <div className="flex items-center justify-end gap-1">
      <BotonAccion
        accion={() => cambiarProducto(id, { destacado: !destacado })}
        className={`btn btn-fantasma btn-icono ${destacado ? "text-arcilla" : "text-tinta-suave"}`}
        titulo={destacado ? `Quitar «${nombre}» de destacados` : `Destacar «${nombre}»`}
      >
        <Icono nombre={destacado ? "estrella" : "estrella_vacia"} tamano={18} />
      </BotonAccion>
      {estado === "publicado" ? (
        <BotonAccion accion={() => cambiarProducto(id, { estado: "borrador" })} className="btn btn-fantasma btn-icono text-tinta-suave" titulo={`Ocultar «${nombre}» de la tienda`}>
          <Icono nombre="ocultar" tamano={18} />
        </BotonAccion>
      ) : (
        <BotonAccion accion={() => cambiarProducto(id, { estado: "publicado" })} className="btn btn-fantasma btn-icono text-tinta-suave" titulo={`Publicar «${nombre}»`}>
          <Icono nombre="ver" tamano={18} />
        </BotonAccion>
      )}
      <BotonAccion accion={() => duplicarProducto(id)} irA={(r) => `/admin/productos/${r.id}?duplicado=1`} className="btn btn-fantasma btn-icono text-tinta-suave" titulo={`Duplicar «${nombre}»`}>
        <Icono nombre="copiar" tamano={18} />
      </BotonAccion>
      <BotonAccion
        accion={() => eliminarProducto(id)}
        confirmar={`¿Eliminar «${nombre}»? Si ya tiene pedidos no se puede borrar: en ese caso archivalo.`}
        textoConfirmar="Eliminar"
        peligroso
        className="btn btn-fantasma btn-icono text-tinta-suave hover:text-peligro"
        titulo={`Eliminar «${nombre}»`}
      >
        <Icono nombre="borrar" tamano={18} />
      </BotonAccion>
    </div>
  );
}
