"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { authCocina } from "./cocina";

// Acción del servidor: cierra la sesión de cocina y vuelve al login.
// La usa el botón "Cerrar sesión" del header.
// CocinaHeader ejecuta esta función en el servidor al enviar el formulario de salida.
export async function cerrarSesionCocina() {
  // Espera el cierre de sesión antes de navegar. Los encabezados identifican el navegador.
  // La respuesta de cierre llega antes de enviar al usuario fuera del panel.
  await authCocina.api.signOut({ headers: await headers() });
  // Después del cierre vuelve a la misma pantalla donde se ingresan las credenciales.
  redirect("/cocina/login");
}
