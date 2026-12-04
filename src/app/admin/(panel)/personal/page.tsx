import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { PersonalPage } from "../../../../features/admin/pages/PersonalPage";
// `esCargoPersonal` reconoce los códigos de cargo que usa la aplicación.
import { esCargoPersonal } from "../../../../features/personal/cargos";
import { requerirSesionAdmin } from "../../../../server/auth/admin";
import { enviarCorreoDeClave, notificarCambioDeClavePersonal } from "../../../../server/auth/correo-restablecimiento";
// Estas funciones consultan y modifican las cuentas y solicitudes en `gestion-personal.ts`.
import {
  administrarCuentaPersonal,
  cancelarSolicitudPersonal,
  editarCuentaPersonal,
  listarPersonal,
  prepararEnlacePersonal,
  retirarEnlacePersonal,
  solicitudesDePersonal,
} from "../../../../server/auth/gestion-personal";
// Estos lectores limpian nombre y correo y comprueban que la foto se pueda guardar.
import { leerDatosPersonal, leerFotoPersonal } from "../../../../server/auth/datos-personal";
// Cada cargo tiene sus propias reglas de acceso. Este objeto permite escogerlas con el código del cargo.
import { accesosPersonal } from "../../../../server/auth/personal";

// La redirección conserva la pestaña y puede reabrir el formulario que necesita correcciones.
// El último parámetro puede faltar (`?`). Si llega, puede ser `crear` o un objeto con el ID de edición.
function urlPersonal(alta: string, vista: unknown, formulario?: "crear" | { editar: string }) {
  // `URLSearchParams` codifica los valores de la pestaña, el resultado y el ID que puede reabrir el editor.
  const query = new URLSearchParams({ alta });
  // Solo se agrega `cargo` a la dirección si el valor coincide con un cargo conocido.
  if (esCargoPersonal(vista)) query.set("cargo", vista);
  // `===` compara el valor exacto. Con `crear=1` la página abre de nuevo el formulario de alta.
  if (formulario === "crear") query.set("crear", "1");
  // `&&` exige las dos condiciones antes de leer `formulario.editar`. Al editar se agrega el ID de esa cuenta.
  if (formulario && formulario !== "crear") query.set("editar", formulario.editar);
  // Los acentos graves permiten insertar los parámetros de `query` dentro de la dirección con `${...}`.
  return `/admin/personal?${query}`;
}

