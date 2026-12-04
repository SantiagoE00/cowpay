import { after } from "next/server";
import nodemailer from "nodemailer";

export async function enviarCorreoDeClave(email: string, subject: string, text: string) {
  // Lee el usuario de Gmail desde la configuración del servidor y quita espacios de los extremos.
  const usuario = process.env.GMAIL_SMTP_USER?.trim();
  // Elimina los espacios que se suelen copiar junto con la contraseña de aplicación.
  const clave = process.env.GMAIL_SMTP_APP_PASSWORD?.replace(/\s/g, "");

  // Si alguien configura Gmail a medias, devuelve un error explícito de configuración.
  // Si aparece uno de los dos datos de Gmail, se intenta usar ese proveedor.
  if (usuario || clave) {
    // Gmail necesita ambos datos. Si falta uno, devuelve el código de configuración incompleta.
    // Comprueba las distintas respuestas que indican una llave inválida o sin permisos.
    if (!usuario || !clave) return "correo-config";
    // Envía a Gmail el destinatario, el asunto y el contenido. Devuelve el resultado de ese envío.
    return enviarPorGmail(usuario, clave, email, subject, text);
  }

  // Cuando no se configuró Gmail, usa el servicio HTTP de Resend.
  return enviarPorResend(email, subject, text);
}

async function enviarPorGmail(usuario: string, clave: string, email: string, subject: string, text: string) {
  try {
    // Gmail recibe el mensaje por una conexión cifrada. Si no responde, hay un tiempo límite.
    // Nodemailer prepara la conexión que entrega el mensaje a Gmail.
    const transporte = nodemailer.createTransport({
      // Dirección del servidor de correo de Gmail.
      host: "smtp.gmail.com",
      // El puerto 465 es el punto de entrada para esta conexión cifrada.
      port: 465,
      // Activa el cifrado desde que empieza la conexión.
      secure: true,
      // La conexión se identifica con el usuario y la contraseña de aplicación leídos antes.
      auth: { user: usuario, pass: clave },
      // Espera hasta diez segundos para conectarse. El número está en milisegundos.
      connectionTimeout: 10_000,
      // Espera hasta diez segundos por el saludo inicial de Gmail.
      greetingTimeout: 10_000,
      // Cierra una conexión que lleva quince segundos sin actividad.
      socketTimeout: 15_000,
    });
    // La aceptación por el servidor SMTP no confirma que el mensaje llegó a la bandeja de entrada.
    // Entrega el mensaje y espera la respuesta del servidor de correo.
    const envio = await transporte.sendMail({
      // El destinatario verá CowPay como nombre y la cuenta de Gmail como dirección.
      from: { name: "CowPay", address: usuario },
      // Indica qué cuenta debe recibir el correo.
      to: email,
      // Copia el asunto recibido como argumento.
      subject,
      // Envía el contenido como texto.
      text,
    });
    // Devuelve enviado si Gmail aceptó al menos un destinatario.
    return envio.accepted.length ? "enviado" : "correo-error";
  } catch (error) {
    // Trata el error como un valor que puede incluir un código de Nodemailer o del servidor de correo.
    const fallo = error as { code?: string; responseCode?: number } | null;
    // EAUTH identifica un rechazo de las credenciales de Gmail.
    if (fallo?.code === "EAUTH") return "correo-credenciales";
    // En esta aplicación, la respuesta 452 se comunica como un límite de envío.
    if (fallo?.responseCode === 452) return "correo-limite";
    // Agrupa como problemas de conexión errores de red, tiempo de espera, dirección o cifrado.
    if (["ECONNECTION", "ETIMEDOUT", "ESOCKET", "EDNS", "ETLS"].includes(fallo?.code ?? "")) {
      // El panel puede mostrar el problema sin exponer el error interno del proveedor.
      return "correo-conexion";
    }
    // Los demás fallos de Gmail se devuelven como un error de envío.
    return "correo-error";
  }
}

