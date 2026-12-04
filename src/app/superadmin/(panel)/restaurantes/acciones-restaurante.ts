"use server";

// Por `use server`, las acciones exportadas de este archivo se ejecutan en el servidor cuando se envía un formulario.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requerirSesionSuperadmin } from "../../../../server/auth/superadmin";
import { prisma } from "../../../../server/db/prisma";

// `listado` guarda la dirección base que usan las acciones para construir sus destinos.
const listado = "/superadmin/restaurantes";

function leerRestaurante(datos: FormData) {
  // `.get()` lee el campo HTML que tiene el nombre indicado. Aquí se reciben el nombre comercial y el NIT.
  const nombre = datos.get("nombre");
  const nit = datos.get("nit");
  // Si alguno falta o no es texto, se devuelve `null` para indicar que la acción no puede guardar.
  if (typeof nombre !== "string" || typeof nit !== "string") return null;

  // La validación también rechaza valores que tenían solo espacios, aunque el navegador enviara ambos campos.
  // `.trim()` quita espacios de los extremos. Si el valor solo tenía espacios, queda vacío.
  const datosLimpios = { nombre: nombre.trim(), nit: nit.trim() };
  // `&&` exige texto en ambos campos. `? :` devuelve los campos limpios si se cumple o `null` si falla.
  return datosLimpios.nombre && datosLimpios.nit ? datosLimpios : null;
}

// Tras guardar con Prisma, se actualizan el listado y la ficha y se devuelve el resultado por la URL.
function volverAFicha(id: string, resultado: string) {
  // `${...}` coloca la ruta del listado y el ID dentro del texto con que se construye la ficha.
  const ficha = `${listado}/${id}`;
  // `revalidatePath` hace que Next.js vuelva a preparar datos cuando se visiten el catálogo y el detalle.
  revalidatePath(listado);
  revalidatePath(ficha);
  // `redirect` envía al navegador a la ficha. `resultado` indica qué confirmación se debe mostrar.
  redirect(`${ficha}?resultado=${resultado}`);
}

export async function crearRestaurante(datos: FormData) {
  // Primero se comprueba que haya sesión de superadmin. Cada acción hace su propia revisión.
  await requerirSesionSuperadmin();
  const restaurante = leerRestaurante(datos);
  // Si el lector devuelve `null`, se vuelve al alta y se muestra el aviso `campos`.
  if (!restaurante) redirect(`${listado}/nuevo?error=campos`);

  // `FormularioRestaurante` envía nombre y NIT. Prisma devuelve el ID que usa la redirección hacia la ficha creada.
  const { id } = await prisma.restaurante.create({
    // `data` contiene las columnas que se guardan. `select` devuelve solo el ID de la fila creada.
    data: restaurante,
    select: { id: true },
  });
  // El alta termina en la ficha recién creada y muestra `creado`.
  volverAFicha(id, "creado");
}

export async function editarRestaurante(id: string, datos: FormData) {
  // El permiso se comprueba antes de leer datos y modificar el registro.
  await requerirSesionSuperadmin();
  const restaurante = leerRestaurante(datos);
  // Si nombre o NIT no pasan la validación, la redirección vuelve a la ficha sin guardar.
  if (!restaurante) redirect(`${listado}/${id}?error=campos`);

  // El ID lo vincula la ruta de detalle con `bind`. El formulario aporta solamente los datos del negocio.
  // `where` indica qué registro se toca. `data` trae únicamente los valores nuevos de nombre y NIT.
  await prisma.restaurante.update({ where: { id }, data: restaurante });
  // La ficha recargada muestra `guardado` como resultado de la edición.
  volverAFicha(id, "guardado");
}

// La baja cambia el estado del registro para conservar el restaurante en el catálogo.
export async function cambiarEstadoRestaurante(id: string, datos: FormData) {
  // El ID ya viene ligado a la acción. El `FormData` trae el estado que envió el botón.
  await requerirSesionSuperadmin();
  const estado = datos.get("estado");
  // Con `&&`, el estado se rechaza solo si es distinto de las dos opciones.
  if (estado !== "ACTIVO" && estado !== "INACTIVO") redirect(`${listado}/${id}`);

  // Se actualiza la columna `estado` del registro elegido por ID.
  await prisma.restaurante.update({ where: { id }, data: { estado } });
  // `? :` decide entre los dos mensajes que la ficha puede mostrar como confirmación.
  volverAFicha(id, estado === "ACTIVO" ? "reactivado" : "inactivado");
}
