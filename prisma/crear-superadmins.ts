// Carga .env antes de abrir la conexión a la base.
import "dotenv/config";
// readFile lee un archivo del computador sin bloquear las demás tareas de Node.
import { readFile } from "node:fs/promises";
import { authSuperAdmin } from "../src/server/auth/superadmin";
import { prisma } from "../src/server/db/prisma";

type NuevoSuperAdmin = {
  // Nombre que aparecerá en el panel.
  name: string;
  // Correo que identifica la cuenta.
  email: string;
  // Clave inicial que se le pasará a Better Auth.
  password: string;
};

// Carga cuentas internas desde un archivo local. Si ya existen, conserva sus credenciales.
try {
  // utf8 pide el contenido como texto para leer el JSON.
  const archivo = await readFile(".env.superadmins.json", "utf8");
  // JSON.parse pasa el texto a datos de JavaScript. [] indica una lista de cuentas.
  const cuentas: NuevoSuperAdmin[] = JSON.parse(archivo);

  // Lee cada persona del JSON y busca su correo normalizado antes de crearla.
  for (const cuenta of cuentas) {
    // Quita espacios y convierte a minúsculas para comparar los correos igual.
    const email = cuenta.email.trim().toLowerCase();
    // findUnique espera cero o una fila porque cada correo es único en Superadmin.
    const existente = await prisma.superAdmin.findUnique({
      // where indica qué correo buscar.
      where: { email },
    });

    if (existente) {
      console.log(`Ya existe la cuenta de ${cuenta.name}.`);
      // continue salta esta vuelta y sigue con la próxima persona de la lista.
      continue;
    }

    // La API interna crea el usuario y su credencial igual que en seed.ts.
    await authSuperAdmin.api.signUpEmail({
      // body agrupa los valores para guardar a esta persona.
      body: { name: cuenta.name, email, password: cuenta.password },
    });

    console.log(`Cuenta creada para ${cuenta.name}.`);
  }
} finally {
  // Cierra las conexiones aunque haya fallado alguna creación.
  await prisma.$disconnect();
}
