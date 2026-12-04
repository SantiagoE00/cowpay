"use server";

// La directiva de arriba permite que el navegador llame a las funciones exportadas al enviar sus formularios.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
// `Prisma` aporta el tipo de error para reconocer fallos concretos de la base de datos.
import { Prisma } from "../../../../../generated/prisma/client";
import { authAdmin } from "../../../../../server/auth/admin";
import { leerDatosPersonal } from "../../../../../server/auth/datos-personal";
import { requerirSesionSuperadmin } from "../../../../../server/auth/superadmin";
import { prisma } from "../../../../../server/db/prisma";

// Cada acción vuelve a la sección de administradores con el resultado y, al editar, puede reabrir la cuenta.
// `never` señala que esta función no termina devolviendo un valor, porque siempre redirige.
function volver(restauranteId: string, resultado: string, editarId?: string): never {
  // `${restauranteId}` inserta el ID en la dirección de la ficha.
  const ruta = `/superadmin/restaurantes/${restauranteId}`;
  // `URLSearchParams` construye los valores que van después de `?`. La pantalla usa `admin` para elegir el mensaje.
  const params = new URLSearchParams({ admin: resultado });
  // Si se indica `editarId`, la página vuelve con el editor de esa cuenta abierto.
  if (editarId) params.set("editarAdmin", editarId);
  // La siguiente visita al detalle leerá los datos actualizados después de invalidar la versión que Next.js tenía guardada.
  revalidatePath(ruta);
  // `#administradores` lleva al navegador a esa sección específica de la ficha.
  redirect(`${ruta}?${params}#administradores`);
}

// Se borran las sesiones guardadas y se registra cuándo se revocaron.
function revocarSesiones(ahora: Date) {
  // `deleteMany: {}` pide borrar todas las sesiones relacionadas con esa cuenta. El objeto también guarda la hora de revocación.
  return { sesionesRevocadasEn: ahora, sessions: { deleteMany: {} } };
}

// La página ya eligió el restaurante. `datos` trae los campos enviados al pulsar Agregar administrador.
export async function crearAdmin(restauranteId: string, datos: FormData) {
  // Las acciones de los formularios vuelven a comprobar la sesión al recibir la petición, aunque la ficha también esté protegida.
  await requerirSesionSuperadmin();
  // El lector compartido extrae y revisa el nombre y el correo.
  const perfil = leerDatosPersonal(datos);
  // `.get("password")` lee el campo de contraseña inicial por su nombre en el formulario.
  const password = datos.get("password");
  // `||` significa que basta un problema. Se revisa el perfil, que la contraseña sea texto y que mida de 8 a 128 caracteres.
  if (!perfil || typeof password !== "string" || password.length < 8 || password.length > 128) {
    // Si hay un problema, se vuelve a la ficha con el aviso que corresponde a `campos`.
    volver(restauranteId, "campos");
  }

  // Se empieza con un error genérico. Solo se cambia cuando se identifica el resultado del alta.
  let resultado = "error";
  try {
    // Better Auth crea el acceso. `...perfil` copia nombre y correo dentro del objeto que se envía con contraseña y restaurante.
    const alta = await authAdmin.api.signUpEmail({
      body: { ...perfil, password, restauranteId },
    // Si falla el alta, `.catch()` guarda `null` para permitir la comprobación del correo en la base.
    }).catch(() => null);

    // Better Auth puede responder con un usuario ficticio si ya existe el correo.
    // `findUnique` busca una cuenta usando un dato que no puede repetirse, el correo.
    const cuenta = await prisma.admin.findUnique({
      where: { email: perfil.email },
      // `select` pide únicamente los dos campos que hacen falta para comprobar a quién pertenece el registro.
      select: { id: true, restauranteId: true },
    });
    if (cuenta) {
      // Los dos IDs deben coincidir para confirmar que esta llamada creó la cuenta en el restaurante solicitado.
      resultado = cuenta.id === alta?.user.id && cuenta.restauranteId === restauranteId
        ? "creado"
        : "correo-ocupado";
    }
  // Si falla alguna de las comprobaciones, el detalle técnico queda en el servidor y la ficha recibe el error genérico.
  } catch {
    console.error("No se pudo crear la cuenta de administrador.");
  }
  volver(restauranteId, resultado);
}

