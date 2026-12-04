"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { authMesero } from "./mesero";

// Accion de servidor: termina la sesion actual y despues devuelve al mesero a la pantalla de acceso.
// MeseroNav ejecuta esta función en el servidor al enviar el formulario de salida.
export async function cerrarSesionMesero() {
  // Better Auth recibe los encabezados y usa la cookie de mesero para cerrar este acceso.
  // La respuesta de cierre llega antes de enviar al usuario fuera del panel.
  await authMesero.api.signOut({ headers: await headers() });
  // Después del cierre vuelve a la misma pantalla donde se ingresan las credenciales.
  redirect("/mesero/login");
}
