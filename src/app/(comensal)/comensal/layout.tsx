// Marco de /comensal. Obtiene el nombre de la sesión y mantiene la búsqueda compartida mientras se navega dentro de la cuenta.
import type { ReactNode } from "react";
import { BusquedaComensal } from "../../../features/comensal/components/BusquedaComensal";
import { NavCuentaComensal } from "../../../features/comensal/components/NavCuentaComensal";
import styles from "../../../features/comensal/styles/InicioComensalPage.module.css";
import { requerirSesionComensal } from "../../../server/auth/comensal";

// Todas las páginas privadas del comensal pasan por este marco común antes de mostrar su contenido.
export default async function Layout({ children }: { children: ReactNode }) {
  // El servidor comprueba la sesión antes de mostrar cualquier página de este panel.
  // Si falta o venció, requerirSesionComensal redirige a /login.
  const { user } = await requerirSesionComensal();

  return (
    <div className={styles.cuenta}>
      {/* El buscador de la barra y el catálogo quedan dentro del mismo proveedor, por eso comparten el texto buscado. */}
      <BusquedaComensal>
        {/* El menú toma el nombre que el servidor encontró al revisar la cookie de la visita. */}
        <NavCuentaComensal nombre={user.name} />
        {/* children es la página activa de /comensal. Cambiar de página no desmonta este layout. */}
        {children}
      </BusquedaComensal>
    </div>
  );
}
