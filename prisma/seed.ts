// Carga .env porque corremos este archivo desde la terminal.
import "dotenv/config";
// Esta API interna crea la cuenta y guarda su acceso por contraseña.
import { authSuperAdmin } from "../src/server/auth/superadmin";
// Es el cliente que puede consultar o cambiar datos en PostgreSQL.
import { prisma } from "../src/server/db/prisma";

// Crea la primera cuenta interna con Better Auth, que se encarga de guardar la clave como hash.
try {
  // Toma el correo del Superadmin de la configuración local.
  const email = process.env.SUPERADMIN_EMAIL;
  // Toma la contraseña del mismo archivo de configuración.
  const password = process.env.SUPERADMIN_PASSWORD;

  // || significa «o». Si falta cualquiera de los dos datos, el script se detiene.
  if (!email || !password) {
    throw new Error(
      "Falta SUPERADMIN_EMAIL o SUPERADMIN_PASSWORD en el archivo .env",
    );
  }

  // count consulta cuántos registros hay. Si ya existe uno, la inicialización se salta.
  if ((await prisma.superAdmin.count()) > 0) {
    // Muestra el resultado en la terminal sin crear otra cuenta.
    console.log("Ya existe una cuenta de SuperAdmin.");
  } else {
    // await espera a que Better Auth termine de guardar la cuenta.
    await authSuperAdmin.api.signUpEmail({
      // body reúne los datos que recibe Better Auth para hacer el alta.
      body: { name: "Oscar Rojas", email, password },
    });

    console.log("Cuenta inicial de SuperAdmin creada.");
  }
} finally {
  // finally se ejecuta incluso si algo falla. Cierra la conexión para que termine el script.
  await prisma.$disconnect();
}
