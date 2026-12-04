import type { ReactNode } from "react";
import { MeseroHeader } from "../../../features/mesero/components/MeseroHeader";
import styles from "../../../features/mesero/styles/MeseroLayout.module.css";
import { requerirSesionMesero } from "../../../server/auth/mesero";

type MeseroLayoutProps = {
  children: ReactNode;
};

export default async function MeseroLayout({ children }: MeseroLayoutProps) {
  // Si no hay sesion, la comprobacion redirige al login y el panel no se renderiza.
  // Next.js espera a que mesero.ts compruebe la sesión antes de construir el contenido del panel.
  await requerirSesionMesero();

  return (
    <div className={styles.layout}>
      <aside className={styles.sidebar}>
        <MeseroHeader />
      </aside>
      {/* children contiene la pantalla actual y MeseroHeader permanece en la barra lateral. */}
      <div className={styles.content}>{children}</div>
    </div>
  );
}
