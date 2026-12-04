"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { authCaja } from "./caja";

// Acción del servidor: cierra la sesión de caja y vuelve al login.
// La usa el botón "Cerrar sesión" del header.
// CajaHeader ejecuta esta función en el servidor al enviar el formulario de salida.
export async function cerrarSesionCaja() {
  // Better Auth usa la cookie que llega en los encabezados para cerrar la sesión correcta.
  // La respuesta de cierre llega antes de enviar al usuario fuera del panel.
  await authCaja.api.signOut({ headers: await headers() });
  // Después del cierre vuelve a la misma pantalla donde se ingresan las credenciales.
  redirect("/caja/login");
}
