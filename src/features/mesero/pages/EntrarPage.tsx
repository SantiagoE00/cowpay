"use client";

import { createAuthClient } from "better-auth/react";
import {
  Bell,
  CheckCircle2,
  CircleAlert,
  ClipboardList,
  Eye,
  EyeOff,
  Info,
  LockKeyhole,
  Mail,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState, type SubmitEvent } from "react";
import styles from "../styles/EntrarPage.module.css";

// Cliente del navegador: envia las solicitudes de acceso al backend de Mesero.
const auth = createAuthClient({ basePath: "/api/auth/mesero" });

export function EntrarPage() {
  const [mensaje, setMensaje] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [mostrarClave, setMostrarClave] = useState(false);

  // Lee el formulario y pide al servidor que compruebe el correo y la clave.
  async function iniciarSesion(evento: SubmitEvent<HTMLFormElement>) {
    evento.preventDefault();

    const datos = new FormData(evento.currentTarget);
    const email = String(datos.get("correo") ?? "").trim();
    const password = String(datos.get("password") ?? "");
    // Una casilla marcada llega como “on” al formulario y se convierte en un booleano.
    const rememberMe = datos.get("mantenerSesion") === "on";

    setMensaje("");
    setEnviando(true);

    try {
      const { error } = await auth.signIn.email({
        email,
        password,
        rememberMe,
      });

      if (error) {
        setMensaje(
          error.status === 401
            ? "Correo o contraseña incorrectos. Intenta de nuevo."
            : "No pudimos iniciar sesión. Intenta de nuevo.",
        );
        return;
      }

      // Carga el panel para que su layout compruebe la sesión recién creada.
      window.location.assign("/mesero");
    } catch {
      setMensaje("No pudimos conectar con el servidor. Intenta de nuevo.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className={styles.page}>
      <div className={styles.imagen}>
        <Image
          className={styles.logo}
          src="/media/caja/logo.png"
          alt="CowPay"
          width={200}
          height={100}
        />
        <div className={styles.mensaje}>
          <h2>
            Atiende cada mesa
            <br />
            <span>sin perder el ritmo.</span>
          </h2>
          <p>CowPay conecta a los meseros con la cocina y la caja.</p>
          <ul className={styles.beneficios}>
            <li>
              <span className={styles.iconoBeneficio}>
                <ClipboardList size={20} aria-hidden="true" />
              </span>
              <div>
                <h3>Organizas tus pedidos</h3>
                <p>Envía cada solicitud a la mesa correcta.</p>
              </div>
            </li>
            <li>
              <span className={styles.iconoBeneficio}>
                <Bell size={20} aria-hidden="true" />
              </span>
              <div>
                <h3>Sigues el estado de la mesa</h3>
                <p>Recibes avisos cuando un pedido está listo.</p>
              </div>
            </li>
            <li>
              <span className={styles.iconoBeneficio}>
                <CheckCircle2 size={20} aria-hidden="true" />
              </span>
              <div>
                <h3>Atiendes sin enredos</h3>
                <p>Todo el servicio organizado desde un solo lugar.</p>
              </div>
            </li>
          </ul>
        </div>
      </div>
      <div className={styles.lado}>
        <section className={styles.contenedor} aria-labelledby="titulo-mesero">
          <header className={styles.encabezado}>
            <h1 id="titulo-mesero">
              Ingresar como <span>mesero</span>
            </h1>
            <p>
              Inicia sesión con tu correo y contraseña para empezar el turno.
            </p>
          </header>

          <form
            className={styles.formulario}
            method="post"
            onSubmit={iniciarSesion}
          >
            <div className={styles.campo}>
              <label htmlFor="correo">Correo electrónico</label>
              <div className={styles.entrada}>
                <Mail className={styles.icono} size={18} aria-hidden="true" />
                <input
                  id="correo"
                  name="correo"
                  type="email"
                  autoComplete="username"
                  placeholder="mesero@ejemplo.com"
                  required
                />
              </div>
            </div>
            <div className={styles.campo}>
              <label htmlFor="clave">Contraseña</label>
              <div className={styles.entrada}>
                <LockKeyhole
                  className={styles.icono}
                  size={18}
                  aria-hidden="true"
                />
                <input
                  id="clave"
                  name="password"
                  type={mostrarClave ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  placeholder="•••••••••••"
                />
                <button
                  className={styles.verClave}
                  type="button"
                  aria-label={
                    mostrarClave ? "Ocultar contraseña" : "Mostrar contraseña"
                  }
                  onClick={() => setMostrarClave(!mostrarClave)}
                >
                  {mostrarClave ? (
                    <EyeOff size={19} aria-hidden="true" />
                  ) : (
                    <Eye size={19} aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <div className={styles.opciones}>
              <label className={styles.recordar}>
                <input type="checkbox" name="mantenerSesion" defaultChecked />
                Recordarme
              </label>
              <Link href="/mesero/recuperar" className={styles.recuperar}>
                ¿Olvidaste tu contraseña?
              </Link>
            </div>

            <div role="alert" className={styles.error}>
              {mensaje && (
                <>
                  <CircleAlert size={18} aria-hidden="true" />
                  {mensaje}
                </>
              )}
            </div>
            <button className={styles.boton} type="submit" disabled={enviando}>
              {enviando ? "Iniciando sesión…" : "Iniciar sesión"}
            </button>
            {/* Anuncia la espera sin agregar otro texto visible junto al botón. */}
            <span className={styles.soloLectores} role="status">
              {enviando ? "Iniciando sesión" : ""}
            </span>
          </form>

          <p className={styles.aviso}>
            <Info size={16} aria-hidden="true" />
            Si olvidaste tu clave, pídele el cambio al administrador del
            restaurante. Por seguridad, mesero no puede restablecerla solo.
          </p>
        </section>
      </div>
    </main>
  );
}
