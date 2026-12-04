"use server";

// La marca use server mantiene este archivo en el servidor. El botón llama a la función sin manejar la cookie directamente.
import { headers } from "next/headers";
// Next.js usa redirect para enviar al navegador a otra dirección al terminar la acción.
import { redirect, RedirectType } from "next/navigation";
// Se usa la misma configuración de inicio de sesión para cerrar la sesión del comensal.
import { authComensal } from "./comensal";

// La acción arranca al enviar el formulario de BotonCerrarSesion.
export async function cerrarSesionComensal() {
  // La cookie llega en los encabezados de la acción. Better Auth la usa para cerrar la sesión actual.
  await authComensal.api.signOut({ headers: await headers() });
  // Reemplaza la entrada actual del historial al salir del área privada.
  redirect("/login", RedirectType.replace);
}
