"use client";

// Alta real de la cuenta del comensal con Better Auth. También permite empezar el registro con Google si está configurado.
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRef, useState, type Ref } from "react";
import { BotonGoogle } from "../components/BotonGoogle";
import { CampoAcceso } from "../components/CampoAcceso";
import {
  AvisoCampo,
  FormularioAcceso,
  useErrorCampo,
} from "../components/FormularioAcceso";
import { PresentacionAcceso } from "../components/PresentacionAcceso";
import styles from "../styles/EntrarPage.module.css";
import registro from "../styles/RegistroPage.module.css";
import { authComensalClient } from "../auth-client";

// FormularioAcceso llama a crearCuenta al pulsar «Crear cuenta», después de comprobar los campos y la aceptación de términos.
async function crearCuenta(datos: FormData) {
  // Es el límite de espera del navegador, que puede vencer aunque el servidor siga procesando la creación.
  const limite = AbortSignal.timeout(25_000);

  try {
    // await espera la respuesta al POST que auth-client envía a /api/auth/comensal/sign-up/email.
    const { error } = await authComensalClient.signUp.email(
      {
        // FormData guarda cada valor por el atributo name. Better Auth espera el nombre completo como name.
        name: String(datos.get("nombre") ?? "").trim(),
        // Se lee el campo email y se quitan los espacios de los extremos.
        email: String(datos.get("email") ?? "").trim(),
        // Se lee el nombre de usuario que servirá para iniciar sesión, quitando espacios de los extremos.
        username: String(datos.get("username") ?? "").trim(),
        // La contraseña se envía tal como se escribió. La confirmación se usa antes, en FormularioAcceso.
        password: String(datos.get("password") ?? ""),
      },
      // La señal hace que el navegador deje de esperar la respuesta a los 25 segundos.
      { signal: limite },
    );

    // Si el tiempo se agotó durante la petición, salta al catch para mostrar el aviso de espera agotada.
    limite.throwIfAborted();

    // Los códigos de Better Auth permiten distinguir un usuario repetido de un correo duplicado.
    // ?. permite leer el código solo cuando hay un error. Este caso indica que el nombre de usuario ya está ocupado.
    if (error?.code === "USERNAME_IS_ALREADY_TAKEN") {
      return "Ese nombre de usuario ya está en uso.";
    }

    // Este código indica que el servidor ya encontró una cuenta con ese correo.
    if (error?.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL") {
      return "Ya existe una cuenta de comensal con ese correo.";
    }

    // El formulario coloca cualquier texto devuelto como aviso. null indica éxito y activa la pantalla de confirmación.
    return error
      ? "No se pudo crear la cuenta. Revisa los datos e inténtalo de nuevo."
      : null;
  } catch (error) {
    // Si se agota el tiempo de espera, la cuenta pudo quedar creada aunque la respuesta no llegara.
    // Si falló por otro motivo, throw deja que FormularioAcceso muestre su aviso general.
    if (!limite.aborted) throw error;
    return "No pudimos confirmar si se creó la cuenta. Intenta iniciar sesión antes de volver a registrarte.";
  }
}

function TerminosRegistro({ referencia }: { referencia: Ref<HTMLInputElement> }) {
  // Lee el aviso de la casilla si FormularioAcceso detectó que estaba sin marcar.
  const error = useErrorCampo("terminos");

  return (
    <div className={registro.terminos}>
      <input
        ref={referencia}
        type="checkbox"
        id="terminos"
        name="terminos"
        aria-labelledby="texto-terminos"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "terminos-error" : undefined}
        required
      />
      <p id="texto-terminos">
        <label htmlFor="terminos">Acepto los</label>{" "}
        <Link href="/legal/terminos">términos de servicio</Link> y la{" "}
        <Link href="/legal/privacidad">política de privacidad</Link>.
      </p>
      {error && <AvisoCampo campo="terminos" mensaje={error} />}
    </div>
  );
}