// El alta recibe el formulario del navegador y toma el restaurante de la sesión. Better Auth crea la cuenta del cargo.
async function crearPersonal(datos: FormData) {
  "use server";
  // `use server` hace que Next.js ejecute esta función en el servidor al enviar el formulario.

  // `await` espera la comprobación de sesión. `{ user }` extrae solo la cuenta autenticada de la respuesta.
  const { user } = await requerirSesionAdmin();
  // El restaurante se lee desde la cuenta autenticada. Los campos del formulario no eligen ese restaurante.
  const { restauranteId } = user;
  // `datos` es el conjunto de campos que se enviaron desde `PersonalPage`. El lector devuelve el nombre y correo limpios si son válidos.
  const perfil = leerDatosPersonal(datos);
  // `.get()` busca el valor con el nombre del campo HTML. Aquí se leen la contraseña, el cargo y la pestaña abierta.
  const password = datos.get("password");
  const cargo = datos.get("cargo");
  const vista = datos.get("vista");

  // Cualquiera de los problemas separados por `||` basta para rechazar el formulario.
  if (
    // `!perfil` se cumple si el lector de nombre y correo no pudo devolver un perfil válido.
    !perfil ||
    // Primero se comprueba que la clave sea texto. Solo después se mira que tenga entre 8 y 128 caracteres.
    typeof password !== "string" || password.length < 8 || password.length > 128 ||
    // Las tres comparaciones con `&&` se cumplen si el cargo es distinto de todas las opciones permitidas.
    (cargo !== "mesero" && cargo !== "cocina" && cargo !== "caja")
  ) {
    // `redirect` termina este envío y vuelve al formulario. `campos` es el código que la vista convierte en aviso.
    redirect(urlPersonal("campos", vista, "crear"));
  }

  // Aunque el navegador prepara la foto, el servidor vuelve a validar el archivo antes de entregarlo a Better Auth.
  const foto = await leerFotoPersonal(datos.get("foto"));
  // El lector devuelve `false` ante un archivo inválido. Una foto que se dejó vacía permite continuar.
  if (foto === false) redirect(urlPersonal("foto-invalida", vista, "crear"));
  // Los corchetes eligen la configuración del cargo. De ella se sacan Better Auth y su búsqueda de cuentas por correo.
  const { auth, buscarPorCorreo } = accesosPersonal[cargo];
  // Se toman del perfil el nombre y correo que ya pasaron la validación.
  const { name, email } = perfil;
  // `let` permite cambiar el código más adelante. El valor de partida se conserva si el alta no puede confirmarse.
  let resultado = "error";

  // `try` permite manejar un fallo del servicio sin enviar al usuario los detalles internos.
  try {
    // Se comprueba si el correo ya está en uso dentro de ese cargo antes de intentar el alta.
    if (await buscarPorCorreo(email)) {
      resultado = "correo-ocupado";
    } else {
      // Better Auth recibe los datos y crea la cuenta de acceso del cargo asociado al restaurante.
      const alta = await auth.api.signUpEmail({
        body: {
          name,
          email,
          password,
          restauranteId,
          // `...` agrega la propiedad `image` al objeto solo si hay foto.
          ...(foto && { image: foto }),
        },
      // Si la promesa del alta falla, `.catch()` deja `null` para que se pueda hacer de todos modos la comprobación siguiente.
      }).catch(() => null);

      // Better Auth puede devolver un usuario ficticio si otra alta ganó la carrera.
      const cuenta = await buscarPorCorreo(email);
      // `?.` evita leer el usuario si el alta fue `null`. Solo se confirma el alta si el ID encontrado coincide con el que devolvió Better Auth.
      if (cuenta) resultado = cuenta.id === alta?.user.id ? "creado" : "correo-ocupado";
    }
  // Si una llamada dentro de `try` falla, se mantiene un resultado genérico para la página.
  } catch {
    resultado = "error";
  }

  if (resultado === "error") {
    // El registro se escribe en el servidor. La interfaz mostrará su propio mensaje para `error`.
    console.error("No se pudo crear la cuenta de personal.");
  }

  // Se convierte el cargo a mayúsculas para la pestaña. El operador `? :` reabre el alta solo si no se pudo crear.
  redirect(urlPersonal(resultado, cargo.toUpperCase(), resultado !== "creado" ? "crear" : undefined));
}

export default async function Page({
  searchParams,
}: {
  // `searchParams` trae los valores que están después de `?` en la URL. El `?` de cada propiedad indica que puede faltar.
  searchParams: Promise<{ alta?: string; cargo?: string; crear?: string; editar?: string }>;
}) {
  // La sesión también se comprueba antes de leer el personal del restaurante.
  const { user } = await requerirSesionAdmin();
  // Las cuentas y solicitudes se cargan en el servidor para el restaurante de la sesión antes de pasar a la vista.
  const [cuentas, solicitudes, { alta, cargo, crear, editar }] = await Promise.all([
    // Se hacen dos lecturas para el mismo restaurante y se espera además la URL. `Promise.all` devuelve los resultados en ese orden.
    listarPersonal(user.restauranteId),
    solicitudesDePersonal(user.restauranteId),
    searchParams,
  ]);

  // Las pestañas usan `COCINA` si el cargo no se reconoce. Los parámetros `crear` y `editar` dicen qué formulario mostrar.
  // La vista recibe el equipo, las solicitudes y dos funciones de servidor para usar como `action` de sus formularios.
  return <PersonalPage crearPersonal={crearPersonal} gestionarPersonal={gestionarPersonal}
    cuentas={cuentas} solicitudes={solicitudes} resultado={alta}
    cargoActivo={esCargoPersonal(cargo) ? cargo : "COCINA"} abrirCreacion={crear === "1"}
    editarId={typeof editar === "string" ? editar : undefined} />;
}

