// Better Auth se encarga de verificar contraseñas y abrir o cerrar sesiones.
import { betterAuth } from "better-auth";
// El adaptador permite a Better Auth consultar nuestras tablas mediante Prisma.
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "../db/prisma";
// Este complemento ayuda a Next.js a guardar las cookies que devuelve Better Auth.
import { nextCookies } from "better-auth/next-js";
// Lee los datos de la petición actual, entre ellos la cookie del navegador.
import { headers } from "next/headers";
import { redirect } from "next/navigation";
// cache reutiliza el resultado durante el mismo render del servidor.
import { cache } from "react";
// Trae la función que envía el enlace de recuperación al correo.
import { enviarCorreoRestablecimiento } from "./correo-restablecimiento";
import { duracionSesionCowPay, vencimientoAlCrearSesion } from "./duracion-sesion";

// Este acceso usa credenciales y sesiones propias para administrar la plataforma completa.
export const authSuperAdmin = betterAuth({
  // Las peticiones de acceso de este rol empiezan por esta dirección.
  basePath: "/api/auth/superadmin",
  // Este prefijo distingue la cookie de este rol de las de los otros paneles.
  advanced: { cookiePrefix: "cowpay-superadmin" },
  // Usa el mismo cliente Prisma que lee DATABASE_URL en server/db/prisma.ts.
  database: prismaAdapter(prisma, {
    // La base del proyecto es PostgreSQL.
    provider: "postgresql",
    // Permite guardar varios cambios relacionados juntos.
    transaction: true,
  }),
  // modelName le dice a Better Auth qué modelo de Prisma usa para cada dato.
  // La cuenta de este rol está en la tabla SuperAdmin.
  user: { modelName: "SuperAdmin" },
  // En esta tabla se guarda el método de acceso y, si aplica, el hash de la clave.
  account: { modelName: "CredencialSuperAdmin" },
  // La tabla guarda códigos temporales, como los usados para recuperar la clave.
  verification: { modelName: "VerificacionSuperAdmin" },
  session: {
    // Aquí se guardan accesos abiertos de este rol.
    modelName: "SessionSuperAdmin",
    // Los tres puntos copian las opciones de tiempo de sesión a esta configuración.
    ...duracionSesionCowPay,
  },
  // Antes de guardar una sesión nueva se revisa su vencimiento.
  databaseHooks: { session: vencimientoAlCrearSesion },
  // Better Auth crea el enlace temporal y pasa su URL a enviarCorreoRestablecimiento.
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
  disabledPaths: ["/sign-up/email"],
  // Conecta el manejo de cookies con Next.js.
  plugins: [nextCookies()],
});

export const requerirSesionSuperadmin = cache(async () => {
  // El panel lee los encabezados del navegador para encontrar la cookie de este rol.
  const session = await authSuperAdmin.api.getSession({ headers: await headers() });
  // Si no hay sesión, la persona tiene que pasar por el login de Superadmin.
  if (!session) redirect("/superadmin/login");
  // Devuelve el usuario y los datos de su sesión para que el panel los use.
  return session;
});
