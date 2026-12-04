// Carga el nombre y el correo desde la sesión. Cuando Google está configurado, consulta las credenciales vinculadas a esa misma cuenta.
import { headers } from "next/headers";
import { AjustesPage } from "../../../../features/comensal/pages/AjustesPage";
import { authComensal, requerirSesionComensal } from "../../../../server/auth/comensal";
import { proveedorGoogleComensal } from "../../../../server/auth/google-comensal";

export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string | string[] }> }) {
  // Si la cookie falta o ya no sirve, requerirSesionComensal abre /login y este código deja de ejecutarse.
  const { user } = await requerirSesionComensal();
  // Lee el mensaje que Google puede devolver en ?error de la dirección.
  const { error } = await searchParams;
  // listUserAccounts usa las cabeceras de la petición para consultar las credenciales de quien inició sesión.
  const googleVinculado = proveedorGoogleComensal
    // some revisa si al menos una de las cuentas vinculadas dice que su proveedor es Google.
    ? (await authComensal.api.listUserAccounts({ headers: await headers() })).some(({ providerId }) => providerId === "google")
    // Si Google no está configurado, se omite la consulta a la base de datos.
    : false;

  // AjustesPage recibe datos listos para mostrar. El archivo de ruta resuelve la sesión y el estado de Google en el servidor.
  return (
    <AjustesPage
      nombre={user.name}
      correo={user.email}
      googleHabilitado={Boolean(proveedorGoogleComensal)}
      googleVinculado={googleVinculado}
      errorGoogle={typeof error === "string" ? error : undefined}
    />
  );
}
