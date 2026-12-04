import type { ReactNode } from "react";
import { CocinaHeader } from "../../../features/cocina/components/CocinaHeader";
import styles from "../../../features/cocina/styles/CocinaPanel.module.css";
import {
  consultarRestauranteCocina,
  requerirSesionCocina,
} from "../../../server/auth/cocina";

type LayoutProps = { children: ReactNode };

// Layout del panel de cocina: protege todas sus páginas y pone el header arriba.
export default async function Layout({ children }: LayoutProps) {
  // Sin sesión de cocina, requerirSesionCocina redirige a /cocina/login.
  // await espera la comprobación. { user } toma los datos del usuario de la sesión devuelta.
  const { user } = await requerirSesionCocina();
  // Nombre del restaurante de la cuenta, para mostrarlo en el header.
  // La consulta usa el restaurante de la cuenta validada y devuelve solo su nombre.
  const restaurante = await consultarRestauranteCocina(user.restauranteId);

  return (
    <div className={styles.panel}>
      {/* Si la consulta no devuelve un nombre, ?? usa el texto Restaurante. */}
      <CocinaHeader
        nombreCocina={user.name}
        nombreRestaurante={restaurante?.nombre ?? "Restaurante"}
      />
      {/* children es la página activa del panel, debajo de CocinaHeader. */}
      {children}
    </div>
  );
}