export function RegistroPage({ googleHabilitado, errorGoogle }: { googleHabilitado: boolean; errorGoogle?: string }) {
  // Este estado cambia la pantalla de edición por la confirmación. La referencia permite comprobar los términos desde BotonGoogle.
  const [cuentaCreada, setCuentaCreada] = useState(false);
  // La referencia conserva acceso a la casilla real de HTML para que el botón de Google pueda leerla.
  const terminos = useRef<HTMLInputElement>(null);

  // El botón de Google queda fuera del formulario y comprueba los términos antes de redirigir.
  function validarTerminosGoogle() {
    // Si la casilla está marcada, la función no devuelve un aviso y BotonGoogle puede continuar.
    if (terminos.current?.checked) return;
    // Si falta marcarla, lleva el foco a la casilla y devuelve un mensaje para el botón.
    terminos.current?.focus();
    return "Acepta los términos de servicio y la política de privacidad para registrarte con Google.";
  }

  return (
    <main className={`${styles.page} ${registro.pagina}`}>
      <PresentacionAcceso />
      <div className={registro.panel}>
        <section className={registro.acceso} aria-labelledby="titulo-registro">
          <div className={`${styles.contenido} ${registro.contenido}`}>
            {cuentaCreada ? (
              <div className={registro.confirmacion}>
                <h1
                  id="titulo-registro"
                  tabIndex={-1}
                  ref={(titulo) => {
                    // Al aparecer la confirmación, lleva el foco al título para anunciar el cambio de pantalla.
                    titulo?.focus();
                  }}
                >
                  Tu cuenta está lista
                </h1>
                <p>
                  Ya puedes entrar a CowPay para explorar restaurantes y guardar
                  tus favoritos.
                </p>
                <Link href="/comensal" className={styles.botonEntrar}>
                  Ir a mi cuenta
                </Link>
              </div>
            ) : (
              <>
                <h1 id="titulo-registro">Crear tu cuenta</h1>
                <p>
                  Podrás iniciar sesión con tu correo o tu nombre de usuario.
                </p>
                {/* alEnviar hace la petición y alCompletar cambia a la confirmación. confirmarClave exige que ambas contraseñas coincidan antes de enviar. */}
                <FormularioAcceso
                  boton="Crear cuenta"
                  alEnviar={crearCuenta}
                  textoEnviando="Creando tu cuenta…"
                  alCompletar={() => setCuentaCreada(true)}
                  confirmarClave
                >
                  <div className={registro.fila}>
                    <CampoAcceso
                      id="nombre"
                      name="nombre"
                      etiqueta="Nombre completo"
                      type="text"
                      autoComplete="name"
                      placeholder="Ej. Oscar Rojas"
                    />
                    <CampoAcceso
                      id="usuario"
                      name="username"
                      etiqueta="Nombre de usuario"
                      type="text"
                      autoComplete="username"
                      autoCapitalize="none"
                      spellCheck={false}
                      placeholder="Ej. rx3card"
                    />
                  </div>
                  <CampoAcceso
                    id="correo"
                    name="email"
                    etiqueta="Correo electrónico"
                    type="email"
                    autoComplete="email"
                    placeholder="example@ejemplo.com"
                  />
                  <div className={registro.fila}>
                    <div>
                      <CampoAcceso
                        id="clave"
                        name="password"
                        etiqueta="Contraseña"
                        type="password"
                        autoComplete="new-password"
                        minLength={8}
                        maxLength={128}
                        placeholder="••••••••••••"
                        aria-describedby="requisito-clave"
                        puedeMostrarClave
                      />
                      <p className={registro.requisito} id="requisito-clave">
                        Mínimo 8 caracteres.
                      </p>
                    </div>
                    <CampoAcceso
                      id="confirmar-clave"
                      name="confirmarClave"
                      etiqueta="Confirmar contraseña"
                      type="password"
                      autoComplete="new-password"
                      placeholder="••••••••••••"
                      puedeMostrarClave
                    />
                  </div>
                  <TerminosRegistro referencia={terminos} />
                </FormularioAcceso>
                <div className={`${styles.separador} ${registro.separador}`}>
                  <span>o</span>
                </div>
                {/* Este botón recibe la configuración y el posible error de la ruta /registro. validar le indica que compruebe primero la casilla de términos. */}
                <BotonGoogle
                  modo="registrar"
                  habilitado={googleHabilitado}
                  errorGoogle={errorGoogle}
                  className={registro.botonGoogle}
                  validar={validarTerminosGoogle}
                />
                <p className={styles.crearCuenta}>
                  ¿Ya tienes cuenta? <Link href="/login">Iniciar sesión</Link>
                </p>
                <footer className={styles.pieAcceso}>
                  <Link href="/" className={styles.volver}>
                    Volver al inicio
                  </Link>
                </footer>
              </>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
