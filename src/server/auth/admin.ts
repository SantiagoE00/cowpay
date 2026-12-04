// Better Auth se encarga de verificar contraseñas y abrir o cerrar sesiones.
import { betterAuth } from "better-auth";
// Permite responder con un mensaje de acceso rechazado.
import { APIError } from "better-auth/api";
// El adaptador permite a Better Auth consultar nuestras tablas mediante Prisma.
import { prismaAdapter } from "better-auth/adapters/prisma";
// Este complemento ayuda a Next.js a guardar las cookies que devuelve Better Auth.
import { nextCookies } from "better-auth/next-js";
// Lee los datos de la petición actual, entre ellos la cookie del navegador.
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
// cache reutiliza el resultado durante el mismo render del servidor.
import { cache } from "react";
import { prisma } from "../db/prisma";
// Trae la función que envía el enlace de recuperación al correo.
import { enviarCorreoRestablecimiento } from "./correo-restablecimiento";
import { duracionSesionCowPay, limitarVencimientoSesion } from "./duracion-sesion";

// El corte invalida una sesión iniciada en paralelo con la revocación.
function buscarAdminActivo(id: string, inicioSesion: Date) {
  // where exige el ID, una cuenta activa y que la sesión sea posterior al último corte.
  // OR permite también entrar si nunca se revocaron sesiones de esa cuenta.
  // Busca una sola cuenta por ID. Si no cumple where, devuelve null.
  return prisma.admin.findUnique({
    where: {
      // id contiene el identificador de la cuenta que pide entrar.
      id,
      // También debe estar habilitada.
      activo: true,
      OR: [{ sesionesRevocadasEn: null }, { sesionesRevocadasEn: { lt: inicioSesion } }],
    },
    // Solo necesitamos el ID para saber si se encontró una cuenta válida.
    select: { id: true },
  });
}

// Better Auth usa las tablas y la cookie de Admin. Superadmin da de alta estas cuentas.
export const authAdmin = betterAuth({
  // Las peticiones de acceso de este rol empiezan por esta dirección.
  basePath: "/api/auth/admin",
  // Este prefijo distingue la cookie de este rol de las de los otros paneles.
  advanced: { cookiePrefix: "cowpay-admin" },
  // Usa el mismo cliente Prisma que lee DATABASE_URL en server/db/prisma.ts.
  database: prismaAdapter(prisma, {
    // La base del proyecto es PostgreSQL.
    provider: "postgresql",
    // Permite guardar varios cambios relacionados juntos.
    transaction: true,
  }),
  user: {
    modelName: "Admin",
    additionalFields: {
      // Este campo enlaza la cuenta Admin con el restaurante que puede gestionar.
      restauranteId: { type: "string", required: true },
    },
  },
  // En esta tabla se guarda el método de acceso y, si aplica, el hash de la clave.
  account: { modelName: "CredencialAdmin" },
  // La tabla guarda códigos temporales, como los usados para recuperar la clave.
  verification: { modelName: "VerificacionAdmin" },
  // Guarda las sesiones de este rol y aplica la duración común de CowPay.
  session: { modelName: "SessionAdmin", ...duracionSesionCowPay },
  // Better Auth revisa esta función antes de abrir una sesión nueva.
  databaseHooks: {
    session: {
      create: {
        before: async (sesion) => {
          // Espera a comprobar el estado de la cuenta antes de guardar su sesión.
          if (!(await buscarAdminActivo(sesion.userId, sesion.createdAt))) {
            // Al lanzar el error se detiene el inicio de sesión.
            throw new APIError("FORBIDDEN", { message: "No se puede iniciar sesión con esta cuenta." });
          }
          // Conserva la sesión, con el vencimiento de dos horas como máximo.
          return limitarVencimientoSesion(sesion);
        },
      },
    },
  },
  emailAndPassword: {
    // Habilita entrar con correo y contraseña.
    enabled: true,
    // Crear una cuenta por correo no abre una sesión automáticamente.
    autoSignIn: false,
    // Al cambiar la clave por recuperación se cierran los accesos que estaban abiertos.
    revokeSessionsOnPasswordReset: true,
    // Llama a esta función con la cuenta y el enlace para que salga el correo.
    sendResetPassword: enviarCorreoRestablecimiento,
  },
  // La pantalla pública no puede crear cuentas de este rol.
  disabledPaths: ["/sign-up/email", "/update-user"],
  // Conecta el manejo de cookies con Next.js.
  plugins: [nextCookies()],
});

// Además de validar la cookie, comprueba si se desactivó la cuenta o se revocó su sesión.
export const requerirSesionAdmin = cache(async () => {
  // Pasa los datos de la petición a Better Auth para buscar la sesión de la cookie.
  const session = await authAdmin.api.getSession({ headers: await headers() });

  if (!session || !(await buscarAdminActivo(session.user.id, session.session.createdAt))) {
    // Quien no tiene una sesión vigente vuelve a entrar con sus credenciales.
    redirect("/admin/login");
  }

  // Devuelve el usuario y los datos de su sesión para que el panel los use.
  return session;
});

export const obtenerIdentidadAdmin = cache(async () => {
  // Usa el restaurante de la sesión ya comprobada para leer solo sus datos.
  const session = await requerirSesionAdmin();
  // El ID sale de la sesión validada. select pide a PostgreSQL solo el nombre.
  const restaurante = await prisma.restaurante.findUnique({
    where: { id: session.user.restauranteId },
    select: { nombre: true },
  });

  // Si la cuenta referencia un restaurante que ya no existe, muestra el error de página.
  if (!restaurante) {
    notFound();
  }

  return {
    // Este nombre viene de la cuenta que inició sesión.
    nombreAdministrador: session.user.name,
    // Este nombre viene de la fila que se encontró en PostgreSQL.
    nombreRestaurante: restaurante.nombre,
  };
});
