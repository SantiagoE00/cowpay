// Better Auth atiende las solicitudes de inicio de sesión y se encarga de comparar contraseñas y guardar sesiones.
import { betterAuth } from "better-auth";
// El adaptador traduce lo que pide Better Auth en consultas que entiende Prisma.
import { prismaAdapter } from "better-auth/adapters/prisma";
// Este complemento permite que una acción de Next.js actualice las cookies que recibe el navegador.
import { nextCookies } from "better-auth/next-js";
// Añade el inicio de sesión por nombre de usuario además del ingreso por correo.
import { username } from "better-auth/plugins";
// headers lee los datos que llegaron con la visita, incluida la cookie del navegador.
import { headers } from "next/headers";
// redirect hace que Next.js envíe al navegador a otra página.
import { redirect } from "next/navigation";
// cache evita repetir una lectura de sesión durante la misma preparación de una respuesta.
import { cache } from "react";
// Este es el cliente de Prisma que abre la conexión con PostgreSQL.
import { prisma } from "../db/prisma";
// Esta función envía los enlaces de recuperación cuando Better Auth la llama.
import { enviarCorreoRestablecimiento } from "./correo-restablecimiento";
// Este archivo aparte prepara los datos que solo el servidor necesita para hablar con Google.
import { proveedorGoogleComensal } from "./google-comensal";
// Estas dos opciones aplican el límite compartido de dos horas a las sesiones.
import { duracionSesionCowPay, vencimientoAlCrearSesion } from "./duracion-sesion";

// El comensal puede crear su cuenta, iniciar sesión con su usuario y usar Google si está configurado.
export const authComensal = betterAuth({
  // La dirección coincide con la de auth-client.ts y con la carpeta app/api/auth/comensal.
  basePath: "/api/auth/comensal",
  // El prefijo distingue las cookies de comensal de las de mesero, cocina y otros roles.
  advanced: { cookiePrefix: "cowpay-comensal" },
  // Cuando llega un login, el adaptador permite que Better Auth lea y escriba
  // en PostgreSQL con el cliente Prisma de ../db/prisma.ts.
  database: prismaAdapter(prisma, {
    // Le indica al adaptador qué tipo de base de datos está usando el proyecto.
    provider: "postgresql",
    // Si la operación requiere varios cambios juntos, Prisma los puede guardar como un grupo.
    transaction: true,
  }),
  // Better Auth busca al usuario por correo o por username en Comensal.
  // Para validar su clave compara lo escrito con el hash de CredencialComensal.
  user: { modelName: "Comensal" },
  account: {
    // Indica dónde guardar el vínculo con Google o el hash de la contraseña, la huella con la que se comprueba lo escrito.
    modelName: "CredencialComensal",
    // Al volver de Google, Better Auth usa la cookie para validar que el navegador inició el flujo.
    storeStateStrategy: "cookie",
  },
  // Si la clave coincide, guarda una sesión ligada al usuario y envía su cookie al navegador.
  session: { modelName: "SessionComensal", ...duracionSesionCowPay },
  // Antes de guardar una sesión nueva, esta función limita la fecha hasta la cual sirve.
  databaseHooks: { session: vencimientoAlCrearSesion },
  // Apunta al modelo para comprobaciones temporales como los enlaces que se usan una sola vez.
  verification: { modelName: "VerificacionComensal" },
  // Este bloque activa y configura el acceso que usa una contraseña.
  emailAndPassword: {
    // Con true se permite usar correo y contraseña; el complemento username también permite usar el nombre de usuario.
    enabled: true,
    // Better Auth llama a esta función para enviar el correo de recuperación.
    sendResetPassword: enviarCorreoRestablecimiento,
    // Al cambiar una contraseña por recuperación, las sesiones anteriores dejan de servir.
    revokeSessionsOnPasswordReset: true,
  },
  // Si faltan las credenciales de Google, Better Auth inicializa el acceso sin ese proveedor.
  socialProviders: proveedorGoogleComensal ? { google: proveedorGoogleComensal } : {},
  // Si la operación no indica dónde mostrar un error, Better Auth usa /login.
  onAPIError: { errorURL: "/login" },
  // username agrega la entrada por alias y nextCookies integra las cookies de las acciones de servidor.
  plugins: [username({ displayUsername: false }), nextCookies()],
});

// cache reutiliza la consulta si el layout y la página piden la sesión en el mismo render.
export const requerirSesionComensal = cache(async () => {
  // headers() lee la petición actual, incluida la cookie. Better Auth usa sus
  // datos para encontrar la sesión y comprobar si sigue vigente.
  const sesion = await authComensal.api.getSession({ headers: await headers() });

  // Sin una sesión vigente, redirect interrumpe la carga de la página privada y abre /login.
  if (!sesion) redirect("/login");

  // La página recibe la sesión y puede usar el nombre y el correo de quien entró.
  return sesion;
});