async function enviarPorResend(email: string, subject: string, text: string) {
  // Obtiene la llave que autoriza las peticiones a Resend.
  const apiKey = process.env.RESEND_API_KEY?.trim();
  // Sin esta llave no se puede llamar a Resend.
  if (!apiKey) return "correo-config";

  // Si usamos Resend, fetch manda el correo a ese servicio con una petición web.
  try {
    // Abre una petición a la ruta de Resend que recibe los mensajes.
    const respuesta = await fetch("https://api.resend.com/emails", {
      // POST indica que la petición le entrega un mensaje nuevo al servicio.
      method: "POST",
      headers: {
        // Bearer presenta la llave de acceso en el encabezado de la petición.
        Authorization: `Bearer ${apiKey}`,
        // Indica que el cuerpo de la petición está escrito en formato JSON.
        "Content-Type": "application/json",
      },
      // Convierte el objeto del correo a texto JSON antes de enviarlo.
      body: JSON.stringify({
        // Usa el remitente configurado o, si falta, la dirección de pruebas.
        from: process.env.RESEND_FROM_EMAIL?.trim() || "CowPay <onboarding@resend.dev>",
        // Envía la dirección de destino, el asunto y el contenido que recibió la función.
        to: email, subject, text,
      }),
      // Interrumpe la petición si tarda más de quince segundos.
      signal: AbortSignal.timeout(15_000),
    });
    // HTTP 429 indica límite de envío. Los 5xx indican una falla del proveedor.
    // ok indica que Resend respondió con un código de éxito.
    if (respuesta.ok) return "enviado";
    // Resend rechazó la petición por un límite de uso.
    if (respuesta.status === 429) return "correo-limite";
    // Un código a partir de 500 señala un fallo del servicio.
    if (respuesta.status >= 500) return "correo-conexion";

    // Intenta leer el detalle del error. Si la respuesta no contiene JSON válido, continúa con null.
    const error: { name?: string; message?: string } | null = await respuesta.json().catch(() => null);
    // Obtiene el mensaje como texto para compararlo con respuestas conocidas.
    const mensaje = String(error?.message ?? "");

    // Para ciertos rechazos, el detalle permite distinguir las restricciones de pruebas y de dominio.
    if (respuesta.status === 403 && error?.name === "validation_error") {
      // La expresión busca la frase sin distinguir mayúsculas de minúsculas.
      if (/can only send testing emails/i.test(mensaje)) return "correo-prueba";
      // Identifica si el servicio rechazó el envío porque no se verificó el dominio.
      if (/domain is not verified/i.test(mensaje)) return "correo-dominio";
    }

    if (
      respuesta.status === 401 ||
      /api key is invalid/i.test(mensaje) ||
      error?.name === "restricted_api_key" ||
      error?.name === "suspended_api_key" ||
      error?.name === "invalid_permission"
    ) {
      // Devuelve un código que el panel puede convertir en un mensaje de configuración.
      return "correo-credenciales";
    }

    // Usa el código general si el proveedor devolvió otro rechazo.
    return "correo-error";
  } catch (error) {
    // Registra el nombre y el mensaje del fallo para revisar el envío en el servidor.
    console.error("No se pudo conectar con Resend", {
      // Si se recibió un Error de JavaScript, conserva su nombre. De lo contrario usa un nombre genérico.
      nombre: error instanceof Error ? error.name : "Error",
      // Conserva el detalle del error aunque el valor recibido sea de otro tipo.
      mensaje: error instanceof Error ? error.message : String(error),
    });
    // Avisa al código que llamó a esta función de que no se completó la petición.
    return "correo-conexion";
  }
}

export async function notificarCambioDeClavePersonal(email: string) {
  // Este aviso confirma el cambio de clave después de cerrar sesiones.
  // Usa el proveedor configurado para avisar a la dirección de la cuenta modificada.
  const resultado = await enviarCorreoDeClave(
    email,
    // Asunto con el que se identifica el aviso en la bandeja de entrada.
    "Se cambió tu contraseña de CowPay",
    // El texto explica el cierre de sesiones e indica a quién consultar si el cambio fue inesperado.
    "Se cambió la contraseña de tu cuenta de personal y se cerraron tus sesiones abiertas. Si no esperabas este cambio, contacta al administrador de tu restaurante.",
  );
  // Devuelve true solo si el proveedor aceptó el aviso.
  return resultado === "enviado";
}

export async function enviarCorreoRestablecimiento({
  user,
  url,
}: {
  user: { email?: string };
  url: string;
}) {
  // Better Auth entrega al usuario y la URL que incluye el token temporal.
  // Toma el correo del usuario que entregó Better Auth.
  const email = user.email;
  // Si no hay una dirección de destino, termina sin intentar enviar.
  if (!email) return;

  // Envía el correo después de responder para que la respuesta pública no dependa del envío.
  // after deja que termine la respuesta web antes de ejecutar el envío.
  after(async () => {
    // Pasa al proveedor el correo, el asunto y el enlace temporal para elegir clave.
    const resultado = await enviarCorreoDeClave(email, "Restablecer contraseña de CowPay",
      `Abre este enlace para elegir una contraseña nueva:\n${url}\n\nSi no pediste este cambio, puedes ignorar el correo.`);
    // Registra un problema de envío en el servidor sin cambiar la respuesta pública.
    if (resultado !== "enviado") console.error("No se pudo enviar el correo de recuperación.", resultado);
  });
}
