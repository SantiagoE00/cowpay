import { InicioSuperadminPage } from "../../../features/superadmin/pages/InicioSuperadminPage";
import { requerirSesionSuperadmin } from "../../../server/auth/superadmin";

// `async` permite esperar la sesión antes de construir la pantalla.
export default async function Page() {
  // La sesión aporta el nombre del superadmin. Los indicadores del tablero son datos de ejemplo.
  // La función de autenticación redirige si la sesión no sirve. Cuando sí sirve, se extrae `user` de la respuesta.
  const { user } = await requerirSesionSuperadmin();
  // `InicioSuperadminPage` recibe `nombre` como prop y toma las métricas de su propio módulo de demostración.
  return <InicioSuperadminPage nombre={user.name} />;
}
