"use client";

// Comparte la validación, el estado de envío y los avisos de los formularios de acceso. Cada pantalla aporta su operación en alEnviar.
import { CircleAlert, LoaderCircle } from "lucide-react";
import { createContext, useContext, useState, type ReactNode, type SubmitEvent } from "react";
import styles from "../styles/EntrarPage.module.css";

type FormularioAccesoProps = {
  // Son los campos que EntrarPage entrega entre las etiquetas de FormularioAcceso.
  children: ReactNode;
  boton: string;
  // En /login, esta función es iniciarSesion. Recibe los valores y devuelve null si el acceso sale bien o un texto si falla.
  alEnviar: (datos: FormData) => Promise<string | null>;
  // Es la tarea que sigue si todo sale bien. EntrarPage la usa para abrir /comensal.
  alCompletar?: () => void;
  textoEnviando?: string;
  confirmarClave?: boolean;
};

type ErrorCampo = { campo: string; mensaje: string };
// El contexto es el espacio compartido donde CampoAcceso y la casilla de términos leen si hay un error para su id.
const ContextoErrorCampo = createContext<ErrorCampo | null>(null);

export function useErrorCampo(campo: string) {
  const error = useContext(ContextoErrorCampo);
  return error?.campo === campo ? error.mensaje : undefined;
}

export function AvisoCampo({ campo, mensaje }: ErrorCampo) {
  return (
    <p id={`${campo}-error`} className={styles.errorCampo} role="alert">
      <CircleAlert size={15} aria-hidden="true" />
      {mensaje}
    </p>
  );
}

function mensajeCampoInvalido(campo: HTMLInputElement) {
  if (campo.name === "terminos") {
    return "Acepta los términos de servicio y la política de privacidad para continuar.";
  }
  if (campo.validity.valueMissing) return "Completa este campo.";
  if (campo.validity.typeMismatch) return "Escribe un correo electrónico válido.";
  if (campo.validity.tooShort) return `Escribe al menos ${campo.minLength} caracteres.`;
  if (campo.validity.tooLong) return `Escribe hasta ${campo.maxLength} caracteres.`;
  return "Revisa el valor de este campo.";
}

export function FormularioAcceso({
  children,
  boton,
  alEnviar,
  alCompletar,
  textoEnviando = "Enviando…",
  confirmarClave,
}: FormularioAccesoProps) {
  // useState conserva los datos de pantalla al actualizarla. La primera parte guarda el valor y la segunda lo cambia.
  const [mensaje, setMensaje] = useState("");
  // Distingue un aviso de error para que se muestre con su estilo.
  const [error, setError] = useState(false);
  // Mientras vale true, se muestra la espera y el botón queda deshabilitado.
  const [enviando, setEnviando] = useState(false);
  // Empieza vacío y, cuando falla un campo, guarda su id con el mensaje correspondiente.
  const [errorCampo, setErrorCampo] = useState<ErrorCampo | null>(null);

  // Al mostrar un error del campo se borra el aviso general y se mueve el foco al campo que requiere atención.
  function marcarCampo(campo: HTMLInputElement, mensaje: string) {
    setErrorCampo({ campo: campo.id, mensaje });
    setMensaje("");
    campo.focus();
  }

  async function revisarFormulario(evento: SubmitEvent<HTMLFormElement>) {
    // React llama esta función en onSubmit. Evitamos que el navegador recargue
    // la página para poder validar y enviar el formulario desde JavaScript.
    evento.preventDefault();
    // Ignora otro envío si el que hizo el usuario todavía está en curso.
    if (enviando) return;

    // currentTarget es el elemento form que tiene conectado el evento de envío.
    const formulario = evento.currentTarget;
    // Con noValidate podemos usar los mensajes propios y enfocar el primer campo inválido.
    const campoInvalido = formulario.querySelector<HTMLInputElement>("input:invalid");
    if (campoInvalido) {
      marcarCampo(campoInvalido, mensajeCampoInvalido(campoInvalido));
      return;
    }

    // FormData reúne los valores usando el atributo name de cada campo.
    // Por ejemplo, el login luego lee datos.get("identificador").
    const datos = new FormData(formulario);
    // Registro y restablecimiento comparan las dos contraseñas antes de enviarlas.
    if (
      confirmarClave &&
      datos.get("password") !== datos.get("confirmarClave")
    ) {
      const confirmacion = formulario.querySelector<HTMLInputElement>('[name="confirmarClave"]');
      if (confirmacion) marcarCampo(confirmacion, "Las contraseñas no coinciden.");
      return;
    }

    // Ya pasaron las comprobaciones del formulario. Limpia el aviso anterior antes de hacer la petición.
    setErrorCampo(null);
    setError(false);

    setMensaje("");
    setEnviando(true);

    try {
      // En el login, alEnviar es iniciarSesion. await espera el resultado de
      // esa función mientras el botón muestra el estado de carga.
      const errorEnvio = await alEnviar(datos);
      setError(errorEnvio !== null);
      setMensaje(errorEnvio ?? "");
      // ?.() ejecuta la función solo si la pantalla la proporcionó.
      if (errorEnvio === null) alCompletar?.();
    // Si la llamada se interrumpe, por ejemplo por conexión o por tiempo de espera, se muestra un aviso para reintentar.
    } catch {
      setError(true);
      setMensaje("No se pudo completar la solicitud. Inténtalo de nuevo.");
    } finally {
      // Vuelve a habilitar el botón tanto si la petición termina bien como si falla.
      setEnviando(false);
    }
  }

  return (
    <form
      className={styles.formulario}
      method="post"
      noValidate
      onChange={(evento) => {
        // Al corregir el campo señalado se borra su error. Escribir en otro campo conserva el aviso original.
        if (evento.target instanceof HTMLInputElement && evento.target.id === errorCampo?.campo) {
          setErrorCampo(null);
        }
      }}
      onSubmit={revisarFormulario}
    >
      <ContextoErrorCampo.Provider value={errorCampo}>{children}</ContextoErrorCampo.Provider>
      <button type="submit" className={styles.botonEntrar} disabled={enviando}>
        {enviando ? (
          <span className={styles.cargando}>
            <LoaderCircle size={18} aria-hidden="true" />
            {textoEnviando}
          </span>
        ) : boton}
      </button>
      <p className={error ? styles.error : styles.aviso} role="status">{mensaje}</p>
      <span className={styles.soloLectores} role="status">
        {enviando ? textoEnviando : ""}
      </span>
    </form>
  );
}
