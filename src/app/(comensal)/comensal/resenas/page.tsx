// Ruta privada de reseñas escritas por el comensal. Actualmente presenta la pantalla vacía tras comprobar la sesión.
import { ResenasPage } from "../../../../features/comensal/pages/ResenasPage";
import { requerirSesionComensal } from "../../../../server/auth/comensal";

export default async function Page() {
  // La sesión determina si puede abrirse la ruta. ResenasPage aún no recibe ni carga registros del usuario.
  await requerirSesionComensal();
  // Al confirmar la sesión se entrega la vista vacía. Los datos de reseñas todavía no están conectados.
  return <ResenasPage />;
}
