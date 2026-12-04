// Carga las variables de .env si ejecutamos el comando desde la terminal.
import "dotenv/config";
// Prisma lee el objeto que devuelve esta función al ejecutar sus comandos.
import { defineConfig } from "prisma/config";

export default defineConfig({
  // Los comandos de Prisma leen aquí los modelos y encuentran el historial SQL.
  schema: "prisma/schema.prisma",
  migrations: {
    // Es la carpeta con los pasos SQL que construyen o actualizan la base.
    path: "prisma/migrations",
  },
  // Esta direccion la usan los comandos de Prisma. Prefiere la conexion directa y usa DATABASE_URL como alternativa.
  datasource: {
    // ?? elige DATABASE_URL cuando DIRECT_URL no está definida.
    url: process.env.DIRECT_URL ?? process.env.DATABASE_URL,
    // Base temporal que Prisma puede usar al preparar migraciones en desarrollo.
    shadowDatabaseUrl: process.env["SHADOW_DATABASE_URL"],
  },
});
