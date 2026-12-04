"use server";

// headers lee los datos que llegaron del navegador, incluida la cookie.
import { headers } from "next/headers";
// redirect envía al navegador a otra página.
import { redirect } from "next/navigation";
// Usa la configuración de Admin que se conecta a sus tablas de sesión.
import { authAdmin } from "./admin";

// Revoca la sesión del navegador antes de volver al acceso de Admin.
export async function cerrarSesionAdmin() {
  // headers() aporta la cookie de la petición. Esperamos a que Better Auth cierre esa sesión.
  await authAdmin.api.signOut({ headers: await headers() });
  // Una vez cerrada la sesión, vuelve al formulario de entrada.
  redirect("/admin/login");
}
