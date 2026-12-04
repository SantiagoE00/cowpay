// Ruta privada de visitas y recibos. La sesión es obligatoria aunque la pantalla aún solo muestre el estado vacío.
import { HistorialPage } from "../../../../features/comensal/pages/HistorialPage";
import { requerirSesionComensal } from "../../../../server/auth/comensal";

export default async function Page() {
  // La comprobación ocurre en el servidor antes de entregar HistorialPage. La vista todavía no recibe visitas ni recibos.
  await requerirSesionComensal();
  // Una vez confirmada la sesión, se entrega el panel provisional. Aquí aún no se consultan visitas ni recibos.
  return <HistorialPage />;
}
