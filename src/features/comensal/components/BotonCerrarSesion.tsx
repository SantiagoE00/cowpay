// Delega el cierre de la sesión al servidor, que invalida la sesión de Better Auth y vuelve al formulario de ingreso.
import { LogOut } from "lucide-react";
// Al enviar el formulario, Next.js llama a esta función del servidor. Better Auth identifica la sesión con la cookie y la cierra.
import { cerrarSesionComensal } from "../../../server/auth/comensal-actions";
import styles from "../styles/InicioComensalPage.module.css";

export function BotonCerrarSesion() {
  // El formulario envía la acción de servidor cerrarSesionComensal desde el menú de la cuenta o la página de ajustes.
  return (
    <form action={cerrarSesionComensal}>
      {/* submit envía el formulario que tiene cerrarSesionComensal como acción. Al terminar, el servidor abre /login. */}
      <button type="submit" className={styles.cerrarSesion}>
        <LogOut size={17} aria-hidden="true" /> Cerrar sesión
      </button>
    </form>
  );
}
