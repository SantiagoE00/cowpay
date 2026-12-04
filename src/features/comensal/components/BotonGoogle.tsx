"use client";

// Botón compartido para entrar, registrarse o vincular Google. El servidor indica si el proveedor está configurado.
import { LoaderCircle } from "lucide-react";
import { useState } from "react";
import { GoogleIcon } from "../../../components/ui/GoogleIcon";
import { authComensalClient } from "../auth-client";
import styles from "../styles/EntrarPage.module.css";

type BotonGoogleProps = {
  habilitado: boolean;
  modo?: "entrar" | "registrar" | "vincular";
  errorGoogle?: string;
  className?: string;
  validar?: () => string | undefined;
};

const textos = {
  entrar: "Continuar con Google",
  registrar: "Registrarme con Google",
  vincular: "Vincular cuenta de Google",
};

function explicarError(codigo?: string) {
  // Los códigos de retorno vienen de Google o Better Auth. La interfaz los presenta como instrucciones para continuar.
  if (!codigo) return "";
  if (codigo === "access_denied") return "Cancelaste el acceso con Google. Puedes intentarlo de nuevo.";
  if (codigo === "state_mismatch" || codigo === "state_invalid" || codigo === "state_not_found") {
    return "El intento de inicio con Google ya no es válido. Pulsa Continuar con Google para empezar de nuevo.";
  }
  if (codigo === "account_not_linked") {
    return "Ese correo ya tiene una cuenta en CowPay. Entra con tu contraseña y vincula Google en Mi perfil.";
  }
  if (codigo === "email_does_not_match") return "Elige una cuenta de Google con el mismo correo de tu cuenta de CowPay.";
  return "No pudimos conectar con Google. Inténtalo de nuevo.";
}

export function BotonGoogle({ habilitado, modo = "entrar", errorGoogle, className, validar }: BotonGoogleProps) {
  // enviando guarda si el botón está esperando al servidor, y mensaje guarda el aviso que se verá en pantalla.
  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState<string>();

  async function continuar() {
    // El botón se detiene si falta la configuración de Google o si ya hay una solicitud en curso.
    if (!habilitado || enviando) return;

    // RegistroPage pasa una comprobación de términos aquí; entrar y vincular pueden omitirla.
    const errorValidacion = validar?.();
    if (errorValidacion) {
      setMensaje(errorValidacion);
      return;
    }

    // Borra el aviso anterior y cambia el botón al estado de espera.
    setMensaje("");
    setEnviando(true);

    // Cada flujo vuelve a su propia pantalla si Google rechaza el acceso o el usuario lo cancela.
    const rutaError = { entrar: "/login", registrar: "/registro", vincular: "/comensal/ajustes" }[modo];
    const opciones = {
      // Se le pide a Better Auth que inicie la verificación con Google.
      provider: "google" as const,
      // Es la página de CowPay que se abre después del acceso. Para entrar, el destino es /comensal.
      callbackURL: modo === "vincular" ? "/comensal/ajustes" : "/comensal",
      // Si el usuario cancela o la verificación falla, regresa a la pantalla de origen para mostrar el aviso.
      errorCallbackURL: rutaError,
      // Se pide la dirección de Google como parte de la respuesta para que el botón decida cuándo abrirla.
      disableRedirect: true,
    };
    // El navegador espera hasta 25 segundos para recibir la dirección de Google.
    const peticion = { signal: AbortSignal.timeout(25_000) };

    // Better Auth devuelve la URL de Google con disableRedirect; navegamos cuando la respuesta trae una URL válida.
    try {
      // Vincular añade Google a una sesión existente. Entrar y registrar inician el acceso social.
      const { data, error } = modo === "vincular"
        ? await authComensalClient.linkSocial(opciones, peticion)
        : await authComensalClient.signIn.social(opciones, peticion);

      // Con una respuesta exitosa y una dirección disponible, el navegador sale de CowPay hacia Google.
      if (!error && data?.url) {
        // Al terminar allí, Google vuelve al servidor de CowPay para que Better Auth complete la entrada.
        window.location.assign(data.url);
        return;
      }
    } catch {
      // El usuario puede volver a intentar después de un error de conexión.
    }

    setMensaje("No pudimos conectar con Google. Inténtalo de nuevo.");
    // Si el flujo no redirige, quitar el estado de envío vuelve a habilitar el botón.
    setEnviando(false);
  }

  return (
    <>
      <button
        type="button"
        className={className ? `${styles.botonGoogle} ${className}` : styles.botonGoogle}
        disabled={!habilitado || enviando}
        onClick={continuar}
      >
        {enviando ? (
          <span className={styles.cargando}><LoaderCircle size={18} aria-hidden="true" /> Abriendo Google…</span>
        ) : (
          <><GoogleIcon />{textos[modo]}</>
        )}
      </button>
      {/* Muestra primero el aviso de este intento. Si falta, traduce el código de la dirección al regresar de Google. */}
      <p className={`${styles.error} ${styles.errorGoogle}`} role="status">
        {mensaje ?? explicarError(errorGoogle)}
      </p>
    </>
  );
}
