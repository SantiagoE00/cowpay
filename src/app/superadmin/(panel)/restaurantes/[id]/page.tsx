import { notFound } from "next/navigation";
import { RestauranteDetallePage } from "../../../../../features/superadmin/pages/RestauranteDetallePage";
import { Prisma } from "../../../../../generated/prisma/client";
import { requerirSesionSuperadmin } from "../../../../../server/auth/superadmin";
import { prisma } from "../../../../../server/db/prisma";
import { cambiarEstadoRestaurante, editarRestaurante } from "../acciones-restaurante";
import { cambiarEstadoAdmin, crearAdmin, editarAdmin } from "./cuentas-admin";

// El tipo `PageProps` describe los datos que Next.js prepara al abrir una ficha.
type PageProps = {
  // `params.id` viene del segmento de la dirección que ocupa `[id]`.
  params: Promise<{ id: string }>;
  // Los campos de `searchParams` se leen después de `?` y pueden faltar. Los añaden las acciones al regresar a la ficha.
  searchParams: Promise<{ error?: string; resultado?: string; admin?: string; editarAdmin?: string }>;
};

async function obtenerAdministradores(restauranteId: string) {
  // `restauranteId` limita las cuentas que se leen, y `select` limita las columnas enviadas a la vista de administradores.
  const consulta = {
    // `where` es el filtro. Solo se consultan cuentas asociadas al restaurante solicitado.
    where: { restauranteId },
    // `orderBy` ordena primero por nombre y, si se repite, por correo. `asc` va de menor a mayor.
    orderBy: [{ name: "asc" }, { email: "asc" }],
  // `satisfies` pide a TypeScript comprobar que el objeto sirve para una búsqueda de administradores.
  } satisfies Prisma.AdminFindManyArgs;
  // `as const` conserva `true` como valor exacto. En `select` significa que se quiere leer cada campo marcado.
  const datos = { id: true, name: true, email: true } as const;

  try {
    // `findMany` lee todas las cuentas que cumplen la búsqueda y devuelve una lista.
    const cuentas = await prisma.admin.findMany({
      // `...consulta` copia los filtros y el orden. `...datos` copia los campos básicos y el código pide además el estado y la hora de revocación.
      ...consulta,
      select: { ...datos, activo: true, sesionesRevocadasEn: true },
    });
    // La respuesta combina las cuentas con un permiso de interfaz para mostrar los controles.
    return { cuentas, gestionDisponible: true };
  } catch (error) {
    // `P2022` significa que la base no tiene alguna columna pedida. Si es otro error se vuelve a lanzar con `throw`.
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2022") {
      throw error;
    }
    // Si faltan columnas de la migración, la ficha todavía puede mostrar las cuentas en modo de consulta.
    // Para una base pendiente de migración, se repite la búsqueda pidiendo solo ID, nombre y correo.
    const cuentas = await prisma.admin.findMany({ ...consulta, select: datos });
    // `.map()` transforma cada cuenta para indicarle a la vista que el estado es desconocido. `gestionDisponible: false` oculta los formularios.
    return { cuentas: cuentas.map((cuenta) => ({ ...cuenta, activo: null })), gestionDisponible: false };
  }
}

export default async function Page({ params, searchParams }: PageProps) {
  // La página comprueba que la sesión pertenece a un superadmin antes de consultar el restaurante.
  await requerirSesionSuperadmin();

  // El segmento `[id]` llega en `params`. Si Prisma no encuentra ese ID, la ficha responde con `notFound`.
  const { id } = await params;

  // `findUnique` busca por el ID. `select` trae solo los tres campos que usa la ficha del negocio.
  const restaurante = await prisma.restaurante.findUnique({
    where: { id },
    select: { nombre: true, nit: true, estado: true },
  });

  // Si no hay restaurante con ese ID, Next.js muestra una página de recurso no encontrado.
  if (!restaurante) {
    notFound();
  }

  // La carga de administradores y la lectura de resultados de la URL se esperan juntas antes de armar las props.
  // `editarAdmin: editarAdminId` guarda el parámetro bajo otro nombre para distinguirlo de la función `editarAdmin`.
  const [administradores, { error, resultado, admin, editarAdmin: editarAdminId }] =
    await Promise.all([obtenerAdministradores(id), searchParams]);

  // Las acciones de los formularios quedan asociadas al ID del restaurante que el servidor encontró en Prisma.
  // `bind(null, id)` deja preparado el primer argumento de cada acción. Al enviar el formulario se añaden los datos que falten.
  return (
    <RestauranteDetallePage
      restaurante={restaurante}
      guardarCambios={editarRestaurante.bind(null, id)}
      cambiarEstado={cambiarEstadoRestaurante.bind(null, id)}
      faltanCampos={error === "campos"}
      resultadoRestaurante={resultado}
      administradores={{
        ...administradores,
        resultadoAdmin: admin,
        editarAdminId,
        crearAdmin: crearAdmin.bind(null, id),
        editarAdmin: editarAdmin.bind(null, id),
        cambiarEstadoAdmin: cambiarEstadoAdmin.bind(null, id),
      }}
    />
  );
}
