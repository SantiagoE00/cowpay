// Ruta privada de restaurantes guardados. La sesión es obligatoria aunque la pantalla aún solo muestre el estado vacío.
import { FavoritosPage } from "../../../../features/comensal/pages/FavoritosPage";
import { requerirSesionComensal } from "../../../../server/auth/comensal";

export default async function Page() {
  // requerirSesionComensal redirige a /login si falta la sesión. FavoritosPage solo dibuja el estado vacío.
  await requerirSesionComensal();
  // La comprobación se hace antes de devolver el panel. La vista todavía no recibe una lista de restaurantes.
  return <FavoritosPage />;
}