export async function editarAdmin(restauranteId: string, id: string, datos: FormData) {
  // Se revisa la sesión en cada envío, incluso cuando el editor vino de una página protegida.
  await requerirSesionSuperadmin();
  const perfil = leerDatosPersonal(datos);
  // Si el perfil es inválido, el ID hace que el aviso aparezca dentro del editor de esa cuenta.
  if (!perfil) volver(restauranteId, "campos", id);

  try {
    // Una transacción aplica los cambios juntos. Si una escritura falla, la base deshace también las anteriores de este bloque.
    await prisma.$transaction(async (tx) => {
      // El filtro exige que coincidan el ID de la cuenta y el del restaurante para modificar el registro.
      const where = { id, restauranteId };
      // La primera escritura bloquea la cuenta para comparar el correo dentro de la transacción.
      const anterior = await tx.admin.update({
        where,
        // La primera escritura guarda el nombre y la hora de edición. `select` devuelve el correo para decidir qué hacer después.
        data: { name: perfil.name, updatedAt: new Date() },
        select: { email: true },
      });
      // Cambiar solo el nombre conserva las sesiones. Un correo distinto reinicia su verificación y revoca el acceso anterior.
      // `return` sale solo del bloque de la transacción. El nombre ya quedó guardado.
      if (anterior.email === perfil.email) return;

      await tx.admin.update({
        // La segunda escritura usa el mismo filtro. Solo ocurre si también cambió el correo.
        where,
        data: {
          // Se guarda el correo nuevo y se deja como pendiente de verificar con `emailVerified: false`.
          email: perfil.email,
          emailVerified: false,
          // `...` añade a los datos de edición la hora de revocación y la orden de cerrar las sesiones.
          ...revocarSesiones(new Date()),
        },
        select: { id: true },
      });
    });
  } catch (error) {
    // Se traduce el error y se devuelve a la ficha con el editor de la cuenta abierto para corregirlo.
    volver(restauranteId, resultadoError(error), id);
  }
  // Si ambas escrituras necesarias terminan bien, se devuelve la confirmación `editado`.
  volver(restauranteId, "editado");
}

// La escritura exige que la cuenta pertenezca al restaurante de la ficha. Al desactivarla se revocan sus sesiones.
// `activo` es un valor de sí o no que llega de uno de los botones de la ficha.
export async function cambiarEstadoAdmin(restauranteId: string, id: string, activo: boolean) {
  await requerirSesionSuperadmin();

  try {
    // Se toma una sola hora para usarla en todas las partes de esta actualización.
    const ahora = new Date();
    await prisma.admin.update({
      // `where` vuelve a exigir que la cuenta esté dentro del restaurante indicado.
      where: { id, restauranteId },
      data: {
        activo,
        updatedAt: ahora,
        // `!activo` se cumple al desactivar. En ese caso `...` copia también la orden de cerrar las sesiones.
        ...(!activo && revocarSesiones(ahora)),
      },
      select: { id: true },
    });
  } catch (error) {
    volver(restauranteId, resultadoError(error));
  }
  // `? :` elige el mensaje de vuelta según el valor de `activo`.
  volver(restauranteId, activo ? "reactivado" : "desactivado");
}

function resultadoError(error: unknown) {
  // Los errores de restricción única o registro ausente se convierten en resultados que la interfaz puede mostrar.
  // `instanceof` comprueba que el error venga de una operación conocida de Prisma.
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    // `P2002` significa que un valor único ya existe y aquí se presenta como correo ocupado.
    if (error.code === "P2002") return "correo-ocupado";
    // `P2025` indica que la cuenta que se quería actualizar no se encontró.
    if (error.code === "P2025") return "cuenta-no-encontrada";
  }
  // Los demás errores se registran en el servidor. La ficha solo recibe el código general.
  console.error("No se pudo actualizar la cuenta de administrador.");
  return "error";
}
