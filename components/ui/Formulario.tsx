"use client";

import { createContext, useContext, useTransition, type FormEvent } from "react";

const Pendiente = createContext<boolean | null>(null);

/** true mientras el <Formulario> que contiene al componente está enviando. */
export function useFormularioPendiente(): boolean | null {
  return useContext(Pendiente);
}

/**
 * Formulario que llama a una acción (de useActionState) SIN el reseteo automático de React 19.
 * Con `<form action>` React vacía los campos al terminar, aunque la validación haya fallado, y la persona
 * pierde lo que escribió. Acá se envía con onSubmit dentro de una transición y los campos se conservan.
 */
export function Formulario({
  accion,
  children,
  ...props
}: { accion: (fd: FormData) => void; children: React.ReactNode } & Omit<React.FormHTMLAttributes<HTMLFormElement>, "action" | "onSubmit">) {
  const [pendiente, iniciar] = useTransition();
  const enviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pendiente) return;
    const fd = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
    iniciar(() => accion(fd));
  };
  return (
    <Pendiente value={pendiente}>
      <form {...props} onSubmit={enviar} aria-busy={pendiente}>
        {children}
      </form>
    </Pendiente>
  );
}