// Esta acción recibe el formulario de una operación sobre una cuenta o solicitud que ya existe.
async function gestionarPersonal(datos: FormData) {
  "use server";

  // Antes de actuar, se exige una sesión y se toma de ella el restaurante que puede gestionar la cuenta.
  const { user } = await requerirSesionAdmin();
  const { restauranteId } = user;
  // Se lee el cargo que identifica el tipo de cuenta y el ID que identifica la cuenta dentro de ese tipo.
  const cargo = datos.get("cargo");
  const id = datos.get("id");
  // `AccionCuenta` incluye el cargo, el ID y la operación como campos ocultos. Siguen siendo datos del formulario y se validan aquí.
  const operacion = datos.get("operacion");
  // `vista` indica la pestaña a la que volver. Puede diferir del cargo de la cuenta, por ejemplo en la bandeja de solicitudes.
  const vista = datos.get("vista");

  // Un cargo desconocido, un ID que no sea texto, vacío o de más de 128 caracteres hace que se vuelva sin modificar datos.
  if (!esCargoPersonal(cargo) || typeof id !== "string" || !id || id.length > 128) {
    redirect(urlPersonal("campos", vista));
  }

  // Los servicios de gestión usan el cargo, la cuenta y el restaurante de la sesión para limitar las operaciones en Prisma.
  const cuenta = { cargo, id, restauranteId };
  // El valor de partida cubre, entre otros casos, una operación que no coincida con los botones previstos.
  let resultado = "error";
  // La pestaña de regreso puede cambiar al editar el cargo. El objeto `formulario` solo se usa si hay que reabrir el editor.
  let vistaFinal = vista;
  let formulario: { editar: string } | undefined;
  try {
    // `switch` elige el bloque según el valor que mandó el botón en `operacion`.
    switch (operacion) {
      case "activar":
      case "inactivar":
      case "eliminar":
        // Los tres casos de arriba comparten la misma llamada. Si el servicio devuelve que pudo hacer el cambio, se muestra el nombre de la operación.
        resultado = (await administrarCuentaPersonal(cuenta, operacion)) ? operacion : "no-disponible";
        // `break` termina este caso para que no se ejecute el siguiente.
        break;
      case "cancelar":
        // El servicio devuelve cuántas solicitudes borró. Con `.count` mayor que cero se confirma el descarte o la revocación.
        resultado = (await cancelarSolicitudPersonal(cuenta)).count ? "cancelada" : "no-disponible";
        break;
      case "enviar": {
        // Se obtiene la dirección de CowPay de la configuración del servidor. `?.` permite que falte y `URL.parse` devuelve `null` si no puede leerla.
        const base = URL.parse(process.env.BETTER_AUTH_URL?.trim() || "");
        // Solo se puede componer un enlace de correo usando una dirección que empiece por HTTP o HTTPS.
        if (base?.protocol !== "http:" && base?.protocol !== "https:") {
          resultado = "correo-url";
          break;
        }
        // Se construye la dirección de la pantalla donde la persona podrá elegir una nueva contraseña.
        const enlace = new URL("/personal/restablecer", base);
        // El servicio de gestión prepara el enlace y registra el token antes del envío. El mensaje solo incluye el valor utilizable.
        const envio = await prepararEnlacePersonal(cuenta);
        // Si ya no hay una solicitud que pueda tramitarse, se sale del caso antes de enviar el correo.
        if (!envio) {
          resultado = "no-disponible";
          break;
        }
        // Se añade el código de recuperación a la parte de la dirección que está después de `?`.
        enlace.searchParams.set("token", envio.token);
        // El servicio de correo recibe el destinatario, el asunto y el texto donde se inserta la dirección.
        const estadoCorreo = await enviarCorreoDeClave(
          envio.email,
          "Recupera tu cuenta de personal de CowPay",
          `Tu administrador aprobó el cambio de contraseña. Abre este enlace de un solo uso, válido por 30 minutos:\n${enlace}\n\nSi no pediste el cambio, puedes ignorar este correo.`,
        );
        // Si el correo falla, se retira el enlace guardado para dejar la solicitud disponible para otro intento.
        if (estadoCorreo !== "enviado") await retirarEnlacePersonal(cuenta, envio.token);
        // Si el proveedor acepta el correo se devuelve `enviada`. En caso contrario se devuelve el motivo que comunicó.
        resultado = estadoCorreo === "enviado" ? "enviada" : estadoCorreo;
        break;
      }
      case "editar": {
        // Se vuelven a validar los datos de perfil y se lee el cargo que debe quedar después del cambio.
        const perfil = leerDatosPersonal(datos);
        const destino = datos.get("cargoNuevo");
        // `??` usa texto vacío si la entrada no llegó. `String` convierte el resultado en texto antes de compararlo.
        const clave = String(datos.get("clave") ?? "");
        const confirmacion = String(datos.get("confirmacion") ?? "");
        // Se recuerda qué editor reabrir si aparece un error más adelante.
        formulario = { editar: id };
        // Si falla el nombre, el correo o el cargo de destino, se deja el código `campos` y se sale de este caso.
        if (!perfil || !esCargoPersonal(destino)) {
          resultado = "campos";
          break;
        }
        // La clave puede quedar vacía. Si se escribe, se comprueba la longitud y que sea idéntica a la confirmación.
        if ((clave && (clave.length < 8 || clave.length > 128)) || clave !== confirmacion) {
          resultado = "clave-invalida";
          break;
        }
        // El servidor vuelve a revisar el archivo aunque el navegador ya haya intentado prepararlo.
        const foto = await leerFotoPersonal(datos.get("foto"));
        if (foto === false) {
          resultado = "foto-invalida";
          break;
        }
        // Una foto nueva reemplaza la anterior. null la elimina y undefined la conserva.
        // `??` conserva la foto nueva si existe. Cuando falta, la casilla decide entre quitar la foto y no cambiarla.
        const image = foto ?? (datos.has("quitarFoto") ? null : undefined);
        // `...perfil` copia nombre y correo al objeto que recibe la función. `clave || undefined` deja la contraseña anterior si el campo está vacío.
        const cambio = await editarCuentaPersonal(cuenta, destino, { ...perfil, image }, clave || undefined);
        // Si el servicio no pudo aplicar la edición a esa cuenta, la vista mostrará que ya no está disponible.
        if (!cambio) {
          resultado = "no-disponible";
          break;
        }
        // Una edición correcta borra el indicador que hacía reabrir ese formulario.
        formulario = undefined;
        // Si el cargo cambia, la redirección abre la pestaña del cargo nuevo, donde queda la cuenta editada.
        vistaFinal = destino;
        // Primero se comprueba si cambió la clave. En ese caso se intenta avisar por correo. Si no cambió, se informa del perfil y de las sesiones cerradas si corresponde.
        resultado = cambio.claveCambiada
          ? (await notificarCambioDeClavePersonal(cambio.email) ? "clave-cambiada" : "clave-sin-correo")
          : cambio.sesionesCerradas ? "perfil-sesiones" : "perfil-guardado";
        break;
      }
    }
  // Aquí llegan los errores que lanzaron las funciones dentro del bloque de gestión.
  } catch (error) {
    // Las comprobaciones confirman que el valor de error tiene un `code` antes de leerlo. `P2002` indica que la base rechazó un correo duplicado.
    if (operacion === "editar" && error && typeof error === "object" && "code" in error && error.code === "P2002") {
      resultado = "correo-ocupado";
    } else {
      console.error("No se pudo completar una operación de gestión del personal.");
    }
  }

  // `revalidatePath` también actualiza el contador de solicitudes en el inicio de administración.
  revalidatePath("/admin");
  // La acción termina enviando al navegador a la pestaña apropiada con el código para mostrar el resultado.
  redirect(urlPersonal(resultado, vistaFinal, formulario));
}
