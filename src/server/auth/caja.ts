import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { prisma } from "../db/prisma";
import { accesosPersonal } from "./personal";

// Configuración de Better Auth para las cuentas de caja (definida en personal.ts).
// La ruta /api/auth/caja usa esta configuración para atender las peticiones del navegador.
export const authCaja = accesosPersonal.caja.auth;

// Revisa la sesión de caja en el servidor. Si no hay sesión o la cuenta está
// desactivada, manda al login. cache() evita repetir la consulta en la misma página.
export const requerirSesionCaja = cache(async () => {
  // Lee los encabezados del navegador, incluida la cookie, y espera a que Better Auth busque la sesión.
  const session = await authCaja.api.getSession({ headers: await headers() });

  // El objeto user incluye activo porque personal.ts lo declara como campo adicional.
  // El operador || permite rechazar tanto una sesión que falta como una cuenta desactivada.
  if (!session || !session.user.activo) {
    // redirect detiene la ejecución de la página y pide al navegador abrir el formulario de ingreso.
    redirect("/caja/login");
  }

  // El panel de caja solo recibe la sesión después de pasar ambas comprobaciones.
  return session;
});

// Consulta el nombre del restaurante al que pertenece la cuenta de caja.
// La página puede mostrar el nombre sin pedir al navegador que envíe un ID de restaurante.
export const consultarRestauranteCaja = cache(async (restauranteId: string) =>
  // findUnique busca el restaurante por su identificador único.
  prisma.restaurante.findUnique({
    // where indica cuál restaurante buscar. El id viene de la cuenta validada.
    where: { id: restauranteId },
    // select trae solo el nombre que necesita CajaHeader.
    select: { nombre: true },
  }),
);
