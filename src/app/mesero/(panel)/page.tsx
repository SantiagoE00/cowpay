import { MeseroInicioPage } from "../../../features/mesero/pages/MeseroInicioPage";
import { requerirSesionMesero } from "../../../server/auth/mesero";

// Comprueba la sesión en el servidor antes de abrir el resumen del salón.
export default async function Page() {
  // Comprueba el acceso antes de devolver esta página. La función compartida evita repetir la consulta dentro de la misma petición.
  await requerirSesionMesero();
  // MeseroInicioPage muestra el resumen y la gráfica con cifras de ejemplo.
  return <MeseroInicioPage />;
}
