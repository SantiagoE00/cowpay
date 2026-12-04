import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { accesosPersonal } from "./personal";

// Usa los modelos de Mesero de la configuración compartida por los tres cargos.
// La ruta /api/auth/mesero usa esta configuración para atender las peticiones del navegador.
export const authMesero = accesosPersonal.mesero.auth;

// El panel llama a esta funcion antes de mostrarse para comprobar que el navegador tenga una sesion valida.
export const requerirSesionMesero = cache(async () => {
  // Lee los encabezados del navegador, incluida la cookie, y espera a que Better Auth busque la sesión.
  const session = await authMesero.api.getSession({ headers: await headers() });

  // El objeto user incluye activo porque personal.ts lo declara como campo adicional.
  // El operador || permite rechazar tanto una sesión que falta como una cuenta desactivada.
  if (!session || !session.user.activo) {
    // redirect detiene la ejecución de la página y pide al navegador abrir el formulario de ingreso.
    redirect("/mesero/login");
  }

  // El panel de mesero solo recibe la sesión después de pasar ambas comprobaciones.
  return session;
});
