import Link from "next/link";
import { cargosPersonal, esCargoPersonal } from "../../../features/personal/cargos";
// El formulario ejecuta esta acción para cambiar la clave en el servidor.
import { completarRestablecimientoPersonal } from "../../../server/auth/recuperacion-personal-actions";
import styles from "../../../features/mesero/styles/RecuperarPage.module.css";

// Evita exponer la URL con el token a sitios externos mediante el encabezado Referer.
export const metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function Page({
  // Next.js entrega los valores de la URL. Por ejemplo, ?estado=listo&cargo=CAJA.
  searchParams,
}: {
  searchParams: Promise<{ token?: string; estado?: string; cargo?: string }>;
}) {
  // await espera los parámetros de la URL y las llaves nos dejan tomar los tres campos por nombre.
  const { token, estado, cargo } = await searchParams;
  // La pantalla revisa el formato. La acción confirma vigencia y uso del enlace en la base.
  const valido = typeof token === "string" && /^[A-Za-z0-9_-]{43}$/.test(token);
  // El cargo se valida antes de usarlo para armar el enlace de regreso.
  // ? : elige el login del cargo si es válido y /login en cualquier otro caso.
  const ruta = esCargoPersonal(cargo) ? `${cargosPersonal[cargo].ruta}/login` : "/login";

  return (
    <main className={styles.page}>
      {/* bind fija el token como primer argumento. Al enviar, Next pasa FormData como segundo argumento. */}
      {/* Si el enlace trae un código con el formato correcto, se muestra el formulario. */}
      {valido ? (
        <form className={styles.contenedor} action={completarRestablecimientoPersonal.bind(null, token)}>
          <h1 className={styles.formularios}>Elige una contraseña nueva</h1>
          <p className={styles.formularios}>Usa entre 8 y 128 caracteres.</p>
          {/* El parámetro estado viene de la acción del servidor y elige el aviso que se muestra. */}
          {estado === "clave" && <p className={styles.errorRestablecer} role="alert">Revisa la longitud y confirma la misma contraseña.</p>}
          {estado === "error" && <p className={styles.errorRestablecer} role="alert">No se pudo cambiar la contraseña. Inténtalo de nuevo.</p>}
          <label className={styles.formularios} htmlFor="nueva-clave">Contraseña nueva</label>
          <div className={styles.contenedorFormulario}>
            {/* La acción lee este valor con datos.get("clave"). */}
            <input className={styles.formularios} id="nueva-clave" name="clave" type="password" autoComplete="new-password"
              minLength={8} maxLength={128} required />
          </div>
          <label className={styles.formularios} htmlFor="confirmacion">Confirmar contraseña</label>
          <div className={styles.contenedorFormulario}>
            {/* El segundo valor viaja como confirmacion para compararlo con clave. */}
            <input className={styles.formularios} id="confirmacion" name="confirmacion" type="password" autoComplete="new-password"
              minLength={8} maxLength={128} required />
          </div>
          <button className={styles.boton} type="submit">Guardar contraseña</button>
        </form>
      ) : (
        <section className={styles.contenedor}>
          {/* Con estado=listo el cambio ya se guardó. Los demás estados aquí indican enlace no disponible. */}
          <h1 className={styles.formularios}>{estado === "listo" ? "Contraseña actualizada" : "Enlace no disponible"}</h1>
          <p className={styles.formularios}>{estado === "listo" ? "Ya puedes iniciar sesión con tu nueva contraseña." : "El enlace no es válido o venció. Solicita un nuevo enlace a tu administrador."}</p>
          <Link className={styles.formularios} href={ruta}>{estado === "listo" ? "Iniciar sesión" : "Volver a CowPay"}</Link>
        </section>
      )}
    </main>
  );
}
