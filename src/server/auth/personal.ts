import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { prisma } from "../db/prisma";
import type { CargoPersonal } from "../../features/personal/cargos";
import { cuentaPersonalActiva } from "./gestion-personal";
import { duracionSesionCowPay, limitarVencimientoSesion } from "./duracion-sesion";

type ModeloPersonal = "Mesero" | "Cocina" | "Cajero";

// Reutiliza el flujo de acceso con tablas, rutas y cookies independientes para cada cargo.
function configurarAccesoPersonal(modelo: ModeloPersonal, area: string, cargo: CargoPersonal) {
  // Cada llamada arma una configuración para un cargo distinto.
  return betterAuth({
    // Para caja, la URL empieza por /api/auth/caja y el nombre de su cookie por cowpay-caja.
    // Define el prefijo de las rutas que usan el formulario de ingreso y el cierre de sesión.
    basePath: `/api/auth/${area}`,
    // Separa las cookies. Una cookie es el dato que el navegador envía para que el servidor reconozca su sesión.
    advanced: { cookiePrefix: `cowpay-${area}` },
    // Conecta Better Auth con PostgreSQL por medio de Prisma.
    // El adaptador traduce las llamadas de Better Auth a consultas de Prisma.
    database: prismaAdapter(prisma, {
      // Selecciona PostgreSQL, el tipo de base que usa esta aplicación.
      provider: "postgresql",
      // Agrupa las escrituras relacionadas para guardarlas juntas cuando corresponde.
      transaction: true,
    }),
    // restauranteId vincula la cuenta al negocio. input: false protege el estado de la cuenta.
    user: {
      // Selecciona el modelo de cuenta que corresponde al cargo.
      modelName: modelo,
      additionalFields: {
        // Cada cuenta de personal debe indicar a qué restaurante pertenece.
        restauranteId: { type: "string", required: true },
        // Las cuentas nacen activas. input: false impide tomar este valor de los datos de entrada de Better Auth.
        activo: { type: "boolean", required: false, defaultValue: true, input: false },
      },
    },
    // Con modelo="Cajero", estos nombres apuntan a CredencialCajero y SessionCajero.
    // Este modelo guarda la credencial del cargo.
    account: { modelName: `Credencial${modelo}` },
    // Este otro modelo guarda sesiones y recibe el límite de tiempo de duracion-sesion.ts.
    session: { modelName: `Session${modelo}`, ...duracionSesionCowPay },
    // Better Auth espera la consulta antes de abrir la sesión. Si devuelve false, el usuario no entra.
    databaseHooks: {
      session: {
        // Esta comprobación se ejecuta justo antes de guardar una sesión nueva.
        create: {
          // Busca si sigue activa la cuenta identificada por sesion.userId.
          before: async (sesion) => (await cuentaPersonalActiva(cargo, sesion.userId))
            // Si la cuenta sigue activa, aplica el vencimiento máximo.
            ? limitarVencimientoSesion(sesion)
            // Si la cuenta está inactiva o no existe, cancela la creación.
            : false,
        },
      },
    },
    // El mismo nombre de modelo permite separar las verificaciones por cargo.
    verification: { modelName: `Verificacion${modelo}` },
    // Permite el acceso con correo y contraseña. autoSignIn evita iniciar sesión automáticamente tras un registro.
    emailAndPassword: { enabled: true, autoSignIn: false },
    // Las cuentas y sus cambios se gestionan desde el panel de Admin.
    // Bloquea las rutas de registro y edición directa para que esos cambios pasen por el administrador.
    disabledPaths: ["/sign-up/email", "/update-user"],
    // Conecta Better Auth a las cookies de Next.js para los cambios hechos desde el servidor.
    plugins: [nextCookies()],
  });
}

// Los archivos mesero.ts, cocina.ts y caja.ts toman su configuración de este objeto.
export const accesosPersonal = {
  mesero: {
    // Arma el acceso con los modelos de Mesero y la ruta /api/auth/mesero.
    auth: configurarAccesoPersonal("Mesero", "mesero", "MESERO"),
    buscarPorCorreo: (email: string) =>
      // Busca el correo único de un mesero y pide únicamente el id de la cuenta.
      prisma.mesero.findUnique({ where: { email }, select: { id: true } }),
  },
  cocina: {
    // Arma el acceso con los modelos de Cocina y la ruta /api/auth/cocina.
    auth: configurarAccesoPersonal("Cocina", "cocina", "COCINA"),
    buscarPorCorreo: (email: string) =>
      // Busca el correo único de cocina y pide únicamente el id de la cuenta.
      prisma.cocina.findUnique({ where: { email }, select: { id: true } }),
  },
  caja: {
    // Arma el acceso con los modelos de Cajero y la ruta /api/auth/caja.
    auth: configurarAccesoPersonal("Cajero", "caja", "CAJA"),
    buscarPorCorreo: (email: string) =>
      // Busca el correo único de un cajero y pide únicamente el id de la cuenta.
      prisma.cajero.findUnique({ where: { email }, select: { id: true } }),
  },
};
