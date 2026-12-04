"use client";

// "use client" permite manejar el envío del formulario y usar window en el navegador.
import { LockKeyhole, UserRound } from "lucide-react";
import Link from "next/link";
import { authComensalClient } from "../auth-client";
import { BotonGoogle } from "../components/BotonGoogle";
import { CampoAcceso } from "../components/CampoAcceso";
import { FormularioAcceso } from "../components/FormularioAcceso";
import { PresentacionAcceso } from "../components/PresentacionAcceso";
import styles from "../styles/EntrarPage.module.css";

// async hace que la función devuelva una Promise. Quien la llama puede usar
// await para esperar el resultado sin bloquear el navegador.
async function iniciarSesion(datos: FormData) {
  // FormData usa los nombres de los campos. ?? "" da un texto vacío si falta el valor.
  // Quitamos los espacios de los extremos y pasamos el identificador a minúsculas.
  const identificador = String(datos.get("identificador") ?? "")
    .trim()
    .toLowerCase();
  // Conservamos la contraseña tal como fue escrita, incluidos sus espacios.
  const password = String(datos.get("password") ?? "");
  // Un checkbox sin marcar no entra en FormData. Si está marcado, la cookie
  // puede persistir al cerrar el navegador dentro del límite de dos horas.
  const rememberMe = datos.has("recordarme");
  // Si la petición tarda más de 25 segundos, el navegador deja de esperar.
  const opciones = { signal: AbortSignal.timeout(25_000) };

  // Sin correo o nombre de usuario, regresamos el aviso al formulario antes de llamar al servidor.
  if (!identificador)
    return "Escribe tu correo electrónico o nombre de usuario.";

  // ? : elige solo una opción. Con @, manda el correo. Sin @, manda el usuario.
  // await espera la respuesta de la API. El servidor llega a PostgreSQL con
  // Better Auth y Prisma. Esta pantalla se queda con error mediante { error }.
  const { error } = identificador.includes("@")
    ? await authComensalClient.signIn.email(
        { email: identificador, password, rememberMe },
        opciones,
      )
    : await authComensalClient.signIn.username(
        { username: identificador, password, rememberMe },
        opciones,
      );

  // null le indica a FormularioAcceso que llame a alCompletar. Un texto se muestra
  // como aviso. HTTP 429 indica demasiados intentos y 5xx indica un fallo del servidor.
  if (!error) return null;
  // 429 es el código que indica que el servidor pide esperar antes de hacer otro intento.
  if (error.status === 429)
    return "Has hecho varios intentos. Espera un momento y vuelve a intentarlo.";
  // Los códigos desde 500 indican un problema al atender la solicitud.
  if (error.status >= 500)
    return "No pudimos iniciar sesión. Inténtalo de nuevo en un momento.";

  // Los demás fallos usan un solo mensaje que pide revisar los datos de acceso.
  return "El correo, el usuario o la contraseña son incorrectos.";
}

// La página de /login entrega estas props. El booleano permite mostrar el acceso
// de Google y el texto opcional deja mostrar el error al regresar de ese servicio.
export function EntrarPage({
  googleHabilitado,
  errorGoogle,
}: {
  googleHabilitado: boolean;
  errorGoogle?: string;
}) {
  return (
    <main className={styles.page}>
      <PresentacionAcceso />
      <section className={styles.acceso} aria-labelledby="titulo-login">
        <div className={`${styles.contenido} ${styles.contenidoLogin}`}>
          <h1 id="titulo-login">
            <span className={styles.soloEscritorio}>
              ¡Bienvenido de vuelta!
            </span>
            <span className={styles.soloMovil}>Iniciar sesión</span>
          </h1>
          <p className={styles.soloEscritorio}>
            Entra para ver tus favoritos, tu historial y tus reseñas.
          </p>
          {/* Primero se ejecuta alEnviar. Si devuelve null, alCompletar abre
              /comensal, donde el servidor comprueba la cookie de sesión. */}
          {/* FormularioAcceso coloca los CampoAcceso en su <form> como children.
              Al enviar, crea FormData con sus name y llama a iniciarSesion(datos). */}
          <FormularioAcceso
            boton="Entrar"
            textoEnviando="Iniciando sesión…"
            alEnviar={iniciarSesion}
            alCompletar={() => window.location.replace("/comensal")}
          >
            {/* El atributo name indica con qué nombre leerá FormData el correo o usuario al pulsar «Entrar». */}
            <CampoAcceso
              id="identificador"
              name="identificador"
              etiqueta="Correo electrónico o nombre de usuario"
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="next"
              placeholder="Escribe tu correo o usuario"
              icono={<UserRound size={18} aria-hidden="true" />}
            />
            <CampoAcceso
              id="clave"
              name="password"
              etiqueta="Contraseña"
              type="password"
              autoComplete="current-password"
              enterKeyHint="go"
              placeholder="Escribe tu contraseña"
              icono={<LockKeyhole size={18} aria-hidden="true" />}
              puedeMostrarClave
            />
            <div className={styles.opciones}>
              <label className={styles.recordarme}>
                <input type="checkbox" name="recordarme" />
                <span>Recordarme</span>
              </label>
              <Link href="/recuperar">¿Olvidaste tu contraseña?</Link>
            </div>
          </FormularioAcceso>
          <div className={styles.separador}>
            <span>o</span>
          </div>
          {/* Google usa su propio botón. El aviso legal se muestra con el mismo booleano. */}
          <BotonGoogle
            habilitado={googleHabilitado}
            errorGoogle={errorGoogle}
          />
          {googleHabilitado && (
            <p className={styles.avisoGoogle}>
              Al crear una cuenta con Google, aceptas los{" "}
              <Link href="/legal/terminos">términos de servicio</Link> y la{" "}
              <Link href="/legal/privacidad">política de privacidad</Link>.
            </p>
          )}
          <p className={styles.crearCuenta}>
            ¿No tienes cuenta? <Link href="/registro">Crear cuenta gratis</Link>
          </p>
          <footer className={styles.pieAcceso}>
            <Link href="/" className={styles.volver}>
              Volver al inicio
            </Link>
          </footer>
        </div>
      </section>
    </main>
  );
}
