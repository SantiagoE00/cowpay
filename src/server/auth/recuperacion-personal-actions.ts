"use server";

// Next.js ejecuta estas funciones en el servidor cuando se envía el formulario.
// redirect envía al navegador a otra dirección con el resultado.
import { redirect } from "next/navigation";
// after permite hacer un trabajo después de devolver la respuesta.
import { after } from "next/server";
import {
  // Contiene la dirección de cada cargo, por ejemplo /mesero.
  cargosPersonal,
  // Comprueba que el cargo sea uno de los permitidos.
  esCargoPersonal,
  // Es el tipo que usamos para escribir los cargos permitidos en TypeScript.
  type CargoPersonal,
} from "../../features/personal/cargos";
// Esta función manda el aviso al correo cuando la contraseña ya cambió.
import { notificarCambioDeClavePersonal } from "./correo-restablecimiento";
import {
  // Comprueba el enlace y guarda la contraseña nueva si todavía se puede usar.
  restablecerClavePersonal,
  // Busca la cuenta y registra la solicitud en la base de datos.
  solicitarClavePersonal,
} from "./gestion-personal";

// Los formularios de recuperación de caja, cocina y mesero llaman esta acción con su cargo.
// export deja que esos formularios usen la función. async permite esperar a la base.
export async function enviarSolicitudPersonal(
  // El formulario ya sabe el cargo por la pantalla desde la que se envía.
  cargo: CargoPersonal,
  // FormData guarda los campos usando el atributo name de cada input.
  datos: FormData,
) {
  // ! invierte el resultado. Si el cargo es inválido, return termina aquí.
  if (!esCargoPersonal(cargo)) return;
  // Con MESERO, esta dirección queda como /mesero/recuperar.
  const ruta = `${cargosPersonal[cargo].ruta}/recuperar`;
  // Lee el input que tiene name="correo".
  const correo = datos.get("correo");
  // ? : elige entre dos opciones. Si hay texto, quita espacios de los extremos
  // y pasa a minúsculas. Si falta o llega otro tipo de dato, usa texto vacío.
  const email = typeof correo === "string" ? correo.trim().toLowerCase() : "";

  // || significa «o». Rechaza más de 254 caracteres o un formato sin texto
  // antes de @, sin dominio con punto o con espacios. .test comprueba el patrón.
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    // Añade error=correo a la URL para que la pantalla sepa qué aviso mostrar.
    redirect(`${ruta}?error=correo`);
  }

  // try agrupa la parte que puede fallar al hablar con la base de datos.
  try {
    // await espera a que gestión de personal revise la cuenta y registre la solicitud.
    await solicitarClavePersonal(cargo, email);
  } catch {
    // catch se ejecuta si falló la operación. El detalle se registra en el servidor.
    console.error(
      "No se pudo registrar una solicitud de recuperación del personal.",
    );
    // Regresa a la pantalla con el aviso de que la solicitud no se pudo registrar.
    redirect(`${ruta}?error=envio`);
  }

  // Muestra el mismo resultado con un correo existente o desconocido para proteger la lista de cuentas.
  redirect(`${ruta}?enviada=1`);
}

// La página /personal/restablecer pasa el token del enlace y los campos de la nueva clave.
export async function completarRestablecimientoPersonal(
  // El token es el código que venía en el enlace enviado por correo.
  token: string,
  // Estos son los datos que se escribieron al abrir ese enlace.
  datos: FormData,
) {
  // Lee los valores por el name de cada campo.
  const clave = datos.get("clave");
  // La confirmación permite comprobar si la persona escribió dos veces la misma clave.
  const confirmacion = datos.get("confirmacion");

  // Solo se admite texto de exactamente 43 letras, números, guiones o guiones bajos.
  // La base comprueba más abajo si ese código existe y sigue vigente.
  if (typeof token !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(token)) {
    // La pantalla mostrará que el enlace no está disponible.
    redirect("/personal/restablecer?estado=enlace");
  }

  if (
    // La contraseña tiene que llegar como texto.
    typeof clave !== "string" ||
    // Tiene que tener por lo menos 8 caracteres.
    clave.length < 8 ||
    // Y como máximo 128.
    clave.length > 128 ||
    // !== comprueba si la clave y su confirmación son diferentes.
    clave !== confirmacion
  ) {
    // Conserva el código para mostrar el formulario de nuevo y corregir la clave.
    redirect(`/personal/restablecer?token=${token}&estado=clave`);
  }

  // Espera el resultado en PostgreSQL. El servicio devuelve la cuenta si logró guardar la clave.
  // .catch recoge errores de la operación para mostrar un aviso del sitio.
  const cuenta = await restablecerClavePersonal(token, clave).catch(() => {
    // Lo verá quien esté revisando la consola del servidor.
    console.error("No se pudo restablecer la contraseña del personal.");
    // undefined marca un fallo del servidor. null significa que el enlace ya no se puede usar.
    return undefined;
  });

  // Si se marcó un fallo del servidor, conserva el enlace para que se pueda reintentar.
  if (cuenta === undefined)
    redirect(`/personal/restablecer?token=${token}&estado=error`);
  // Si no regresó una cuenta, muestra que el enlace venció o ya no está disponible.
  if (!cuenta) redirect("/personal/restablecer?estado=enlace");

  // El cambio de contraseña ya quedó guardado. El correo solo lo notifica.
  // after espera hasta que el servidor haya respondido para intentar enviar el aviso.
  after(async () => {
    // La función devuelve false si el proveedor de correo no aceptó el envío.
    if (!(await notificarCambioDeClavePersonal(cuenta.email))) {
      // Avisa a quien revisa el servidor. La contraseña ya se guardó en la base.
      console.error(
        "No se pudo enviar la notificación de cambio de contraseña del personal.",
      );
    }
  });
  // Muestra la confirmación y lleva el cargo para que aparezca el enlace de login correcto.
  redirect(`/personal/restablecer?estado=listo&cargo=${cuenta.cargo}`);
}
