// PrismaPg habla con PostgreSQL. PrismaClient ofrece funciones como findUnique y update.
import { PrismaPg } from "@prisma/adapter-pg";
// Este código se crea a partir de schema.prisma al ejecutar prisma generate.
import { PrismaClient } from "./../../generated/prisma/client";

// Prepara el cliente que permite al servidor consultar PostgreSQL.
function crearClientePrisma() {
  // DATABASE_URL indica a qué servidor y base de PostgreSQL conectarse.
  // Next.js carga esta variable de .env en el servidor.
  const direccion = process.env.DATABASE_URL;

  // !direccion se cumple si falta la variable o está vacía.
  if (!direccion) {
    // throw interrumpe la creación del cliente para que sea claro qué falta configurar.
    throw new Error("Falta DATABASE_URL en el archivo .env");
  }

  // PrismaPg comunica Prisma con PostgreSQL. El cliente generado da acceso
  // a los modelos de schema.prisma, por ejemplo prisma.comensal.
  const adapter = new PrismaPg({ connectionString: direccion });
  // El cliente recibe esa conexión. Los otros archivos usan el cliente para hablar con la base.
  return new PrismaClient({ adapter });
}

// En desarrollo conserva el cliente entre recargas para no abrir muchas conexiones a la base.
// globalThis es el espacio compartido por los archivos de esta ejecución de Node.
const globalParaPrisma = globalThis as {
  // ? significa que el cliente todavía puede faltar. ReturnType toma el tipo que devuelve la función.
  prisma?: ReturnType<typeof crearClientePrisma>;
};

// ??= crea el cliente una vez si todavía no hay uno. Los servicios importan esta misma instancia.
export const prisma = (globalParaPrisma.prisma ??= crearClientePrisma());

// !== pregunta si estamos en un modo distinto de producción.
if (process.env.NODE_ENV !== "production") {
  // Deja el cliente guardado para reutilizarlo cuando recargue el servidor de desarrollo.
  globalParaPrisma.prisma = prisma;
}
