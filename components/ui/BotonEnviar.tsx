"use client";

import { useFormStatus } from "react-dom";
import { useFormularioPendiente } from "./Formulario";

/** Botón de envío que se deshabilita y avisa mientras el formulario se procesa (evita dobles envíos). */
export function BotonEnviar({
  children,
  enviando = "Guardando…",
  className = "btn btn-primario",
  disabled,
  name,
  value,
  formAction,
}: {
  children: React.ReactNode;
  enviando?: string;
  className?: string;
  disabled?: boolean;
  name?: string;
  value?: string;
  formAction?: (fd: FormData) => void;
}) {
  const { pending: pendienteForm } = useFormStatus();
  const pendienteContexto = useFormularioPendiente();
  const pending = pendienteContexto ?? pendienteForm;
  return (
    <button
      type="submit"
      className={className}
      disabled={pending || disabled}
      aria-busy={pending}
      name={name}
      value={value}
      formAction={formAction}
    >
      {pending ? enviando : children}
    </button>
  );
}
