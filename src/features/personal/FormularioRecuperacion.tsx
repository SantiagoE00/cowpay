import Link from "next/link";
import { Mail } from "lucide-react";
// Next.js llama a esta función al recibir el formulario. La función corre en el servidor.
import { enviarSolicitudPersonal } from "../../server/auth/recuperacion-personal-actions";
import { BotonSolicitudClave, ErrorSolicitudClave } from "./ControlesSolicitudClave";
import { cargosPersonal, type CargoPersonal } from "./cargos";
import styles from "../mesero/styles/RecuperarPage.module.css";

// El formulario pasa el cargo a la acción del servidor para dirigir la solicitud al administrador correspondiente.
export function FormularioRecuperacion({ cargo, enviada, error }: { cargo: CargoPersonal; enviada: boolean; error?: string }) {
  return (
    <main className={styles.page}>
      {/* bind deja el cargo preparado para que la acción del servidor reciba luego el correo del formulario. */}
      {/* Por ejemplo, en Mesero la acción recibe MESERO y los datos de este formulario. */}
      <form className={styles.contenedor} action={enviarSolicitudPersonal.bind(null, cargo)}>
        <h1 className={styles.formularios}>Solicitar cambio de contraseña</h1>
        {/* La confirmación es la misma con y sin una cuenta activa para mantener privado ese dato. */}
        {enviada ? (
          <p className={styles.formularios} role="status">Si tu correo corresponde a una cuenta activa, el administrador de tu restaurante recibirá la solicitud.</p>
        ) : (
          <>
            <p className={styles.formularios}>El administrador de tu restaurante revisará la solicitud de {cargosPersonal[cargo].nombre.toLowerCase()}.</p>
            <label className={styles.formularios} htmlFor="correo-recuperacion">Correo electrónico</label>
            <div className={styles.contenedorFormulario}>
              <Mail className={styles.icono} size={18} aria-hidden="true" />
              {/* name="correo" es la llave que usa datos.get("correo") al llegar al servidor. */}
              <input className={styles.formularios} id="correo-recuperacion" name="correo" type="email" autoComplete="username"
                placeholder="nombre@ejemplo.com" maxLength={254}
                aria-invalid={error === "correo" || undefined}
                aria-describedby={error === "correo" ? "error-recuperacion" : undefined}
                required />
            </div>
            <ErrorSolicitudClave error={error} />
            <BotonSolicitudClave className={styles.boton} />
          </>
        )}
        <Link className={styles.formularios} href={`${cargosPersonal[cargo].ruta}/login`}>Volver al inicio de sesión</Link>
      </form>
    </main>
  );
}
